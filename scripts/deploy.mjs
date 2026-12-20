#!/usr/bin/env bun
// Deploy apps to the NeoCloud dev namespace: one sealed package per app, built by the pinned neoc CLI and uploaded to
// dev~<app>. The pipeline's deploy jobs run this same script, so a local run and CI do the same thing.
//
//   bun run deploy:dev                   the apps changed since origin/main, committed or not
//   bun run deploy:dev -- agents dns     the named apps (folders under apps/)
//   bun run deploy:dev:all               every app
//   bun run deploy:dev -- --dry-run      show what would be deployed
//   bun run deploy:dev -- --seal-only    build and seal the packages without uploading them
//
// The target and the credential come from .env (copy .env.example), or from the environment:
//   VOS_DEV_HOST        the node's bare hostname (its API is on :8443 and its dev listener on :8444)
//   NEOCLOUD_API_TOKEN  the node operator's token
//   DEPLOY_NAMESPACE   dev (the default: dev~<app>, listener 8444) or main (the bare <app>, listener 8443)
// The pipeline also sets DEV_APPS (names, or all), DEPLOY_BASE (the commit to diff from), DEPLOY_SHA and DEPLOY_LABEL.
//
// Every upload run also tidies the desktop's registry: an entry whose app the node no longer has (deleted from the
// console or the CLI) is sealed into the desktop as REGISTRY_ORPHANS, and the desktop is deployed to remove it.

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RUNTIME = '0.4.0-alpha.2';
const TARGET = 'linux_x64';
const NEOC_BASE = 'https://github.com/flying-dice/neoc/releases/download/v' + RUNTIME + '/';
// The pinned CLI for each platform that can run it, with the release's published SHA-256.
const NEOC = {
  'linux-x64': ['neoc-x86_64-unknown-linux-gnu', '6b0840c21e73bf29e868f3c9cf2e9a1f5de8a90fc727f3e46badb45c22534dd4'],
  'linux-arm64': ['neoc-aarch64-unknown-linux-gnu', '65be72ee544b8afeec3fd1833ba867b80c42a1b7821f75b17501fbaa410e58cf'],
  'darwin-arm64': ['neoc-aarch64-apple-darwin', '5796db9d018493c81966732aa7d6c1eacc521855f53a36448809bdd21d1ada36'],
  'win32-x64': ['neoc-x86_64-pc-windows-gnu.exe', '6b0f1c523832f02519051ffd1ca3ccd1d1e2a9274430f698f94aecdd72e3cb9a'],
};
// An app whose loom config allows one of these native modules gets its library in the package. The runtime
// checks each against its ABI. Name -> [repository, version, archive SHA-256].
const MODULES = {
  hyper: ['neoc-vnd-hyper', '0.1.0', '1bb54da5e7732fcd7923b17d533c26acd584360c941a377031ef414850f6811d'],
  keyring: ['neoc-vnd-keyring', '0.1.0', '0514a24168f2bffec1ff97fa06f8656981f4a8bfd16f4a8eee4ba7e5a7d73047'],
  agent_client_protocol: ['neoc-vnd-agent-client-protocol', '0.1.0', '2a91539a48ae12fbef72e82c92f2850bbaa8acf3466e1920acab3ca4cc1d8941'],
  portable_pty: ['neoc-vnd-portable-pty', '0.2.0', 'a633bd8796d6291a406f57e97d0abd5ada9e1e587bd51f4b6db5a2564b8c57f7'],
  service_manager: ['neoc-vnd-service-manager', '0.1.1', '648f5d95aae0a8defdac6e30cb7d3ace13ed05417797acfa5392849e41fdf0cd'],
  sysinfo: ['neoc-vnd-sysinfo', '0.1.0', 'e5636f70cd27591a874a9dce04958e752c4a4a0d8ebb90257147dd07ef52b55c'],
  dns: ['neoc-vnd-dns', '0.2.0', '0d353dccbc436eb9516da705289804b52c3c030907af822bec9dabeb29961a8a'],
  bollard: ['neoc-vnd-bollard', '0.1.0', '58a2d79139f8e0cdd6f78f31bd10aa690e3c30e39f2e44f296a9e469c0d47edf'],
};
const MODULE_ABI = 'neoc-module/1 luau/740 mlua/0.12.2';
const CACHE = '.neoc-cache';
// The launcher's folder: it owns the registry every app writes its desktop entry to.
const DESKTOP_DIR = 'desktop';
// A change to any of these touches every app.
const SHARED = /^(packages\/|package\.json$|bun\.lock$|\.gitlab-ci\.yml$|scripts\/deploy\.mjs$)/;

const fail = message => { console.error(message); process.exit(1); };
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const flags = new Set(process.argv.slice(2).filter(arg => arg.startsWith('--')));
const names = process.argv.slice(2).filter(arg => !arg.startsWith('--'));

// ---- Which apps ----

// Apps live in apps/: each folder with an app/neocloud.json.
const folderOf = new Map();
for (const dir of readdirSync('apps').filter(dir => existsSync(`apps/${dir}/app/neocloud.json`))) folderOf.set(dir, `apps/${dir}`);
const allApps = [...folderOf.keys()].sort();

function changedApps() {
  let base = process.env.DEPLOY_BASE || '';
  if (!base) {
    try { base = git('merge-base', 'HEAD', 'origin/main'); } catch { fail('No origin/main to compare with: name the apps, or use --all.'); }
  }
  if (/^0+$/.test(base)) return allApps;
  const changed = [
    ...git('diff', '--name-only', base).split('\n'),
    ...git('ls-files', '--others', '--exclude-standard').split('\n'),
  ].filter(Boolean);
  if (changed.some(path => SHARED.test(path))) return allApps;
  return allApps.filter(dir => changed.some(path => path.startsWith(`${folderOf.get(dir)}/`)));
}

function selection() {
  if (flags.has('--all')) return allApps;
  const requested = names.length ? names : (process.env.DEV_APPS || '').split(/\s+/).filter(Boolean);
  if (requested.length === 1 && requested[0] === 'all') return allApps;
  if (requested.length) {
    const unknown = requested.filter(dir => !allApps.includes(dir));
    if (unknown.length) fail(`Unknown app folder: ${unknown.join(', ')}. Apps: ${allApps.join(', ')}.`);
    return requested;
  }
  return changedApps();
}

const selected = selection();

// ---- Version and label ----

const sha = process.env.DEPLOY_SHA || git('rev-parse', 'HEAD');
const dirty = !process.env.DEPLOY_SHA && git('status', '--porcelain') !== '';
const version = `0.0.0-dev.g${sha.slice(0, 12)}${dirty ? '.dirty' : ''}`;
const label = process.env.DEPLOY_LABEL || `local:${sha.slice(0, 12)}${dirty ? '-dirty' : ''}`;
/** Say what is deployed, or stop when nothing is. */
function announce() {
  if (!selected.length) { console.log('No app changed: nothing to deploy.'); process.exit(0); }
  console.log(`Deploying ${selected.join(' ')} as ${version}`);
}
if (flags.has('--dry-run')) { announce(); process.exit(0); }

// ---- Target ----

// DEPLOY_NAMESPACE picks the target: dev (the default) is dev~<app> on listener 8444; main is the bare <app> on 8443.
const namespace = process.env.DEPLOY_NAMESPACE || 'dev';
if (!['dev', 'main'].includes(namespace)) fail('DEPLOY_NAMESPACE must be dev or main.');
const isMain = namespace === 'main';
const sealOnly = flags.has('--seal-only');
const host = process.env.VOS_DEV_HOST || '';
const token = process.env.NEOCLOUD_API_TOKEN || '';
if (!sealOnly) {
  if (!host || !token) {
    if (!selected.length) announce(); // nothing to deploy, and no node to tidy
    fail('Set VOS_DEV_HOST and NEOCLOUD_API_TOKEN in .env (see .env.example) or the environment.');
  }
  // A bare hostname only, so the token can only go to the host named: no scheme, port, path or credentials.
  if (!/^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(host)) fail('VOS_DEV_HOST must be a bare hostname, such as vos-dev.example.ts.net.');
}
const apiOrigin = `https://${host}:${process.env.NEOCLOUD_API_PORT || 8443}`;
const listenerOrigin = `https://${host}:${process.env.NEOCLOUD_LISTENER_PORT || (isMain ? 8443 : 8444)}`;
/** The app's name on the node: dev~<id> in the dev namespace, the bare id in main. */
const nodeAppName = id => `${isMain ? '' : 'dev~'}${id}`;
const manifestOf = dir => JSON.parse(readFileSync(`${folderOf.get(dir)}/app/neocloud.json`, 'utf8'));

// ---- Registry entries with no app ----

/** A read of the node's control API. Only these requests and the upload carry the credential; no redirect is followed. */
async function operatorGet(path) {
  const response = await fetch(`${apiOrigin}${path}`, {
    redirect: 'manual', signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`The node refused GET ${path} (HTTP ${response.status}).`);
  return response.json();
}

/** The registry keys whose app the node no longer has. Only the desktop can delete them (the KV API is read-only). */
async function findRegistryOrphans() {
  const [{ apps }, { entries }] = await Promise.all([
    operatorGet('/api/apps'),
    operatorGet(`/api/apps/${nodeAppName(manifestOf(DESKTOP_DIR).app)}/kv?namespace=registry`),
  ]);
  return entries.map(entry => entry.key).filter(key => !Object.hasOwn(apps, nodeAppName(key)) && !key.includes('\n'));
}

let orphans = [];
if (!sealOnly) {
  try { orphans = await findRegistryOrphans(); } catch (error) { console.warn(`Warning: the registry was not checked: ${error.message}`); }
}
// The desktop removes these keys once, when the revision carrying them loads.
const varsFor = orphans.length ? { [DESKTOP_DIR]: { REGISTRY_ORPHANS: orphans.join('\n') } } : {};
if (orphans.length) {
  console.log(`Registry entries with no app: ${orphans.join(' ')}. The desktop is deployed to remove them.`);
  if (!selected.includes(DESKTOP_DIR)) selected.push(DESKTOP_DIR);
}
announce();

// ---- The pinned tools ----

async function pinned(file, url, expected, mode) {
  mkdirSync(CACHE, { recursive: true });
  const path = join(CACHE, file);
  if (!existsSync(path) || sha256(readFileSync(path)) !== expected) {
    console.log(`Downloading ${file}`);
    const response = await fetch(url);
    if (!response.ok) fail(`Could not download ${file} (HTTP ${response.status}).`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (sha256(bytes) !== expected) fail(`${file} failed SHA-256 verification.`);
    writeFileSync(path, bytes);
  }
  if (mode) chmodSync(path, mode);
  return path;
}

let neocPath;
async function neoc() {
  if (neocPath) return neocPath;
  const pin = NEOC[`${process.platform}-${process.arch}`];
  if (!pin) fail(`There is no pinned neoc CLI for ${process.platform} ${process.arch}.`);
  neocPath = await pinned(pin[0], NEOC_BASE + pin[0], pin[1], 0o755);
  return neocPath;
}

/** A pinned native library, checked against the runtime ABI. */
async function moduleLibrary(name, scratch) {
  const [repository, moduleVersion, expected] = MODULES[name];
  const url = `https://github.com/flying-dice/${repository}/releases/download/v${moduleVersion}/neoc-${name}-${moduleVersion}-x86_64-unknown-linux-gnu.tar.gz`;
  const archive = await pinned(`${name}-${moduleVersion}.tar.gz`, url, expected);
  const dir = join(scratch, name);
  mkdirSync(dir, { recursive: true });
  if (spawnSync('tar', ['-xzf', archive, '-C', dir], { stdio: 'inherit' }).status !== 0) fail(`Could not unpack the ${name} release.`);
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  if (manifest.name !== name || manifest.target !== 'x86_64-unknown-linux-gnu' || manifest.abi !== MODULE_ABI) {
    fail(`The ${name} release does not match the runtime ABI.`);
  }
  const bytes = readFileSync(join(dir, manifest.library));
  if (bytes.subarray(0, 4).toString('latin1') !== '\x7fELF') fail(`Expected an ELF ${name} library.`);
  return bytes;
}

// ---- One app ----

/** Build and seal one app; `vars` are added to its manifest's. */
async function sealApp(dir, scratch, vars) {
  const folder = folderOf.get(dir);
  const manifest = manifestOf(dir);
  const id = manifest.app;
  if (!/^[a-z][a-z0-9-]{0,47}$/.test(id)) throw new Error(`Bad app id in ${folder}/app/neocloud.json: ${id}`);

  const built = spawnSync('bun', ['run', 'build'], { cwd: folder, stdio: 'inherit' });
  if (built.status !== 0) throw new Error('The build failed.');

  // The app folder, with the build laid over its public/ when the build is not written there.
  const stage = mkdtempSync(join(scratch, `${dir}-`));
  cpSync(`${folder}/app`, stage, { recursive: true });
  if (existsSync(`${folder}/build/public`)) cpSync(`${folder}/build/public`, join(stage, 'public'), { recursive: true });
  const page = join(stage, 'public', 'index.html');
  if (!existsSync(page) || statSync(page).size === 0) throw new Error(`${folder} has no public/index.html.`);

  // The manifest and the loom config carry the dev version; an app with no loom config gets the default one.
  manifest.version = version;
  manifest.vars = { ...(manifest.vars || {}), ...vars, NAMESPACE: namespace }; // the apps that differ by namespace read it
  writeFileSync(join(stage, 'neocloud.json'), JSON.stringify(manifest, null, 2) + '\n');
  const loomPath = join(stage, 'loom.config.luau');
  const loom = existsSync(loomPath)
    ? readFileSync(loomPath, 'utf8').replace(/version = "[^"]*"/, `version = "${version}"`)
    : `return {\n    package = { name = ${JSON.stringify(id)}, version = ${JSON.stringify(version)} },\n    neoc = { runtime = "${RUNTIME}", entry = ${JSON.stringify(manifest.entry || 'main.luau')}, targets = { "${TARGET}" } },\n}\n`;
  writeFileSync(loomPath, loom);

  const extra = [];
  const allowed = /allow\s*=\s*\{([^}]*)\}/.exec(loom)?.[1].match(/"([a-z_]+)"/g)?.map(entry => entry.slice(1, -1)) ?? [];
  for (const name of allowed) {
    if (!MODULES[name]) fail(`${folder} allows "${name}", which has no pinned library in scripts/deploy.mjs.`);
    // Supplied for the Linux target from a file, so the package builds the same on any machine that runs neoc.
    const library = await moduleLibrary(name, scratch);
    const file = join(scratch, `${dir}-${name}.so`);
    writeFileSync(file, library);
    extra.push('--native', `${TARGET}:native/${name}.so=${file}`, '--sha256', `${TARGET}:native/${name}.so=${sha256(library)}`);
  }

  const out = join(scratch, `${id}-out`);
  mkdirSync(out, { recursive: true });
  const sealed = spawnSync(await neoc(), ['build', '--project', stage, '--target', TARGET, '--out', out, ...extra], { stdio: 'inherit' });
  if (sealed.status !== 0) throw new Error('neoc could not build the package.');
  const file = readdirSync(out).find(name => name.endsWith('.app.ntar'));
  if (!file) throw new Error('neoc built no .app.ntar package.');
  return { id, path: join(out, file) };
}

async function upload({ id, path }) {
  // A redirect is never followed.
  const response = await fetch(`${apiOrigin}/api/apps/${nodeAppName(id)}/deployments?grant_declared=true&label=${encodeURIComponent(label)}`, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(90_000), body: readFileSync(path),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/vnd.neoc.app+ntar' },
  });
  if (!response.ok) throw new Error(`The node refused the upload (HTTP ${response.status}).`);
  const reply = await response.json();
  const has = value => (Array.isArray(value) ? value.length > 0 : Boolean(value));
  if (has(reply.pending) || !/^[0-9a-f]{16}$/.test(reply.revision ?? '')) {
    throw new Error(`Incomplete deployment. Check the dev project in NeoCloud. Reply: ${JSON.stringify(reply).slice(0, 400)}`);
  }
  if (has(reply.skipped)) console.warn(`Warning: not stored: ${reply.skipped.join(', ')}`);
  return reply.revision;
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** The dev listener serves the new revision, and the backend loads: its first request registers the app with the
 *  launcher, and one that fails to load answers 5xx (the static page would not show it). A 404 only means no such route. */
async function verify(id, revision) {
  const live = `${listenerOrigin}/apps/${id}`;
  let served = false;
  for (let attempt = 0; attempt < 10 && !served; attempt++) {
    try {
      const page = await fetch(`${live}/index.html`, { signal: AbortSignal.timeout(5000) });
      served = page.status === 200 && page.headers.get('x-neocloud-revision') === revision;
    } catch { /* the listener is still switching */ }
    if (!served) await wait(1000);
  }
  if (!served) throw new Error(`The dev listener did not serve ${revision}.`);
  let status = 0;
  try { status = (await fetch(`${live}/api/health`, { signal: AbortSignal.timeout(20_000) })).status; } catch { /* below */ }
  if (status < 100 || status >= 500) throw new Error(`The backend did not load (HTTP ${status || 'no answer'}).`);
  return live;
}

// ---- Run ----

const scratch = mkdtempSync(join(tmpdir(), 'neocloud-deploy-'));
const failed = [];
try {
  for (const dir of selected) {
    console.log(`\n== ${dir}`);
    try {
      const sealed = await sealApp(dir, scratch, varsFor[dir]);
      if (sealOnly) { console.log(`Sealed: ${sealed.path}`); continue; }
      const revision = await upload(sealed);
      console.log(`Live: ${await verify(sealed.id, revision)}/ (${revision})`);
    } catch (error) {
      console.error(`${dir}: ${error.message}`);
      failed.push(dir);
    }
  }
} finally {
  if (!sealOnly) rmSync(scratch, { recursive: true, force: true });
}
if (failed.length) fail(`Deploy failed for: ${failed.join(' ')}`);
