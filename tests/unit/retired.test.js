// retired/ is never served (retired/README.md): the dev server refuses it but still serves the launcher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the dev server refuses the retired kit bundle', async () => {
  // The file must exist, so a refusal is the deny rule and not a missing file.
  assert.ok((await readFile(new URL('../../retired/uikit/uikit.js', import.meta.url))).length > 0);
  const server = await createServer({ root, configFile: root + 'vite.config.js', logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  try {
    const { port } = server.httpServer.address();
    const get = path => fetch(`http://127.0.0.1:${port}${path}`);
    assert.equal((await get('/index.html')).status, 200);
    assert.equal((await get('/src/layout.js')).status, 200);
    for (const path of ['/retired/uikit/uikit.js', '/retired/uikit/uikit-notices.txt', '/retired/README.md',
      '/retired/uikit/uikit.js?raw', '/@fs' + root + 'retired/uikit/uikit.js']) {
      assert.equal((await get(path)).status, 403, path);
    }
  } finally {
    await server.close();
  }
});
