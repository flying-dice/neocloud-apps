// The tests of neoc2:stage and neoc2:deploy. They are offline: the apps are made in a temporary folder, their builds only
// write files, and the server is a function in place of fetch. Only the last tests read the real apps, and build none.

import { afterEach, beforeEach, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { deployTarget } from './neoc2-deploy.mjs';
import { APPS, ROOT, archivePath, importsOf, readApp, selectApps, stageApp, withoutTokens } from './neoc2-stage.mjs';
import { parseArguments, run } from './neoc2.mjs';

const VERSION = '0.0.0-dev.gabc';
const REGISTRY = 'kv://apps/registry';
const PAGE = '<!doctype html><title>App</title>';
const LONG = `assets/${'a'.repeat(60)}/${'b'.repeat(60)}.js`;
const BINARY = Buffer.from([0, 255, 10, 13, 128]);
// The apps that register themselves with the launcher. The demos don't.
const PUBLISHERS = ['notebooks', 'notes', 'projects', 'pwadebug'];

let root;

function write(path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

function writeApp(folder, change = {}, main = 'local http = require("@neocloud/http")\nhttp.on_request(function() end)\n') {
  const id = APPS.get(folder) ?? folder;
  const resources = id === 'apps' ? { resources: { kv: { registry: { share: '*' } } }, resource_allowlist: [REGISTRY] } : {};
  write(`apps/${folder}/app/neocloud.json`, JSON.stringify({ app: id, version: '0', apis: ['@neocloud/http'], ...resources, ...change }));
  write(`apps/${folder}/app/main.luau`, main);
}

const writePublishers = () => PUBLISHERS.forEach(folder => writeApp(folder, { resource_allowlist: [REGISTRY] }));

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

test('only the nine supported apps can be selected, launcher first', () => {
  const all = selectApps([], true, root);
  expect(all[0]).toBe('desktop');
  expect([...all].sort()).toEqual([
    'desktop', 'notebooks', 'notes', 'notes-react', 'notes-svelte', 'notes-vanilla', 'notes-vue', 'projects', 'pwadebug',
  ]);
  expect(selectApps(['notes', 'desktop', 'notes'], false, root)).toEqual(['desktop', 'notes']);
  for (const folder of ['chats', 'assistants']) {
    writeApp(folder);
    expect(() => selectApps(['notes', folder], false, root)).toThrow(`${folder}: the NeoC2 host does not support this app`);
  }
  expect(() => selectApps(['../notes'], false, root)).toThrow('no such app folder');
  expect(() => selectApps([], false, root)).toThrow('--all');
  expect(() => selectApps(['notes'], true, root)).toThrow('not both');
});

// ---- Staging ----

test('an archive has the files of app/ and of the build, at its root and byte for byte', () => {
  writeApp('notes', { apis: ['@neocloud/http', '@neocloud/env'], vars: { KIND: 'plain' } }, 'require("@neocloud/env")\nrequire("./lib/text")\n');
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

test('--all writes the nine archives of its target, with the launcher as apps', async () => {
  const staged = await run(['stage', '--target', 'main', '--all'], { root, build, version: VERSION, env: {}, log() {} });
  expect(staged).toHaveLength(9);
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

test('native modules are refused by name', () => {
  write('apps/notes/app/loom.config.luau', 'return { neoc = { allow = { "bollard", "keyring" } } }');
  expect(() => readApp('notes', root)).toThrow('bollard, keyring');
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
    writeApp('notes', {}, main);
    expect(() => readApp('notes', root)).toThrow(problem);
  }
  writeApp('notes', { resource_allowlist: [REGISTRY] }, `require("${REGISTRY}"):put("notes", {})\nrequire("./lib")\n`);
  write('apps/notes/app/lib/init.luau', 'return require("@self/text")');
  write('apps/notes/app/lib/text.luau', 'return require("../main")');
  expect([...readApp('notes', root).files.keys()].sort()).toEqual(['lib/init.luau', 'lib/text.luau', 'main.luau', 'neocloud.json']);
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

async function failureOf(promise) {
  try { await promise; } catch (error) { return error.message; }
  throw new Error('It did not fail.');
}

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
});

const LIST = 'GET /apps/apps/api/apps';
const listReads = server => server.requests.filter(({ route }) => route === LIST).length;

test('--all checks the entry of each publisher, right after its upload, and of no demo', async () => {
  writePublishers();
  const server = serverWith();
  await deployWith(server, ['--all']);
  const readsAfter = new Map();
  let current;
  for (const { method, path, route } of server.requests) {
    if (method === 'POST') current = path.split('/')[3];
    else if (route === LIST) readsAfter.set(current, (readsAfter.get(current) ?? 0) + 1);
  }
  // The launcher's own read shows that it answers.
  expect(Object.fromEntries(readsAfter)).toEqual({ apps: 1, notebooks: 1, notes: 1, projects: 1, pwadebug: 1 });
});

test('a single publisher is registered if the launcher is there', async () => {
  writePublishers();
  for (const folder of PUBLISHERS) {
    const server = serverWith();
    await deployWith(server, ['desktop']);
    const lines = [];
    await deployWith(server, [folder], { log: line => lines.push(line) });
    expect(lines).toContain(`Live: ${folder} version 1`);
    expect(listReads(server)).toBe(2);
  }
});

test('a single publisher on an empty server fails, and says what to do', async () => {
  writePublishers();
  for (const folder of PUBLISHERS) {
    const server = serverWith();
    const lines = [];
    const problem = await failureOf(deployWith(server, [folder], { log: line => lines.push(line) }));
    expect(problem).toContain(`${folder}: Version 1 is live, but it is not registered with the launcher`);
    expect(problem).toContain('there is no app `apps`');
    expect(problem).toContain('deploy desktop and then this app again');
    expect(lines.join('\n')).not.toContain('Live:');
    expect(server.uploads()).toHaveLength(1);
  }
});

test('a publisher fails if its entry is missing or leads elsewhere', async () => {
  writePublishers();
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
    expect(message).toContain('Deployed: none. Not tried: projects.');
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
  await deployWith(server, ['notes'], { target: 'main' });
  const [upload] = server.uploads();
  expect([upload.origin, upload.headers.Authorization]).toEqual([ENV.NEOC2_MAIN_ORIGIN, 'Bearer main-secret']);
  expect(JSON.parse(unpack(upload.body).get('neocloud.json')).vars.NAMESPACE).toBe('main');
});

test('nothing is sent if the settings are wrong, and nothing is uploaded if an app is', async () => {
  const server = serverWith();
  await failureOf(deployWith(server, ['notes'], { env: { ...ENV, NEOC2_DEV_ORIGIN: ENV.NEOC2_MAIN_ORIGIN } }));
  await failureOf(deployWith(server, ['notes', 'chats']));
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
  expect(problem).toContain('Deployed: apps. Not tried: projects.');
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
    () => new Response('', { status: 200 }),
    () => Response.json({ name: 'projects', path: '/apps/projects/', version: 1 }, { status: 201 }),
    () => Response.json({ name: 'notes', path: '/apps/notes/', revision: '0123456789abcdef' }, { status: 201 }),
    () => { throw new Error('the connection with dev-secret broke'); },
  ]) {
    const server = serverWith(({ method }, versions) => {
      versions.set('notes', 4);
      return method === 'POST' ? answer() : undefined;
    });
    const problem = await failureOf(deployWith(server));
    expect(problem).toContain('It is not known whether this was deployed');
    expect(problem).toContain('The live version is now 4');
    expect(problem).not.toContain('secret');
    expect(server.uploads()).toHaveLength(1);
  }
});

test('a deploy fails if the new version, its page or its handler is not there', async () => {
  for (const [route, answer, problem] of [
    ['GET /api/apps/notes/deployments', () => Response.json({ deployments: [{ version: 2, live: true }, { version: 1, live: false }] }), 'the live one is 2'],
    ['GET /apps/notes/index.html', () => new Response('no', { status: 404 }), '404'],
    ['GET /apps/notes/index.html', () => Response.json({}), 'index.html is no page'],
    ['GET /apps/notes/api/health', () => new Response('the app could not answer this request', { status: 500 }), '500'],
    ['GET /apps/notes/api/health', () => Response.json({ status: 'broken' }), '/api/health'],
    ['GET /apps/apps/api/apps', () => Response.json({ error: 'not found' }), 'no list of apps'],
  ]) {
    const server = serverWith(request => (request.route === route ? answer() : undefined));
    expect(await failureOf(deployWith(server, [route.includes('/apps/apps/') ? 'desktop' : 'notes']))).toContain(problem);
  }
});

// ---- The real apps ----

test('the nine apps name and import only what the host has, and four of them publish an entry', () => {
  const publishers = [];
  for (const [folder, id] of APPS) {
    const { manifest } = readApp(folder);
    expect([folder, manifest.app]).toEqual([folder, id]);
    if (id !== 'apps' && manifest.resource_allowlist?.includes(REGISTRY)) publishers.push(folder);
  }
  // A deploy checks the entries of exactly these.
  expect(publishers.sort()).toEqual(PUBLISHERS);
});

/** The calls in a page's source to the API of another app, as `../chats/api/` or `/apps/chats/api/`. */
const callsToOthers = (source, id) =>
  [...source.matchAll(/(?:\.\.|\/apps)\/([^/\s'"`]+)\/api(?![\w.-])/g)].filter(([, app]) => app !== id && app !== '..').map(([call]) => call);

test('a call to the API of another app is found', () => {
  for (const source of ["new URL('../chats/api/' + path, document.baseURI)", 'fetch("../chats/api/agents")', 'fetch("/apps/chats/api")', 'fetch(`../${app}/api/items`)', "'../../chats/api/x'"]) {
    expect(callsToOthers(source, 'notes')).toHaveLength(1);
  }
  for (const source of ["'api/notes'", "'../api/log'", "'../../api/log'", "'/apps/notes/api/notes'", "import { get } from '../lib/api.ts'", "'/apps/chats/'"]) {
    expect(callsToOthers(source, 'notes')).toEqual([]);
  }
});

// Only literal calls in an app's own source: one put together from parts, or made in packages/, isn't seen.
test('no page of the nine apps calls the API of another app, which may not be on this host', () => {
  for (const [folder, id] of APPS) {
    const home = join(ROOT, 'apps', folder);
    const inside = ['src', 'variants'].filter(name => existsSync(join(home, name)))
      .flatMap(name => readdirSync(join(home, name), { recursive: true }).map(path => join(name, path)));
    const sources = ['index.html', ...inside].filter(path => /\.(html|svelte|vue|[cm]?[jt]sx?)$/.test(path));
    expect(sources.length).toBeGreaterThan(1);
    for (const path of sources) {
      expect([folder, path, callsToOthers(readFileSync(join(home, path), 'utf8'), id)]).toEqual([folder, path, []]);
    }
  }
});
