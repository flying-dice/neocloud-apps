// The dev server serves the launcher and its artwork from app/public/, never the retired kit bundle beside them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer, normalizePath } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the dev server serves the artwork and refuses the retired kit bundle', async () => {
  // The bundle is on disk, so a refusal comes from the deny rule and not a missing file.
  assert.ok((await readFile(root + 'app/public/uikit.js')).length > 0);
  const server = await createServer({ root, configFile: root + 'vite.config.js', logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  try {
    const { port } = server.httpServer.address();
    const get = path => fetch(`http://127.0.0.1:${port}${path}`);
    assert.equal((await get('/index.html')).status, 200);
    for (const name of ['manifest.json', 'icons/apps-180.png', 'icons/apps-192.png', 'icons/apps-512.png']) {
      const response = await get('/' + name);
      assert.equal(response.status, 200, name);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(root + 'app/public/' + name), name);
    }
    // Where the launcher used to load it, the dev server falls back to the launcher page.
    for (const path of ['/uikit.js', '/uikit-notices.txt']) {
      const response = await get(path);
      assert.match(response.headers.get('content-type'), /^text\/html/, path);
      assert.match(await response.text(), /^<!DOCTYPE html>/, path);
    }
    for (const path of ['/app/public/uikit.js', '/app/public/uikit.js?raw', '/app/public/uikit-notices.txt',
      '/@fs/' + normalizePath(root + 'app/public/uikit.js').replace(/^\//, '')]) {
      assert.equal((await get(path)).status, 403, path);
    }
  } finally {
    await server.close();
  }
});
