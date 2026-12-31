// The tests of neoc2:stage and neoc2:deploy. They are offline: the apps are made in a temporary folder, their builds only
// write files, and the server is a function in place of fetch. Only the last tests read the real apps, and build none.
// neoc2.host.test.mjs runs the handlers of the real apps, for which it needs a neocloud.

import { YAML } from 'bun';
import { afterEach, beforeEach, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { deployTarget } from './neoc2-deploy.mjs';
import { APPS, NEEDS, ROOT, archivePath, importsOf, isPublisher, readApp, selectApps, stageApp, withoutTokens } from './neoc2-stage.mjs';
import { parseArguments, run } from './neoc2.mjs';

const VERSION = '0.0.0-dev.gabc';
const REGISTRY = 'kv://apps/registry';
const PAGE = '<!doctype html><title>App</title>';
const LONG = `assets/${'a'.repeat(60)}/${'b'.repeat(60)}.js`;
const BINARY = Buffer.from([0, 255, 10, 13, 128]);
// The 15 apps that register themselves with the launcher. The demos don't.
const PUBLISHERS = [
  'assistants', 'chats', 'containers', 'dns', 'keychain', 'notebooks', 'notes', 'pages', 'processes', 'projects', 'pwadebug',
  'services', 'skills', 'terminal', 'todos',
];
const DEMOS = ['notes-react', 'notes-svelte', 'notes-vanilla', 'notes-vue'];

let root;

function write(path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

const PUBLISH = `require("${REGISTRY}"):put("notes", {})\n`;
const SERVE = 'local http = require("@neocloud/http")\nhttp.on_request(function() end)\n';

function writeApp(folder, change = {}, main = PUBLISHERS.includes(folder) ? PUBLISH + SERVE : SERVE) {
  const id = APPS.get(folder) ?? folder;
  const resources = {
    ...(id === 'apps' && { resources: { kv: { registry: { share: '*' } } } }),
    ...((id === 'apps' || PUBLISHERS.includes(folder)) && { resource_allowlist: [REGISTRY] }),
  };
  write(`apps/${folder}/app/neocloud.json`, JSON.stringify({ app: id, version: '0', apis: ['@neocloud/http'], ...resources, ...change }));
  write(`apps/${folder}/app/main.luau`, main);
}

/** In place of Vite. */
function build(home) {
  mkdirSync(join(home, 'build/public', dirname(LONG)), { recursive: true });
  writeFileSync(join(home, 'build/public/index.html'), PAGE);
  writeFileSync(join(home, 'build/public', LONG), BINARY);
}

const stageNotes = (options = {}) => stageApp('notes', { target: 'dev', version: VERSION, root, build, ...options });

/** Reads a tar without any code of the staging. */
function unpack(archive) {
  const tar = gunzipSync(archive);
  const files = new Map();
  const text = (at, length) => tar.toString('utf8', at, at + length).split('\0')[0].trim();
  let at = 0;
  for (; tar[at]; ) {
    const header = Buffer.from(tar.subarray(at, at + 512));
    header.fill(' ', 148, 156);
    expect(parseInt(text(at + 148, 8), 8)).toBe(header.reduce((sum, byte) => sum + byte, 0));
    expect(text(at + 257, 6)).toBe('ustar');
    expect(text(at + 156, 1)).toBe('0');
    const size = parseInt(text(at + 124, 12), 8);
    const prefix = text(at + 345, 155);
    files.set((prefix && `${prefix}/`) + text(at, 100), Buffer.from(tar.subarray(at + 512, at + 512 + size)));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  expect(tar.length - at).toBe(1024);
  expect(tar.subarray(at).every(byte => byte === 0)).toBe(true);
  return files;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'neoc2-test-'));
  for (const folder of APPS.keys()) writeApp(folder);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

// ---- The command line ----

test('a target must be named, and only dev and main are targets', () => {
  for (const rest of [['--all'], ['--target'], ['--target', 'prod', '--all'], ['--target', '--all'], ['--target=', 'notes']]) {
    expect(() => parseArguments(['stage', ...rest])).toThrow('There is no default');
  }
  expect(() => parseArguments(['stage', '--target', 'dev', '--target', 'main', '--all'])).toThrow('once');
  expect(() => parseArguments(['stage', '--target', 'dev', '--al'])).toThrow('Unknown option');
  expect(() => parseArguments(['--target', 'dev', '--all'])).toThrow('must be stage or deploy');
  for (const rest of [['--target', 'dev', 'notes'], ['--', '--target=dev', 'notes']]) {
    expect(parseArguments(['deploy', ...rest])).toEqual({ command: 'deploy', target: 'dev', all: false, folders: ['notes'] });
  }
});

test('all 20 apps can be selected, the launcher first and each app after those it needs', () => {
  const all = selectApps([], true, root);
  expect(all).toHaveLength(20);
  expect(all[0]).toBe('desktop');
  expect([...all].sort()).toEqual(['desktop', ...PUBLISHERS, ...DEMOS].sort());
  expect(all.filter(isPublisher).sort()).toEqual(PUBLISHERS);
  expect(selectApps(['notes', 'desktop', 'notes'], false, root)).toEqual(['desktop', 'notes']);
  expect(selectApps(['assistants', 'chats'], false, root)).toEqual(['chats', 'assistants']);
  for (const [folder, needed] of NEEDS) for (const other of needed) expect(all.indexOf(other)).toBeLessThan(all.indexOf(folder));
  writeApp('clock');
  expect(() => selectApps(['notes', 'clock'], false, root)).toThrow('clock: this app is not in APPS');
  expect(() => selectApps(['../notes'], false, root)).toThrow('no such app folder');
  expect(() => selectApps([], false, root)).toThrow('--all');
  expect(() => selectApps(['notes'], true, root)).toThrow('not both');
});

// ---- Staging ----

test('an archive has the files of app/ and of the build, at its root and byte for byte', () => {
  writeApp('notes', { apis: ['@neocloud/http', '@neocloud/env'], vars: { KIND: 'plain' } }, `${PUBLISH}require("@neocloud/env")\nrequire("./lib/text")\n`);
  write('apps/notes/app/lib/text.luau', 'return {}');
  write('apps/notes/app/.env', 'SECRET=1');
  write('apps/notes/app/public/index.html', 'old');
  write('apps/notes/app/public/icons/a.png', BINARY);
  write('apps/notes/build/public/stale.js', 'of an earlier build');

  const { id, archive } = stageNotes();
  expect(id).toBe('notes');
  const files = unpack(archive);
  expect([...files.keys()]).toEqual(['lib/text.luau', 'main.luau', 'neocloud.json', `public/${LONG}`, 'public/icons/a.png', 'public/index.html']);
  expect(files.get('public/index.html').toString()).toBe(PAGE);
  expect(files.get(`public/${LONG}`).equals(BINARY)).toBe(true);
  expect(files.get('main.luau').equals(readFileSync(join(root, 'apps/notes/app/main.luau')))).toBe(true);
  // The version and the target are stamped, and the grants are exactly those of the app.
  expect(JSON.parse(files.get('neocloud.json'))).toEqual({
    app: 'notes', version: VERSION, apis: ['@neocloud/http', '@neocloud/env'], vars: { KIND: 'plain', NAMESPACE: 'dev' },
    resource_allowlist: [REGISTRY],
  });
  // Another program reads the same names.
  const listed = spawnSync('tar', ['-tzf', '-'], { input: archive, encoding: 'utf8' });
  expect(listed.status).toBe(0);
  expect(listed.stdout.trim().split(/\r?\n/)).toEqual([...files.keys()]);
});

test('the same files make the same archive, and the app itself is not changed', () => {
  const before = readFileSync(join(root, 'apps/notes/app/neocloud.json'), 'utf8');
  expect(stageNotes().archive.equals(stageNotes().archive)).toBe(true);
  expect(readFileSync(join(root, 'apps/notes/app/neocloud.json'), 'utf8')).toBe(before);
});

test('--all writes the 20 archives of its target, with the launcher as apps', async () => {
  const staged = await run(['stage', '--target', 'main', '--all'], { root, build, version: VERSION, env: {}, log() {} });
  expect(staged).toHaveLength(20);
  expect(staged.filter(({ publishes }) => publishes).map(({ id }) => id).sort()).toEqual(PUBLISHERS);
  for (const [folder, id] of APPS) {
    const files = unpack(readFileSync(join(root, `build/neoc2/main/${id}.tar.gz`)));
    const manifest = JSON.parse(files.get('neocloud.json'));
    expect([folder, manifest.app, manifest.vars.NAMESPACE]).toEqual([folder, id, 'main']);
  }
  const launcher = JSON.parse(unpack(readFileSync(archivePath('apps', 'main', root))).get('neocloud.json'));
  expect(launcher.resources).toEqual({ kv: { registry: { share: '*' } } });
  expect(launcher.resource_allowlist).toEqual([REGISTRY]);
  expect(existsSync(join(root, 'build/neoc2/dev'))).toBe(false);
});

test('one app that fails leaves no archive, not even an older one', async () => {
  const stageBoth = () => run(['stage', '--target', 'dev', 'notes', 'projects'], { root, build, version: VERSION, env: {}, log() {} });
  await stageBoth();
  writeApp('projects', { exports: { list: {} } });
  await expect(stageBoth()).rejects.toThrow('projects: neocloud.json: the NeoC2 host does not support "exports"');
  for (const id of ['notes', 'projects']) expect(existsSync(archivePath(id, 'dev', root))).toBe(false);
});

test('a build must write a page, and an earlier one does not count', () => {
  build(join(root, 'apps/notes'));
  expect(() => stageNotes({ build() {} })).toThrow('no build/public');
  expect(() => stageNotes({ build: home => { build(home); writeFileSync(join(home, 'build/public/index.html'), ''); } })).toThrow('index.html');
  expect(() => stageNotes({ build() { throw new Error('the build failed'); } })).toThrow('the build failed');
});

test('a manifest that asks for what the host has not is refused, not changed', () => {
  for (const [change, problem] of [
    [{ exports: { list: {} } }, '"exports"'],
    [{ grants: ['net'] }, '"grants"'],
    [{ app: 'projects' }, '"app" must be "notes"'],
    [{ apis: ['neocloud:http'] }, '"neocloud:http"'],
    [{ apis: ['@neoc/json'] }, '"@neoc/json"'],
    [{ apis: ['@neocloud/queue'] }, '"@neocloud/queue"'],
    [{ apis: ['@bollard'] }, '"@bollard"'],
    [{ apis: '@neocloud/http' }, '"apis" must be a list'],
    [{ resource_allowlist: ['ipc://keychain/secrets_get'] }, 'ipc://keychain/secrets_get'],
    [{ resource_allowlist: ['kv://notes/registry'] }, 'kv://notes/registry'],
    [{ resources: { kv: { registry: { share: '*' } } } }, 'only the app apps'],
    [{ vars: { NUMBER: 1 } }, 'vars.NUMBER'],
    [{ entry: 'other.luau' }, '"entry"'],
    [{ entry: 'public/main.luau' }, '"entry"'],
  ]) {
    writeApp('notes', change);
    expect(() => readApp('notes', root)).toThrow(problem);
  }
  for (const resources of [{ sql: {} }, { kv: { other: {} } }, { kv: { registry: { share: 'notes' } } }, { kv: { registry: { share: '*', ttl: 1 } } }]) {
    writeApp('desktop', { resources });
    expect(() => readApp('desktop', root)).toThrow('only the app apps');
  }
  write('apps/notes/app/neocloud.json', '{');
  expect(() => readApp('notes', root)).toThrow('neocloud.json: ');
});

test('a Loom config and native modules are refused', () => {
  write('apps/notes/app/loom.config.luau', 'return {}');
  expect(() => readApp('notes', root)).toThrow('loom.config.luau: the NeoC2 host has no Loom packages');
  rmSync(join(root, 'apps/notes/app/loom.config.luau'));
  write('apps/notes/app/native/dns.so', BINARY);
  expect(() => stageNotes()).toThrow('native/dns.so');
});

test('each import must be declared, offered by the host, or a file of the app', () => {
  for (const [main, problem] of [
    ['require("@neocloud/json")', '@neocloud/json is not in the "apis"'],
    [`require("${REGISTRY}")`, `${REGISTRY} is not in the "resource_allowlist"`],
    ['require("neocloud:http")', '"neocloud:http"'],
    ['require("@neoc/json")', '"@neoc/json"'],
    ['require("@bollard")', '"@bollard"'],
    ['require("ipc://keychain/secrets_get")', '"ipc://keychain/secrets_get"'],
    ['require("text")', '"text"'],
    ['require("./none")', '"./none" leads to no file'],
    ['require("../../projects/app/main")', 'leads to no file'],
    ['pcall(require, "@bollard")', 'each require must be a call'],
    ['require("@neocloud/" .. name)', 'each require must be a call'],
    ['local text = `{require("@bollard")}`', 'each require must be a call'],
  ]) {
    writeApp('notes', { resource_allowlist: [] }, main);
    expect(() => readApp('notes', root)).toThrow(problem);
  }
  writeApp('notes', {}, `${PUBLISH}require("./lib")\n`);
  write('apps/notes/app/lib/init.luau', 'return require("@self/text")');
  write('apps/notes/app/lib/text.luau', 'return require("../main")');
  expect([...readApp('notes', root).files.keys()].sort()).toEqual(['lib/init.luau', 'lib/text.luau', 'main.luau', 'neocloud.json']);
});

test('an app that does not put itself on the launcher is refused, unless it is a demo', () => {
  for (const folder of PUBLISHERS) {
    writeApp(folder, {}, SERVE);
    expect(() => readApp(folder, root)).toThrow('must put itself on the launcher when it starts');
  }
  for (const folder of ['desktop', ...DEMOS]) readApp(folder, root);
});

test('comments and texts are no imports', () => {
  const source = `-- require("a")
    --[[ require("b") ]] --[==[ ]] require("c") ]==]
    local text = 'require("d") -- "' .. [[ require("e") ]]
    local one, two = require("one"), require 'two' -- the end`;
  expect(importsOf(source)).toEqual(['one', 'two']);
});

test('an app over the limits of the host is refused', () => {
  write('apps/notes/app/public/large.bin', Buffer.alloc(8 << 20));
  expect(() => stageNotes()).toThrow('8 MiB');
});

// ---- Where a deploy goes ----

const ENV = {
  NEOC2_DEV_ORIGIN: 'https://dev.example.test',
  NEOC2_MAIN_ORIGIN: 'https://main.example.test',
  NEOC2_DEV_TOKEN: 'dev-secret',
  NEOC2_MAIN_TOKEN: 'main-secret',
};

test('each target has its own server and token', () => {
  expect(deployTarget('dev', ENV)).toEqual({ target: 'dev', origin: 'https://dev.example.test', token: 'dev-secret' });
  expect(deployTarget('main', ENV)).toEqual({ target: 'main', origin: 'https://main.example.test', token: 'main-secret' });
  // A job for dev needs no token of main, and main can be there before dev.
  expect(deployTarget('dev', { ...ENV, NEOC2_MAIN_TOKEN: undefined }).token).toBe('dev-secret');
  expect(deployTarget('main', { NEOC2_MAIN_ORIGIN: ENV.NEOC2_MAIN_ORIGIN, NEOC2_MAIN_TOKEN: 'main-secret' }).token).toBe('main-secret');
  expect(deployTarget('dev', { ...ENV, NEOC2_DEV_ORIGIN: 'http://127.0.0.1:8080/' }).origin).toBe('http://127.0.0.1:8080');
});

test('a mix-up of targets is refused, and no setting stands in for another', () => {
  const legacy = { VOS_DEV_HOST: 'old.example.test', NEOCLOUD_API_TOKEN: 'old', NEOCLOUD_TOKEN: 'old', NEOCLOUD_URL: 'https://old.example.test' };
  for (const [target, change, problem] of [
    ['dev', { NEOC2_DEV_ORIGIN: undefined, ...legacy }, 'Set NEOC2_DEV_ORIGIN'],
    ['dev', { NEOC2_MAIN_ORIGIN: undefined }, 'Set NEOC2_MAIN_ORIGIN'],
    ['main', { NEOC2_MAIN_ORIGIN: undefined, ...legacy }, 'Set NEOC2_MAIN_ORIGIN'],
    ['dev', { NEOC2_DEV_TOKEN: undefined, ...legacy }, 'Set NEOC2_DEV_TOKEN'],
    ['main', { NEOC2_MAIN_TOKEN: '', ...legacy }, 'Set NEOC2_MAIN_TOKEN'],
    ['dev', { NEOC2_DEV_TOKEN: 'main-secret' }, 'are the same'],
    ['dev', { NEOC2_DEV_TOKEN: 'dev secret\n' }, 'has a space'],
    ...['https://main.example.test', 'https://MAIN.example.test:443/', 'https://main.example.test.'].flatMap(origin => [
      ['dev', { NEOC2_DEV_ORIGIN: origin }, 'the same server'],
      ['main', { NEOC2_DEV_ORIGIN: origin }, 'the same server'],
    ]),
    ['dev', { NEOC2_DEV_ORIGIN: 'http://localhost:8080', NEOC2_MAIN_ORIGIN: 'http://127.0.0.1:8080' }, 'the same server'],
    ['prod', {}, 'dev or main'],
  ]) {
    expect(() => deployTarget(target, { ...ENV, ...change })).toThrow(problem);
  }
});

test('an origin is only an origin, with https outside of this computer', () => {
  for (const origin of ['dev.example.test', 'http://dev.example.test', 'http://127.example.test', 'ftp://localhost', 'https://a:hidden@dev.example.test', 'https://dev.example.test/apps', 'https://dev.example.test/?a=hidden']) {
    let message = '';
    try { deployTarget('dev', { ...ENV, NEOC2_DEV_ORIGIN: origin }); } catch (error) { ({ message } = error); }
    expect(message).toContain('NEOC2_DEV_ORIGIN');
    expect(message).not.toContain('hidden');
  }
});

test('builds do not get the tokens', () => {
  expect(withoutTokens({ ...ENV, PATH: 'bin' })).toEqual({ NEOC2_DEV_ORIGIN: ENV.NEOC2_DEV_ORIGIN, NEOC2_MAIN_ORIGIN: ENV.NEOC2_MAIN_ORIGIN, PATH: 'bin' });
});

// ---- Deploying ----

/**
 * A server as docs/neocloud-api.md in NeoC2 has it, without any app. `change` can answer a request in its place. An app that
 * asks for the registry gets its entry there only if the launcher is live before it.
 */
function serverWith(change = () => {}) {
  const requests = [];
  const versions = new Map();
  const entries = new Map();
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const fetcher = async (url, options) => {
    const { origin, pathname } = new URL(url);
    const request = { origin, path: pathname, route: `${options.method} ${pathname}`, ...options };
    requests.push(request);
    const changed = await change(request, versions);
    if (changed) return changed;
    if (request.route === 'GET /api/apps') return json(200, { apps: [] });
    const id = /^\/(?:api\/)?apps\/([^/]+)\//.exec(pathname)[1];
    if (pathname.startsWith('/apps/') && !versions.has(id)) return new Response(`there is no app \`${id}\``, { status: 404 });
    if (request.route === 'GET /apps/apps/api/apps') return json(200, [...entries].map(([key, value]) => ({ key, value })));
    if (request.route === `POST /api/apps/${id}/deployments`) {
      const manifest = JSON.parse(unpack(options.body).get('neocloud.json'));
      if (id !== 'apps' && versions.has('apps') && manifest.resource_allowlist?.includes(REGISTRY)) {
        entries.set(id, { title: id, url: `/apps/${id}/` });
      }
      versions.set(id, (versions.get(id) ?? 0) + 1);
      return json(201, { name: id, path: `/apps/${id}/`, state: 'running', version: versions.get(id) });
    }
    if (pathname === `/api/apps/${id}/deployments`) {
      const live = versions.get(id);
      return live ? json(200, { deployments: [{ version: live, live: true }, { version: live + 7, live: false }] }) : json(404, { error: 'there is no app' });
    }
    if (pathname.endsWith('/index.html')) return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (pathname.endsWith('/api/health')) return json(200, { status: 'ok' });
    return json(404, { error: 'not found' });
  };
  return { requests, fetcher, uploads: () => requests.filter(({ method }) => method === 'POST') };
}

const deployWith = (server, folders = ['notes'], { target = 'dev', env = ENV, log = () => {} } = {}) =>
  run(['deploy', '--target', target, ...folders], { root, build, version: VERSION, env, fetcher: server.fetcher, log });

async function errorOf(promise) {
  try { await promise; } catch (error) { return error; }
  throw new Error('It did not fail.');
}
const failureOf = async promise => (await errorOf(promise)).message;

test('a deploy uploads what was staged, launcher first, and checks that it is live', async () => {
  const server = serverWith();
  const lines = [];
  await deployWith(server, ['--all'], { log: line => lines.push(line) });
  expect(server.uploads().map(({ path }) => path)).toEqual([...APPS.values()].map(id => `/api/apps/${id}/deployments`));
  for (const upload of server.uploads()) {
    expect(JSON.parse(unpack(upload.body).get('neocloud.json')).vars.NAMESPACE).toBe('dev');
    expect(upload.headers).toEqual({ Authorization: 'Bearer dev-secret', 'Content-Type': 'application/gzip' });
  }
  for (const { origin, path, headers, redirect } of server.requests) {
    expect(origin).toBe(ENV.NEOC2_DEV_ORIGIN);
    expect(redirect).toBe('manual');
    // Apps never see the token.
    expect('Authorization' in headers).toBe(path.startsWith('/api/'));
  }
  const routes = server.requests.map(({ route }) => route);
  expect(routes[0]).toBe('GET /api/apps');
  for (const route of ['GET /apps/apps/index.html', 'GET /apps/apps/api/apps', 'GET /api/apps/notes/deployments', 'GET /apps/notes/index.html', 'GET /apps/notes/api/health']) {
    expect(routes).toContain(route);
  }
  expect(lines).toContain('Live: apps version 1');
  expect(lines.join('\n')).not.toContain('secret');
  const all = [...APPS.values()].map(id => `${id} version 1`).join(', ');
  expect(lines.at(-1)).toBe(`Accepted by the server: ${all}\nVerified: ${all}\nNot known: none\nRefused: none\nNot attempted: none`);
});

const LIST = 'GET /apps/apps/api/apps';
const listReads = server => server.requests.filter(({ route }) => route === LIST).length;

test('--all checks the entry of each publisher, right after its upload, and of no demo', async () => {
  const server = serverWith();
  await deployWith(server, ['--all']);
  const readsAfter = new Map();
  let current;
  for (const { method, path, route } of server.requests) {
    if (method === 'POST') current = path.split('/')[3];
    else if (route === LIST) readsAfter.set(current, (readsAfter.get(current) ?? 0) + 1);
  }
  // The launcher's own read shows that it answers.
  expect(Object.fromEntries(readsAfter)).toEqual(Object.fromEntries(['apps', ...PUBLISHERS].map(id => [id, 1])));
  // Each but the launcher says that it is well, also the demos.
  const wellness = server.requests.filter(({ path }) => path.endsWith('/api/health')).map(({ path }) => path.split('/')[2]);
  expect(wellness.sort()).toEqual([...PUBLISHERS, ...DEMOS].sort());
});

test('a single publisher is registered if the launcher is there', async () => {
  for (const folder of PUBLISHERS) {
    const server = serverWith();
    const before = ['desktop', ...(NEEDS.get(folder) ?? [])];
    await deployWith(server, before);
    const lines = [];
    await deployWith(server, [folder], { log: line => lines.push(line) });
    expect(lines).toContain(`Live: ${folder} version 1`);
    expect(listReads(server)).toBe(before.length + 1);
  }
});

test('a single publisher on an empty server fails, and says what to do', async () => {
  for (const folder of PUBLISHERS.filter(folder => !NEEDS.has(folder))) {
    const server = serverWith();
    const lines = [];
    const problem = await failureOf(deployWith(server, [folder], { log: line => lines.push(line) }));
    expect(problem).toContain(`${folder}: Version 1 was accepted, but not verified: it is live, but not registered with the launcher`);
    expect(problem).toContain('there is no app `apps`');
    expect(problem).toContain('deploy desktop and then this app again');
    expect(lines).toEqual([expect.stringContaining('Staged: '), `Accepted: ${folder} version 1`]);
    expect(server.uploads()).toHaveLength(1);
  }
});

test('Assistants goes only where Chats is, or together with it', async () => {
  const empty = serverWith();
  const problem = await failureOf(run(['deploy', '--target', 'dev', 'desktop', 'assistants'], {
    root, version: VERSION, env: ENV, fetcher: empty.fetcher, log() {}, build() { throw new Error('This is before the builds.'); },
  }));
  expect(problem).toContain('assistants needs chats, which does not answer');
  expect(problem).toContain('there is no app `chats`');
  expect(empty.uploads()).toEqual([]);

  const broken = serverWith(({ route }) => (route === 'GET /apps/chats/api/health' ? Response.json({ status: 'broken' }) : undefined));
  expect(await failureOf(deployWith(broken, ['assistants']))).toContain('assistants needs chats');
  // In one deploy, Chats is first, and a Chats that fails stops it before Assistants.
  const { report } = await errorOf(deployWith(broken, ['desktop', 'assistants', 'chats']));
  expect(report).toMatchObject({ accepted: [{ id: 'apps' }, { id: 'chats' }], verified: [{ id: 'apps' }], unattempted: ['assistants'] });

  const server = serverWith();
  await deployWith(server, ['assistants', 'chats', 'desktop']);
  await deployWith(server, ['assistants']);
  expect(server.uploads().map(({ path }) => path.split('/')[3])).toEqual(['apps', 'chats', 'assistants', 'assistants']);
});

test('an entry that comes only with the first request to the app is too late', async () => {
  let isServed = false;
  const server = serverWith(({ route }) => {
    if (route === 'GET /apps/notes/api/health') isServed = true;
    return route === LIST ? Response.json(isServed ? [{ key: 'notes', value: { url: '/apps/notes/' } }] : []) : undefined;
  });
  expect(await failureOf(deployWith(server))).toContain('the launcher has no entry notes');
});

test('a publisher fails if its entry is missing or leads elsewhere', async () => {
  for (const [list, problem] of [
    [[], 'the launcher has no entry notes'],
    [[{ key: 'projects', value: { url: '/apps/notes/' } }], 'the launcher has no entry notes'],
    [[{ key: 'notes', value: { url: '/apps/dev~notes/' } }], 'its entry has the url "/apps/dev~notes/", not "/apps/notes/"'],
    [[{ key: 'notes', value: { url: '/apps/notes' } }], 'its entry has the url "/apps/notes", not "/apps/notes/"'],
    [[{ key: 'notes', value: {} }], 'its entry has the url undefined'],
    [[null, { key: 'notes', value: null }], 'its entry has the url undefined'],
    [{ notes: { url: '/apps/notes/' } }, 'the launcher gives no list of apps'],
  ]) {
    const server = serverWith(({ route }) => (route === LIST ? Response.json(list) : undefined));
    const message = await failureOf(deployWith(server, ['notes', 'projects']));
    expect(message).toContain(problem);
    expect(message).toContain('Accepted by the server: notes version 1\nVerified: none\nNot known: none\nRefused: none\nNot attempted: projects');
    expect(server.uploads()).toHaveLength(1);
  }
});

test('a demo needs no launcher', async () => {
  for (const folder of ['notes-vanilla', 'notes-svelte', 'notes-react', 'notes-vue']) {
    const server = serverWith();
    await deployWith(server, [folder]);
    expect(listReads(server)).toBe(0);
  }
});

test('main gets its own server, token and stamp', async () => {
  const server = serverWith();
  await deployWith(server, ['desktop', 'notes'], { target: 'main' });
  const [, upload] = server.uploads();
  expect([upload.origin, upload.headers.Authorization]).toEqual([ENV.NEOC2_MAIN_ORIGIN, 'Bearer main-secret']);
  expect(JSON.parse(unpack(upload.body).get('neocloud.json')).vars.NAMESPACE).toBe('main');
});

test('nothing is sent if the settings are wrong, and nothing is uploaded if an app is', async () => {
  const server = serverWith();
  await failureOf(deployWith(server, ['notes'], { env: { ...ENV, NEOC2_DEV_ORIGIN: ENV.NEOC2_MAIN_ORIGIN } }));
  await failureOf(deployWith(server, ['notes', 'clock']));
  expect(server.requests).toEqual([]);
  writeApp('projects', { apis: ['@neocloud/http', '@bollard'] });
  expect(await failureOf(deployWith(server, ['notes', 'projects']))).toContain('@bollard');
  expect(server.uploads()).toEqual([]);
});

test('a server that is not NeoC2, or refuses the token, gets no upload', async () => {
  for (const [answer, problem] of [
    [() => Response.json({ apps: { notes: '0123456789abcdef' } }), 'no NeoC2 NeoCloud server'],
    [() => Response.json({ error: 'this needs the token of the server' }, { status: 401 }), '401'],
    [() => new Response(null, { status: 302, headers: { location: 'https://main.example.test/api/apps' } }), '302'],
  ]) {
    const server = serverWith(({ route }) => (route === 'GET /api/apps' ? answer() : undefined));
    expect(await failureOf(deployWith(server))).toContain(problem);
    expect(server.requests).toHaveLength(1);
  }
});

test('a refused upload stops the deploy, and says what was done', async () => {
  const server = serverWith(({ route }) => (route === 'POST /api/apps/notes/deployments'
    ? Response.json({ error: 'notes: it failed, and dev-secret was sent' }, { status: 422 }) : undefined));
  const problem = await failureOf(deployWith(server, ['desktop', 'notes', 'projects']));
  expect(problem).toContain('notes: Not deployed: the server answered 422: notes: it failed, and [token] was sent');
  expect(problem).toContain('Accepted by the server: apps version 1\nVerified: apps version 1\nNot known: none\nRefused: notes\nNot attempted: projects');
  expect(server.uploads()).toHaveLength(2);
});

test('a redirect of an upload is not followed', async () => {
  const server = serverWith(({ method }) => (method === 'POST' ? new Response(null, { status: 307, headers: { location: 'https://main.example.test/' } }) : undefined));
  expect(await failureOf(deployWith(server))).toContain('a redirect, which is never followed');
  expect(server.uploads()).toHaveLength(1);
  expect(server.requests.every(({ origin }) => origin === ENV.NEOC2_DEV_ORIGIN)).toBe(true);
});

test('an upload with an unknown end is never sent again, and the live version is told', async () => {
  for (const answer of [
    () => Response.json({ error: 'the database of the server did not confirm the change: send it again' }, { status: 500 }),
    () => new Response('Bad gateway', { status: 502 }),
    // A proxy can say this after it has passed the upload on, and it looks like that of the server without room.
    () => new Response('Service unavailable', { status: 503, headers: { 'retry-after': '1' } }),
    () => Response.json({ error: 'the server has no room for the upload now' }, { status: 503 }),
    () => new Response('Gateway timeout', { status: 504 }),
    () => new Response('', { status: 200 }),
    () => Response.json({ name: 'projects', path: '/apps/projects/', version: 1 }, { status: 201 }),
    () => Response.json({ name: 'notes', path: '/apps/notes/', revision: '0123456789abcdef' }, { status: 201 }),
    () => new Response(new ReadableStream({ pull(controller) { controller.error(new Error('dev-secret broke off')); } }), { status: 201 }),
    () => { throw new Error('the connection with dev-secret broke'); },
  ]) {
    const server = serverWith(({ method }, versions) => {
      versions.set('notes', 4);
      return method === 'POST' ? answer() : undefined;
    });
    const lines = [];
    const { message, report } = await errorOf(deployWith(server, ['notes', 'projects'], { log: line => lines.push(line) }));
    expect(message).toContain('It is not known whether this was deployed');
    expect(message).toContain('The live version is now 4');
    expect(message).toContain('Accepted by the server: none\nVerified: none\nNot known: notes (the live version now: 4)\nRefused: none\nNot attempted: projects');
    expect(message).not.toContain('secret');
    expect(report).toEqual({ accepted: [], verified: [], unknown: [{ id: 'notes', live: 4 }], refused: [], unattempted: ['projects'] });
    expect(lines.join('\n')).not.toContain('Accepted');
    // One upload, then one look at the versions, and nothing more.
    expect(server.requests.map(({ route }) => route)).toEqual(['GET /api/apps', 'POST /api/apps/notes/deployments', 'GET /api/apps/notes/deployments']);
  }
});

test('an unknown end stays unknown if the server does not tell its versions either', async () => {
  const server = serverWith(({ path }) => (path === '/api/apps/notes/deployments' ? new Response('Service unavailable', { status: 503 }) : undefined));
  const { message, report } = await errorOf(deployWith(server));
  expect(message).toContain('The live version is now not known (GET /api/apps/notes/deployments answered 503');
  expect(report.unknown.map(({ id }) => id)).toEqual(['notes']);
  expect(server.uploads()).toHaveLength(1);
});

test('a deploy fails if the new version, its page or its handler is not there, and still tells the accepted version', async () => {
  const launcher = { id: 'apps', version: 1 };
  const notes = { id: 'notes', version: 1 };
  for (const [route, answer, problem, accepted = [launcher, notes]] of [
    ['GET /api/apps/notes/deployments', () => Response.json({ deployments: [{ version: 2, live: true }, { version: 1, live: false }] }), 'the live version is 2'],
    ['GET /api/apps/notes/deployments', () => new Response('Service unavailable', { status: 503 }), '503'],
    ['GET /apps/notes/index.html', () => new Response('no', { status: 404 }), '404'],
    ['GET /apps/notes/index.html', () => Response.json({}), 'index.html is no page'],
    ['GET /apps/notes/api/health', () => new Response('the app could not answer this request', { status: 500 }), '500'],
    ['GET /apps/notes/api/health', () => Response.json({ status: 'broken' }), '/api/health'],
    ['GET /apps/notes/api/health', () => { throw new Error('the connection broke'); }, 'the connection broke'],
    ['GET /apps/apps/api/apps', () => Response.json({ error: 'not found' }), 'no list of apps', [launcher]],
  ]) {
    const server = serverWith(request => (request.route === route ? answer() : undefined));
    const lines = [];
    const { message, report } = await errorOf(deployWith(server, ['desktop', 'notes', 'projects'], { log: line => lines.push(line) }));
    const { id } = accepted.at(-1);
    expect(message).toContain(`${id}: Version 1 was accepted, but not verified: `);
    expect(message).toContain(problem);
    expect(report).toEqual({
      accepted, verified: accepted.slice(0, -1), unknown: [], refused: [], unattempted: ['apps', 'notes', 'projects'].slice(accepted.length),
    });
    expect(lines).toContain(`Accepted: ${id} version 1`);
    expect(lines).not.toContain(`Live: ${id} version 1`);
    expect(server.uploads()).toHaveLength(accepted.length);
  }
});

// ---- The real apps ----

/** The Luau sources of a real app, without its public/. */
const scriptsOf = ({ files }) => [...files].filter(([path]) => /\.luau?$/.test(path) && !path.startsWith('public/')).map(([, content]) => content.toString('utf8'));

test('APPS has every folder of apps/', () => {
  const folders = readdirSync(join(ROOT, 'apps')).filter(folder => existsSync(join(ROOT, 'apps', folder, 'package.json')));
  expect(folders.sort()).toEqual([...APPS.keys()].sort());
});

test.each([...APPS])('%s names and imports only what the host has', (folder, id) => {
  const { manifest } = readApp(folder);
  expect(manifest.app).toBe(id);
  expect(manifest.resource_allowlist?.includes(REGISTRY) ?? false).toBe(folder === 'desktop' || PUBLISHERS.includes(folder));
  for (const text of [manifest.name, manifest.description]) expect(text).toMatch(/\S/);
  // It asks for nothing that it doesn't use.
  const used = scriptsOf(readApp(folder)).flatMap(importsOf);
  for (const api of manifest.apis ?? []) expect(used).toContain(api);
});

test.each(PUBLISHERS)('%s puts its own entry on the launcher when it starts, and has a health route', folder => {
  const scripts = scriptsOf(readApp(folder));
  const entries = scripts.flatMap(source => [...source.matchAll(/:put\(\s*["']([\w-]+)["']\s*,\s*\{([^}]*)\}/g)].map(match => ({ source, match })));
  const [{ source, match }, ...more] = entries.filter(({ match: [, key] }) => key === folder);
  expect(more).toEqual([]);
  const fields = Object.fromEntries([...match[2].matchAll(/(\w+)\s*=\s*(["'])(.*?)\2/g)].map(([, name, , value]) => [name, value]));
  expect(fields.url).toBe(`/apps/${folder}/`);
  for (const name of ['title', 'icon', 'color']) expect(fields[name]).toMatch(/\S/);
  // Not a proof, but an entry behind the handler or in it is found. A deploy checks it on the server, before any request.
  const handler = source.indexOf('on_request(');
  if (handler >= 0) expect(match.index).toBeLessThan(handler);
  expect(scripts.some(script => script.includes('/api/health'))).toBe(true);
});

/** The apps whose API a page's source calls, as `../chats/api/` or `/apps/chats/api/`, without its own. */
const callsToOthers = (source, id) =>
  [...source.matchAll(/(?:\.\.|\/apps)\/([^/\s'"`]+)\/api(?![\w.-])/g)].map(([, app]) => app).filter(app => app !== id && app !== '..');

test('a call to the API of another app is found', () => {
  for (const source of ["new URL('../chats/api/' + path, document.baseURI)", 'fetch("../chats/api/agents")', 'fetch("/apps/chats/api")', 'fetch(`../${app}/api/items`)', "'../../chats/api/x'"]) {
    expect(callsToOthers(source, 'notes')).toHaveLength(1);
  }
  for (const source of ["'api/notes'", "'../api/log'", "'../../api/log'", "'/apps/notes/api/notes'", "import { get } from '../lib/api.ts'", "'/apps/chats/'"]) {
    expect(callsToOthers(source, 'notes')).toEqual([]);
  }
});

/** The page's own sources of a real app, by their path. */
function pageOf(folder) {
  const home = join(ROOT, 'apps', folder);
  const inside = ['src', 'variants'].filter(name => existsSync(join(home, name)))
    .flatMap(name => readdirSync(join(home, name), { recursive: true }).map(path => join(name, path)));
  const paths = ['index.html', ...inside].filter(path => /\.(html|svelte|vue|[cm]?[jt]sx?)$/.test(path));
  expect(paths.length).toBeGreaterThan(1);
  return new Map(paths.map(path => [path, readFileSync(join(home, path), 'utf8')]));
}

// Only literal calls in an app's own source: one put together from parts, or made in packages/, isn't seen.
test('only the page of Assistants calls the API of another app, and only that of Chats', () => {
  expect([...NEEDS]).toEqual([['assistants', ['chats']]]);
  for (const [folder, id] of APPS) {
    const called = new Set([...pageOf(folder).values()].flatMap(source => callsToOthers(source, id)));
    expect([folder, [...called]]).toEqual([folder, NEEDS.get(folder) ?? []]);
  }
});

test('Chats has the routes that Assistants calls, and takes its writes', () => {
  const page = [...pageOf('assistants').values()].join('\n');
  const called = new Set([...page.matchAll(/\bapi(?:<[^(]*>)?\((?:[^'"`,)]*\?\s*)?['"`]([a-z]+)/g)].map(([, name]) => name));
  expect([...called].sort()).toEqual(['agents', 'choices']);
  const chats = scriptsOf(readApp('chats')).join('\n');
  for (const name of called) expect(chats).toContain(`/api/${name}`);
  // Assistants writes with this header, which another site can't send.
  expect(page).toMatch(/'X-Agents-Request', 'registry'/);
  expect(chats).toMatch(/x-agents-request/i);
  expect(chats).toContain('"registry"');
});

// ---- CI and the commands ----

const WORKFLOW = join(ROOT, '.github/workflows/ci.yml');

test('CI checks every app and deploys none', () => {
  const ci = YAML.parse(readFileSync(join(ROOT, '.gitlab-ci.yml'), 'utf8'));
  const [{ APP: onGitLab }] = ci['.spec-apps'].parallel.matrix;
  const onGitHub = YAML.parse(readFileSync(WORKFLOW, 'utf8')).jobs.app.strategy.matrix.app;
  const withSpec = [...APPS.keys()].filter(folder => existsSync(join(ROOT, 'apps', folder, 'requirements/prototype/spec/screens.json')));
  for (const checked of [onGitLab, onGitHub]) expect([...checked].sort()).toEqual(withSpec.sort());
  for (const job of ['build', 'neoc2']) {
    expect([job, ci[job].allow_failure, ci[job].rules, ci[job].when]).toEqual([job, undefined, undefined, undefined]);
  }
  expect(ci.build.script).toEqual(['bun run build']);
  expect(ci.neoc2.script).toEqual(['bun run neoc2:test', 'bun run neoc2:stage -- --target dev --all']);
  expect(ci.include).toEqual([
    { component: expect.stringContaining('/barricade2/barricade@') },
    { component: '$CI_SERVER_FQDN/flying-dice/github-actions/wait@2.0.0', inputs: { minutes: 45, repository: 'flying-dice/neocloud-apps' } },
  ]);
  const jobs = Object.values(ci).filter(job => job?.script);
  expect(jobs.length).toBeGreaterThan(4);
  for (const { script, environment } of jobs) {
    expect(environment).toBeUndefined();
    expect(script.join('\n')).not.toMatch(/deploy|curl|TOKEN|ORIGIN/);
  }
});

/** The first rule that holds, for an `if` made only of `&&`, `==`, `!=`, texts and variables. */
const ruleFor = (rules, variables) => rules.find(rule => (rule.if ?? '').split(' && ').filter(Boolean).every(part => {
  const [, left, operator, right] = /^(\$\w+)(?: (==|!=) (\$\w+|"[^"]*"))?$/.exec(part);
  const valueOf = term => (term.startsWith('$') ? variables[term.slice(1)] : term.slice(1, -1));
  if (!operator) return Boolean(valueOf(left));
  return (valueOf(left) === valueOf(right)) === (operator === '==');
}));

test('the apps are checked on GitHub or on GitLab, and one of them blocks', () => {
  const ci = YAML.parse(readFileSync(join(ROOT, '.gitlab-ci.yml'), 'utf8'));
  const wait = ci['github-actions:wait'];
  expect([wait.timeout, wait.allow_failure, wait.when]).toEqual(['50m', undefined, undefined]);
  for (const job of ['check', 'spec']) {
    expect([ci[job].extends, ci[job].rules, ci[job].allow_failure, ci[job].when]).toEqual(['.spec-apps', undefined, undefined, undefined]);
  }

  // The rule for branches leaves it to these which other pipelines there are.
  expect(ci.workflow.rules).toEqual([
    { if: '$CI_PIPELINE_SOURCE == "merge_request_event"' },
    { if: '$CI_PIPELINE_SOURCE == "web" || $CI_PIPELINE_SOURCE == "api"' },
    { if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH == "main"' },
  ]);

  const project = { GH_ACTIONS_READ_TOKEN: 'read', CI_PROJECT_ID: '89', CI_PROJECT_PATH: 'flying-dice/nc/neocloud-apps' };
  const fork = { CI_PROJECT_ID: '90', CI_PROJECT_PATH: 'someone/neocloud-apps' };
  const mergeRequest = {
    ...project, CI_PIPELINE_SOURCE: 'merge_request_event', CI_MERGE_REQUEST_EVENT_TYPE: 'detached',
    CI_MERGE_REQUEST_PROJECT_ID: '89', CI_MERGE_REQUEST_SOURCE_PROJECT_ID: '89', CI_MERGE_REQUEST_SOURCE_BRANCH_NAME: 'fix/notes',
  };
  const branches = [
    { ...project, CI_PIPELINE_SOURCE: 'push', CI_COMMIT_BRANCH: 'main' },
    ...['web', 'api'].flatMap(source => ['main', 'fix/notes'].map(branch => ({ ...project, CI_PIPELINE_SOURCE: source, CI_COMMIT_BRANCH: branch }))),
  ];

  for (const variables of [mergeRequest, ...branches]) {
    const { if: condition, ...waits } = ruleFor(wait.rules, variables);
    expect(waits).toEqual({});
    expect(ruleFor(ci['.spec-apps'].rules, variables)).toEqual({ if: condition, when: 'manual', allow_failure: true });
  }

  const unsupported = [
    ...[mergeRequest, ...branches].flatMap(variables => [
      { ...variables, GH_ACTIONS_READ_TOKEN: undefined },
      { ...variables, GH_ACTIONS_READ_TOKEN: '' },
      { ...variables, ...fork },
    ]),
    // A tag, for which GitLab sets no branch.
    ...['web', 'api'].map(source => ({ ...project, CI_PIPELINE_SOURCE: source, CI_COMMIT_TAG: 'v1' })),
    ...[
      { CI_MERGE_REQUEST_EVENT_TYPE: 'merged_result' },
      { CI_MERGE_REQUEST_EVENT_TYPE: 'merge_train' },
      { CI_MERGE_REQUEST_SOURCE_BRANCH_NAME: undefined },
      { CI_MERGE_REQUEST_SOURCE_BRANCH_NAME: '' },
      // From a fork, with its pipeline here and in the fork, and within the fork.
      { CI_MERGE_REQUEST_SOURCE_PROJECT_ID: '90' },
      { ...fork, CI_MERGE_REQUEST_SOURCE_PROJECT_ID: '90' },
      { ...fork, CI_MERGE_REQUEST_SOURCE_PROJECT_ID: '90', CI_MERGE_REQUEST_PROJECT_ID: '90' },
      // The rule for branches doesn't take what the one for merge requests refused.
    ].flatMap(change => [{}, { CI_COMMIT_BRANCH: 'fix/notes' }].map(branch => ({ ...mergeRequest, ...change, ...branch }))),
  ];
  for (const variables of unsupported) {
    expect(ruleFor(wait.rules, variables)).toBeUndefined();
    expect(ruleFor(ci['.spec-apps'].rules, variables)).toEqual({ when: 'on_success' });
  }
});

test('GitHub runs the checks of GitLab on every branch, and can only read', () => {
  const text = readFileSync(WORKFLOW, 'utf8');
  const workflow = YAML.parse(text);
  const ci = YAML.parse(readFileSync(join(ROOT, '.gitlab-ci.yml'), 'utf8'));
  const { packageManager } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

  expect(workflow.on).toEqual({ push: { branches: ['**'] } });
  expect(workflow.permissions).toEqual({ contents: 'read' });
  // One group for each commit of main, so that no run there replaces another, and one for each other branch.
  expect(workflow.concurrency).toEqual({
    group: "${{ github.workflow }}-${{ github.ref == 'refs/heads/main' && github.sha || github.ref }}",
    'cancel-in-progress': "${{ github.ref != 'refs/heads/main' }}",
  });
  expect(text).not.toMatch(/secrets[.[]|github\.token|GITHUB_TOKEN|continue-on-error/);

  expect(Object.keys(workflow.jobs)).toEqual(['app', 'host']);
  const { steps, ...job } = workflow.jobs.app;
  expect(job).toEqual({
    if: 'github.event.deleted == false', name: '${{ matrix.app }}', 'runs-on': 'ubuntu-24.04', container: ci.default.image,
    'timeout-minutes': 35, strategy: { 'fail-fast': false, matrix: { app: expect.any(Array) } },
  });

  // Exactly these commands, without an expression in any, and no condition that could skip one.
  const inApp = { 'working-directory': 'apps/${{ matrix.app }}' };
  expect(ci.default.before_script[0]).toBe(`npm install --global ${packageManager}`);
  expect(steps.filter(({ run }) => run)).toEqual([
    ...ci.default.before_script.map(run => ({ run })),
    ...[...ci.check.script, ...ci.spec.script].filter(run => run !== 'cd apps/$APP').map(run => ({ run, ...inApp })),
  ]);
  expect(steps.filter(({ run }) => run).map(({ run }) => run).slice(2)).toEqual([
    'bun run check', 'bunx playwright install --with-deps --only-shell chromium', 'bun run test:spec',
  ]);

  const [checkout, upload, ...more] = steps.filter(({ uses }) => uses);
  expect(more).toEqual([]);
  expect(steps[0]).toBe(checkout);
  expect(steps.at(-1)).toBe(upload);
  expect(checkout).toEqual({ uses: expect.stringMatching(/^actions\/checkout@[0-9a-f]{40}$/), with: { 'persist-credentials': false } });
  expect(upload).toEqual({
    uses: expect.stringMatching(/^actions\/upload-artifact@[0-9a-f]{40}$/),
    if: 'always()',
    with: { name: 'spec-${{ matrix.app }}', path: expect.any(String), 'retention-days': 3, overwrite: true },
  });
  expect(upload.with.path.trim().split('\n')).toEqual(ci.spec.artifacts.paths.map(path => path.replace('$APP', '${{ matrix.app }}')));
});

/** The lines of a file without its comments and empty lines. */
const linesOf = path => readFileSync(join(ROOT, path), 'utf8').split(/\r?\n/).filter(line => line && !line.startsWith('#'));

test('GitHub runs the handlers in the official image, and that blocks', () => {
  const { app, host } = YAML.parse(readFileSync(WORKFLOW, 'utf8')).jobs;
  const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  // Exactly this: no condition but that of the apps, no container, and nothing that lets it fail.
  expect(host).toEqual({
    if: app.if, name: 'handlers', 'runs-on': 'ubuntu-24.04', 'timeout-minutes': 15,
    steps: [app.steps[0], { run: scripts['neoc2:test:image'] }],
  });
  expect(scripts['neoc2:test:image']).toBe('node scripts/neoc2-host-image.mjs');
  expect(scripts['neoc2:test:host']).toBe('bun test ./scripts/neoc2.host.test.mjs');
});

test('the image of the host test is the official one, pinned, with Bun and the test only', () => {
  const { packageManager } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const [from, bun, ...rest] = linesOf('scripts/neoc2.host.Dockerfile');
  expect(from).toMatch(/^FROM flyingdice\/neocloud:neoc2-[0-9a-f]{40}@sha256:[0-9a-f]{64}$/);
  expect(bun).toMatch(/^COPY --from=oven\/bun:[\d.]+@sha256:[0-9a-f]{64} \/usr\/local\/bin\/bun \/usr\/local\/bin\/bun$/);
  expect(bun).toContain(`oven/${packageManager.replace('@', ':')}@`);
  expect(rest).toEqual([
    'WORKDIR /work',
    'COPY --chown=65532:65532 apps apps',
    'COPY --chown=65532:65532 scripts scripts',
    'ENV HOME=/tmp NEOC2_HOST_BIN=/usr/local/bin/neocloud',
    'USER 65532:65532',
    'ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/bun", "test", "./scripts/neoc2.host.test.mjs"]',
    'CMD []',
  ]);
  // Everything is left out first, so a new file, such as an .env, doesn't get in by itself.
  expect(linesOf('scripts/neoc2.host.Dockerfile.dockerignore')).toEqual([
    '*', '!apps/*/app/neocloud.json', '!apps/*/app/**/*.luau', '!apps/skills/src/model.ts',
    '!scripts/neoc2-stage.mjs', '!scripts/neoc2.host.test.mjs',
  ]);
});

test('the image test has no network, mount or setting of this computer', () => {
  const source = readFileSync(join(ROOT, 'scripts/neoc2-host-image.mjs'), 'utf8');
  const calls = [...source.matchAll(/^.*\bdocker\(\[(.*)\], '(?:pipe|inherit)'\)/gm)].map(([, list]) => list);
  expect(calls).toEqual([
    "'build', '--quiet', '--file', 'scripts/neoc2.host.Dockerfile', '.'",
    "'run', '--rm', '--pull=never', '--network=none', '--read-only', '--tmpfs=/tmp', image",
  ]);
  // Without BuildKit, Docker doesn't read the list of files above.
  expect(source).toContain("DOCKER_BUILDKIT: '1'");
  expect(source).toContain('if (done.status !== 0) process.exit(done.status || 1);');
});

test('the default branch builds the docs by itself, and only a person publishes them', () => {
  const ci = YAML.parse(readFileSync(join(ROOT, '.gitlab-ci.yml'), 'utf8'));
  const onDefault = '$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH';

  expect(ci.docs.rules).toEqual([{ if: onDefault }]);
  expect(ci.docs.when).toBeUndefined();
  expect(ci.docs.stage).not.toBe('deploy');
  expect(ci.docs.script).toContain('bun run --filter @neocloud/docs build-storybook');
  expect(ci.docs.artifacts.paths).toEqual(['public']);

  // One rule, so no other pipeline has the job. Without allow_failure, a pipeline would wait for the person.
  expect(ci.pages.rules).toEqual([{ if: onDefault, when: 'manual', allow_failure: true }]);
  expect(ci.pages.needs).toEqual([{ job: 'docs', artifacts: true }]);
  expect(ci.pages.artifacts.paths).toEqual(['public']);
  expect(ci.pages.script.join('\n')).not.toContain('build');

  // GitLab publishes from a job with this name, or from one that has `pages`.
  expect(Object.keys(ci).filter(name => name === 'pages' || ci[name]?.pages || ci[name]?.stage === 'deploy')).toEqual(['pages']);
});

test('no package has another command to deploy', () => {
  for (const path of ['package.json', ...[...APPS.keys()].map(folder => `apps/${folder}/package.json`)]) {
    const { scripts } = JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
    expect([path, Object.keys(scripts).filter(name => name.includes('deploy'))]).toEqual([path, path === 'package.json' ? ['neoc2:deploy'] : []]);
  }
});
