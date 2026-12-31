// Runs the handlers of the real apps in a neocloud on this computer: bun run neoc2:test:host, with NEOC2_HOST_BIN as the
// path of the program, such as ../cloud-host/target/debug/neocloud after `cargo build -p neocloud` there.
//
// Each app runs on its own with `neocloud dev`, without a database, a token or another app. So an app has to start without
// them, and an operation that this host can't do has to answer 501 before it touches any data: with SQL first, it would be a 500.

import { afterEach, expect, test } from 'bun:test';
import { join } from 'node:path';
import { APPS, ROOT } from './neoc2-stage.mjs';

const PROGRAM = process.env.NEOC2_HOST_BIN;
// Without it nothing would be tested, and that must not look like a success.
if (!PROGRAM) throw new Error('Set NEOC2_HOST_BIN to the neocloud program of a NeoC2 checkout.');

const LONGEST_START = 60_000;

/** The headers that each page sends with a change. */
const WORKSPACE = { 'x-workspace-request': '1' };
const SECRET = 'a-password-that-nobody-repeats';

/** What each app can't do on this host: the method, the path and what the page sends. `code` is what its page tells apart. */
const UNSUPPORTED = {
  assistants: { routes: [['GET', 'items']] },
  chats: { routes: [['GET', 'choices'], ['POST', 'chats', { 'x-agents-request': 'chat' }, { agent: 1, text: 'Hello' }]] },
  containers: {
    code: 'not-supported',
    routes: [
      ['GET', 'workspace/containers'],
      ['POST', 'workspace/containers', WORKSPACE, { image: 'nginx' }],
      ['POST', 'workspace/containers/0a1b/stop', WORKSPACE],
      ['DELETE', 'workspace/containers/0a1b?volumes=1', WORKSPACE],
      ['POST', 'workspace/images/prune', WORKSPACE],
      ['POST', 'workspace/volumes/prune', WORKSPACE],
      ['PUT', 'workspace/docker', WORKSPACE, { address: 'tcp://192.0.2.1:2375' }],
      ['POST', 'recipes/1/build', WORKSPACE],
    ],
  },
  dns: {
    routes: [
      ['PUT', 'server', {}, { enabled: true }],
      ['POST', 'server/retry'],
      ['GET', 'log'],
      ['PUT', 'docker', {}, { address: 'tcp://192.0.2.1:2375' }],
    ],
  },
  keychain: {
    routes: [
      ['GET', 'items'],
      ['POST', 'items', {}, { service: 'mail', account: 'sam', password: SECRET }],
      ['POST', 'items/reveal', {}, { service: 'mail', account: 'sam' }],
      ['POST', 'items/remove', {}, { service: 'mail', account: 'sam' }],
    ],
  },
  pages: {
    code: 'unsupported',
    routes: [
      ['GET', 'workspace/sites'],
      ['POST', 'workspace/sites', WORKSPACE, { name: 'docs', folder: '/srv/docs' }],
      ['PATCH', 'workspace/sites/1', WORKSPACE, { enabled: false }],
      ['DELETE', 'workspace/sites/1', WORKSPACE],
      ['PUT', 'workspace/settings', WORKSPACE, { sharedPort: 8080 }],
      ['POST', 'workspace/server', WORKSPACE, {}],
      ['GET', 'workspace/log'],
    ],
  },
  processes: {
    code: 'unsupported',
    routes: [
      ['GET', 'processes'],
      ['GET', 'machine'],
      ['POST', 'processes/1/terminate', { 'x-processes-request': '1' }, { confirm: true }],
      ['POST', 'processes/1/force-terminate', { 'x-processes-request': '1' }, { confirm: true }],
    ],
  },
  services: {
    code: 'service-provider-unavailable',
    routes: [
      ['GET', 'services'],
      ['POST', 'services', {}, { name: 'backup' }],
      ['GET', 'services/nginx.service'],
      ['PATCH', 'services/nginx.service', {}, { enabled: 'disabled' }],
      ['DELETE', 'services/nginx.service'],
      ['POST', 'services/nginx.service/stop'],
    ],
  },
  terminal: {
    code: 'unsupported',
    routes: [
      ['POST', 'session', { 'x-window': 'test' }, { cols: 80, rows: 24 }],
      ['POST', 'session/abc/input', { 'x-window': 'test' }, { data: 'bHM=' }],
      ['DELETE', 'session/abc', { 'x-window': 'test' }],
    ],
  },
};

const running = [];
afterEach(() => { for (const server of running.splice(0)) server.kill(); });

/** Starts an app and returns its URL, which ends with a `/`. An app that doesn't start is an error with what neocloud says. */
async function start(folder) {
  // Nothing of this environment, above all no database: `dev` would use the data of the app that is deployed there.
  const server = Bun.spawn([PROGRAM, 'dev', '--listen', '127.0.0.1:0', join(ROOT, 'apps', folder, 'app')], {
    env: { PATH: process.env.PATH ?? '' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe',
  });
  running.push(server);
  const stop = setTimeout(() => server.kill(), LONGEST_START);
  const decoder = new TextDecoder();
  let said = '';
  try {
    for await (const bytes of server.stdout) {
      said += decoder.decode(bytes, { stream: true });
      const url = / is at (http:\/\/127\.0\.0\.1:\d+\/apps\/\S+\/)/.exec(said)?.[1];
      if (url) return url;
    }
  } finally {
    clearTimeout(stop);
  }
  throw new Error(`${folder} does not start:\n${said}${await new Response(server.stderr).text()}`);
}

const send = (url, method = 'GET', headers = {}, body = undefined) => fetch(url, {
  method, redirect: 'manual', signal: AbortSignal.timeout(15_000),
  headers: { 'sec-fetch-site': 'same-origin', ...(body !== undefined && { 'content-type': 'application/json' }), ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});

test.each([...APPS])('%s starts under its own name, and knows what it does not have', async (folder, id) => {
  const url = await start(folder);
  expect(new URL(url).pathname).toBe(`/apps/${id}/`);
  expect((await send(`${url}api/no-such-route`)).status).toBe(404);
}, LONGEST_START + 20_000);

test.each(Object.entries(UNSUPPORTED))('%s is well, and says 501 with a reason for what this host has not', async (folder, { code, routes }) => {
  const url = await start(folder);
  const health = await send(`${url}api/health`);
  expect(health.status).toBe(200);
  expect(await health.json()).toMatchObject({ status: 'ok' });
  expect((await send(`${url}api/health`, 'POST', {}, {})).status).toBe(405);

  for (const [method, path, headers, body] of routes) {
    const response = await send(`${url}api/${path}`, method, headers, body);
    const text = await response.text();
    expect([method, path, response.status]).toEqual([method, path, 501]);
    const answer = JSON.parse(text);
    // Every page shows the text in `error`.
    expect(answer.error).toMatch(/\w+ \w+/);
    if (code) expect([path, answer.code]).toEqual([path, code]);
    expect(text).not.toContain(SECRET);
  }
}, LONGEST_START + 60_000);

test('Containers says that there is no Docker, and offers no operation on it', async () => {
  const url = await start('containers');
  const answer = await (await send(`${url}api/workspace/docker`)).json();
  expect(answer).toMatchObject({ supported: false, operations: [], reason: expect.stringMatching(/\w+ \w+/) });
}, LONGEST_START + 20_000);
