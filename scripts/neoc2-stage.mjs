// Stages an app for NeoC2's NeoCloud host: its app/ folder with the built page over public/, as the .tar.gz the host takes.
// Whatever the host would refuse, or would leave out without a word, is an error here, before anything is uploaded.
// Nothing here needs a server or a token.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const TARGETS = ['dev', 'main'];

/** The shell demos. They are opened by their URL only, so they are not on the launcher. */
export const DEMOS = ['notes-vanilla', 'notes-svelte', 'notes-react', 'notes-vue'];

/**
 * Every app folder with its app id, in the order of a deploy. The launcher comes first, because it shares the registry with
 * the others, and an app comes after those that it needs (NEEDS).
 */
export const APPS = new Map([
  ['desktop', 'apps'],
  ...[
    'chats', 'assistants', 'containers', 'dns', 'keychain', 'notebooks', 'notes', 'pages', 'processes', 'projects', 'pwadebug',
    'services', 'skills', 'terminal', 'todos', ...DEMOS,
  ].map(folder => [folder, folder]),
]);

/** The apps whose page calls the API of another app. Any other such call is an error in the tests. */
export const NEEDS = new Map([['assistants', ['chats']]]);

/** Whether an app has to be on the launcher: all but the launcher itself and the demos. */
export const isPublisher = folder => folder !== 'desktop' && !DEMOS.includes(folder);

// What the host has (crates/neocloud/src/manifest.rs and app.rs in NeoC2).
const MODULES = ['env', 'http', 'json', 'kv', 'log', 'sql', 'unicode', 'url', 'uuid'].map(name => `@neocloud/${name}`);
const REGISTRY = 'kv://apps/registry';
const FIELDS = ['$schema', 'app', 'name', 'version', 'description', 'entry', 'apis', 'vars', 'resources', 'resource_allowlist'];
const MOST_FILES = 2000;
const MOST_BYTES = 8 << 20;
const LARGEST_MANIFEST = 64 << 10;
const LONGEST_VERSION = 64;

const APP_NAME = /^[a-z0-9]([a-z0-9-]{0,46}[a-z0-9])?$/;
const LUAU = /\.luau?$/;
const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const isTexts = value => Array.isArray(value) && value.every(item => typeof item === 'string');

/** The app folders to work on, launcher first. Nothing is selected by default. */
export function selectApps(folders, all, root = ROOT) {
  if (all && folders.length) throw new Error('Name app folders or use --all, not both.');
  if (all) return [...APPS.keys()];
  if (!folders.length) throw new Error('Name the app folders, or use --all.');
  for (const folder of folders) {
    if (APPS.has(folder)) continue;
    const isApp = /^[a-z0-9-]+$/.test(folder) && existsSync(join(root, 'apps', folder, 'app', 'neocloud.json'));
    throw new Error(`${folder}: ${isApp ? 'this app is not in APPS of scripts/neoc2-stage.mjs' : 'there is no such app folder'}. The apps are ${[...APPS.keys()].join(', ')}.`);
  }
  return [...APPS.keys()].filter(folder => folders.includes(folder));
}

/** The version that the manifests carry: the target and the commit. The host counts its own versions. */
export function versionOf(target, root = ROOT) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const sha = git('rev-parse', 'HEAD').slice(0, 12);
  return `0.0.0-${target}.g${sha}${git('status', '--porcelain') ? '.dirty' : ''}`;
}

/** The environment without the deploy tokens, which no build needs. */
export const withoutTokens = env => Object.fromEntries(Object.entries(env).filter(([name]) => !/^NEOC2_\w*TOKEN$/i.test(name)));

function runBuild(folder) {
  const built = spawnSync(process.execPath, ['run', 'build'], { cwd: folder, env: withoutTokens(process.env), stdio: 'inherit' });
  if (built.status !== 0) throw new Error(`the build failed${built.error ? ` (${built.error.message})` : ''}`);
}

/** Every file below `folder`, by its path from there with `/` on every system. */
function readFiles(folder, prefix = '', files = new Map()) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    // The host leaves hidden files out, so they are not sent either.
    if (entry.name.startsWith('.') && entry.name !== '.luaurc') continue;
    const path = prefix + entry.name;
    if (entry.isDirectory()) readFiles(join(folder, entry.name), `${path}/`, files);
    else if (entry.isFile()) files.set(path, readFileSync(join(folder, entry.name)));
    else throw new Error(`${path} is a link or no ordinary file`);
  }
  return files;
}

function checkResources(resources, id) {
  const wrong = new Error(`neocloud.json: only the app apps can have resources, and only { "kv": { "registry": { "share": "*" or a list of app names } } }`);
  const kv = isObject(resources) && Object.keys(resources).join() === 'kv' && resources.kv;
  const registry = isObject(kv) && Object.keys(kv).join() === 'registry' && kv.registry;
  if (id !== 'apps' || !isObject(registry) || Object.keys(registry).join() !== 'share') throw wrong;
  const { share } = registry;
  if (share !== '*' && !(isTexts(share) && share.every(name => APP_NAME.test(name)))) throw wrong;
}

function checkManifest(manifest, id, files) {
  const refuse = problem => { throw new Error(`neocloud.json: ${problem}`); };
  if (!isObject(manifest)) refuse('it is no JSON object');
  for (const field of Object.keys(manifest)) if (!FIELDS.includes(field)) refuse(`the NeoC2 host does not support "${field}"`);
  if (manifest.app !== id) refuse(`"app" must be "${id}"`);
  const { apis = [], resource_allowlist: allowlist = [], vars = {}, entry = 'main.luau' } = manifest;
  if (!isTexts(apis)) refuse('"apis" must be a list of texts');
  for (const api of apis) if (!MODULES.includes(api)) refuse(`the NeoC2 host does not offer the api "${api}", only ${MODULES.join(', ')}`);
  if (!isTexts(allowlist)) refuse('"resource_allowlist" must be a list of texts');
  for (const uri of allowlist) if (uri !== REGISTRY) refuse(`the NeoC2 host does not offer the resource "${uri}", only ${REGISTRY}`);
  if (manifest.resources !== undefined) checkResources(manifest.resources, id);
  else if (id === 'apps' && allowlist.length) refuse(`apps must have ${REGISTRY} in "resources" to use it`);
  if (!isObject(vars)) refuse('"vars" must be an object');
  for (const [name, value] of Object.entries(vars)) {
    if (!/^[A-Za-z_]\w{0,63}$/.test(name) || typeof value !== 'string') refuse(`"vars.${name}" must have a plain name and a text`);
  }
  if (typeof entry !== 'string' || !LUAU.test(entry) || entry.startsWith('public/') || !files.has(entry)) {
    refuse(`"entry" must be a Luau file of the app outside public/, not ${JSON.stringify(entry)}`);
  }
}

// Comments, long texts, interpolated texts, texts, names, and any other character. Enough to tell an import from a comment.
const TOKENS = /--\[(=*)\[[\s\S]*?\]\1\]|--[^\n]*|\[(=*)\[[\s\S]*?\]\2\]|`(?:\\[\s\S]|[^`\\])*`|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|[A-Za-z_]\w*|\S/g;

/** What a script requires. A require that isn't a call with one plain text can't be checked, so it's an error. */
export function importsOf(source) {
  const tokens = (source.match(TOKENS) ?? []).filter(token => !token.startsWith('--'));
  const imports = [];
  tokens.forEach((token, at) => {
    const isHidden = token.startsWith('`') && /\brequire\b/.test(token);
    if (token !== 'require' && !isHidden) return;
    const isCall = tokens[at + 1] === '(';
    const name = tokens[at + (isCall ? 2 : 1)] ?? '';
    if (isHidden || !/^["'][^\\]*$/.test(name) || (isCall && tokens[at + 3] !== ')')) {
      throw new Error('each require must be a call with one plain text, such as require("@neocloud/http")');
    }
    imports.push(name.slice(1, -1));
  });
  return imports;
}

/** Whether a relative import leads to exactly one Luau file of the app. */
function isOwnFile(name, from, files) {
  // `./` is beside the module, and an init.luau is the module of its folder. `@self/` is inside that folder.
  const isInit = /(^|\/)init\.luau?$/.test(from);
  const folder = posix.dirname(from);
  let path;
  if (name.startsWith('@self/')) {
    if (!isInit) return false;
    path = posix.join(folder, name.slice('@self/'.length));
  } else {
    path = posix.join(folder, isInit ? '..' : '.', name);
  }
  return ['.luau', '.lua', '/init.luau', '/init.lua'].filter(suffix => files.has(path + suffix)).length === 1;
}

/** Refuses an import that the host would refuse, and returns the names of all. */
function checkImports({ apis = [], resource_allowlist: allowlist = [] }, files) {
  const all = new Set();
  for (const [path, content] of files) {
    if (!LUAU.test(path) || path.startsWith('public/')) continue;
    const refuse = problem => { throw new Error(`${path}: ${problem}`); };
    let imports;
    try { imports = importsOf(content.toString('utf8')); } catch (error) { refuse(error.message); }
    for (const name of imports) {
      all.add(name);
      if (MODULES.includes(name)) {
        if (!apis.includes(name)) refuse(`${name} is not in the "apis" of neocloud.json`);
      } else if (name === REGISTRY) {
        if (!allowlist.includes(name)) refuse(`${name} is not in the "resource_allowlist" of neocloud.json`);
      } else if (!/^(\.\.?|@self)\//.test(name)) {
        refuse(`the NeoC2 host does not offer "${name}": it has ${MODULES.join(', ')}, ${REGISTRY}, and the app's own files as "./name"`);
      } else if (!isOwnFile(name, path, files)) {
        refuse(`"${name}" leads to no file of the app, or to several`);
      }
    }
  }
  return all;
}

/** An app's own files from app/, checked against what the host offers. Needs no build. */
export function readApp(folder, root = ROOT) {
  const files = readFiles(join(root, 'apps', folder, 'app'));
  const loom = files.get('loom.config.luau')?.toString('utf8');
  if (loom !== undefined) {
    const allowed = /\ballow\s*=\s*\{([^}]*)\}/.exec(loom)?.[1].match(/[\w-]+/g)?.join(', ');
    throw new Error(`loom.config.luau: the NeoC2 host has no Loom packages${allowed ? `, and loads no native modules (${allowed})` : ''}`);
  }
  if (!files.has('neocloud.json')) throw new Error('there is no app/neocloud.json');
  let manifest;
  try { manifest = JSON.parse(files.get('neocloud.json').toString('utf8')); } catch (error) { throw new Error(`neocloud.json: ${error.message}`); }
  checkManifest(manifest, APPS.get(folder), files);
  // The import is only allowed if the manifest names the registry, so this checks both.
  if (!checkImports(manifest, files).has(REGISTRY) && isPublisher(folder)) {
    throw new Error(`the app must put itself on the launcher when it starts, with ${REGISTRY} in "resource_allowlist" and require("${REGISTRY}"):put("${folder}", ...)`);
  }
  return { manifest, files };
}

/** One entry of a tar (ustar) without its content. No time and no owner, so the same files make the same archive. */
function tarHeader(path, size) {
  let name = path;
  let prefix = '';
  // A path over 100 bytes is split at a `/`.
  for (let at = path.indexOf('/'); Buffer.byteLength(name) > 100 && at > 0; at = path.indexOf('/', at + 1)) {
    prefix = path.slice(0, at);
    name = path.slice(at + 1);
  }
  if (Buffer.byteLength(name) > 100 || Buffer.byteLength(prefix) > 155) throw new Error(`${path}: the path is too long for the archive`);
  const header = Buffer.alloc(512);
  const octal = (value, length) => value.toString(8).padStart(length, '0');
  header.write(name, 0);
  header.write(octal(0o644, 7), 100);
  header.write(octal(0, 7), 108);
  header.write(octal(0, 7), 116);
  header.write(octal(size, 11), 124);
  header.write(octal(0, 11), 136);
  header.write(' '.repeat(8), 148);
  header.write('0', 156);
  header.write('ustar\0' + '00', 257);
  header.write(prefix, 345);
  header.write(`${octal(header.reduce((sum, byte) => sum + byte, 0), 6)}\0 `, 148);
  return header;
}

function pack(files) {
  const parts = [];
  for (const [path, content] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    parts.push(tarHeader(path, content.length), content, Buffer.alloc(-content.length & 511));
  }
  return gzipSync(Buffer.concat([...parts, Buffer.alloc(1024)]), { level: 9 });
}

/**
 * Builds one app and returns its id, its files, its archive, and whether it has to be on the launcher (`publishes`).
 * `build` gets the app's folder.
 */
export function stageApp(folder, { target, version, root = ROOT, build = runBuild }) {
  if (!TARGETS.includes(target)) throw new Error('the target must be dev or main');
  if (typeof version !== 'string' || !version || Buffer.byteLength(version) > LONGEST_VERSION) throw new Error(`the version must have 1 to ${LONGEST_VERSION} bytes`);
  const { manifest, files } = readApp(folder, root); // before the build, which takes longer
  const home = join(root, 'apps', folder);
  const page = join(home, 'build', 'public');
  // A build that writes nothing must not ship the page of an earlier one.
  rmSync(page, { recursive: true, force: true });
  build(home);
  if (!existsSync(page)) throw new Error('the build wrote no build/public');
  const built = readFiles(page, 'public/');
  if (!built.get('public/index.html')?.length) throw new Error('the build wrote no public/index.html, or an empty one');
  for (const [path, content] of built) files.set(path, content);

  const native = [...files.keys()].find(path => /\.(so|dll|dylib|node)$/i.test(path));
  if (native) throw new Error(`the NeoC2 host loads no native modules, such as ${native}`);
  const stamped = Buffer.from(JSON.stringify({ ...manifest, version, vars: { ...manifest.vars, NAMESPACE: target } }, null, 2) + '\n');
  if (stamped.length > LARGEST_MANIFEST) throw new Error('neocloud.json has more than 64 KiB');
  files.set('neocloud.json', stamped);
  const size = [...files.values()].reduce((sum, content) => sum + content.length, 0);
  const archive = pack(files);
  if (files.size > MOST_FILES || size > MOST_BYTES || archive.length > MOST_BYTES) {
    throw new Error(`an app may have ${MOST_FILES} files and 8 MiB, and this one has ${files.size} files and ${(size / (1 << 20)).toFixed(1)} MiB`);
  }
  return { folder, id: APPS.get(folder), files, archive, publishes: isPublisher(folder) };
}

/** Where the archive of an app goes. */
export const archivePath = (id, target, root = ROOT) => join(root, 'build', 'neoc2', target, `${id}.tar.gz`);

/** Stages all the given apps, and writes their archives only once every one of them is good. */
export function stage(folders, { target, version, root = ROOT, build }) {
  // After a failure, no older archive must pass for this one.
  for (const folder of folders) rmSync(archivePath(APPS.get(folder), target, root), { force: true });
  const staged = folders.map(folder => {
    try {
      return stageApp(folder, { target, version, root, build });
    } catch (error) {
      throw new Error(`${folder}: ${error.message}`, { cause: error });
    }
  });
  return staged.map(app => {
    const path = archivePath(app.id, target, root);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, app.archive);
    return { ...app, path };
  });
}
