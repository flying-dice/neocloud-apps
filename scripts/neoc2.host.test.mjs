// Runs the handlers of the real apps in a neocloud on this computer: bun run neoc2:test:host, with NEOC2_HOST_BIN as the
// path of the program, such as ../cloud-host/target/debug/neocloud after `cargo build -p neocloud` there. Or in the official
// image, with Docker only: bun run neoc2:test:image. A file that this test needs must be in neoc2.host.Dockerfile.dockerignore.
//
// Each app runs on its own with `neocloud dev`, without a database, a token or another app. So an app has to start without
// them, and an operation that this host can't do has to answer 501 before it touches any data: with SQL first, it would be a 500.

import { afterEach, expect, test } from 'bun:test';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withoutFrontMatter } from '../apps/skills/src/model.ts';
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
async function start(folder, home = join(ROOT, 'apps', folder, 'app')) {
  // Nothing of this environment, above all no database: `dev` would use the data of the app that is deployed there.
  const server = Bun.spawn([PROGRAM, 'dev', '--listen', '127.0.0.1:0', home], {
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

/** An app of this test only, around the real frontmatter.luau: every route of Skills itself starts with SQL. */
const READER = `local http = require("@neocloud/http")
local json = require("@neocloud/json")
local frontmatter = require("./frontmatter")
http.on_request(function(req)
	local front = frontmatter.read(req:json():get("text"))
	local tags = json.array()
	for _, tag in front.tags do tags:push(tag) end
	local answer = json.object()
	answer:set("present", front.present)
	answer:set("description", front.description)
	answer:set("tags", tags)
	answer:set("markdown", front.markdown)
	if front.problem then answer:set("problem", front.problem.message) end
	return answer
end)
`;

test('Skills ends front matter only at a --- that starts its line, and its page hides the same lines', async () => {
  const home = mkdtempSync(join(tmpdir(), 'neoc2-host-test-'));
  try {
    writeFileSync(join(home, 'neocloud.json'), JSON.stringify({ app: 'frontmatter', name: 'Front matter', version: '0.0.0-dev', apis: ['@neocloud/http', '@neocloud/json'] }));
    writeFileSync(join(home, 'main.luau'), READER);
    copyFileSync(join(ROOT, 'apps/skills/app/frontmatter.luau'), join(home, 'frontmatter.luau'));
    const url = await start('frontmatter', home);

    const block = style => `---\ndescription: ${style}\n  First\n  ---\n  last\ntags: [release, quality]\n---\n\n# Body\n`;
    const tags = ['release', 'quality'];
    const none = text => ({ present: false, description: '', tags: [], markdown: text });
    const unclosed = '---\ntags: [release]\n  ---\n# Body\n';
    const marked = `\ufeff${block('>')}`;
    for (const [text, expected] of [
      [block('>'), { present: true, description: 'First --- last\n', tags, markdown: '# Body\n' }],
      [block('|'), { present: true, description: 'First\n---\nlast\n', tags, markdown: '# Body\n' }],
      [block('|').replaceAll('\n', '\r\n'), { present: true, description: 'First\n---\nlast\n', tags, markdown: '# Body\r\n' }],
      ['---\ntags: [release]\n--- \t\n# Body\n', { present: true, description: '', tags: ['release'], markdown: '# Body\n' }],
      ['---\r\ntags: [release]\r\n---\t \r\n# Body\r\n', { present: true, description: '', tags: ['release'], markdown: '# Body\r\n' }],
      ['---\ntags: [release]\n---', { present: true, description: '', tags: ['release'], markdown: '' }],
      ['---\r\ntags: [release]\r\n--- ', { present: true, description: '', tags: ['release'], markdown: '' }],
      [unclosed, none(unclosed)],
      // Luau's %s has no byte order mark, so this is no front matter for either of them.
      [marked, none(marked)],
    ]) {
      const response = await send(`${url}api/read`, 'POST', {}, { text });
      expect([text, response.status]).toEqual([text, 200]);
      expect([text, await response.json()]).toEqual([text, expected]);
      expect([text, withoutFrontMatter(text)]).toEqual([text, expected.markdown]);
    }
  } finally {
    // Before its files go: Windows keeps the folder of a program that still runs.
    for (const server of running.splice(0)) { server.kill(); await server.exited; }
    rmSync(home, { recursive: true, force: true });
  }
}, LONGEST_START + 20_000);
