// The build's notices.txt names every package copy whose code the bundle carries, nested copies included.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { ALWAYS_BUNDLED } from '../../vite.config.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

// The package a file belongs to: the nearest package.json above it that names a package and its version.
async function owner(file) {
  for (let directory = dirname(file); directory !== dirname(directory); directory = dirname(directory)) {
    const manifest = await readFile(join(directory, 'package.json'), 'utf8').then(JSON.parse, () => null);
    if (manifest?.name && manifest.version) return manifest;
  }
  throw new Error(`No package owns ${file}`);
}

test('notices.txt lists each bundled package copy, including nested ones, with its own version', async () => {
  // Built in memory, so app/public/ stays as CI's build step left it.
  const output = [await build({ root, configFile: root + 'vite.config.js', logLevel: 'silent',
    build: { write: false, emptyOutDir: false } })].flat().flatMap(result => result.output);
  const notices = output.find(file => file.fileName === 'notices.txt').source;
  const listed = new Set(notices.match(/^\S+ \d+\.\d+\.\d+\S* \([^)\n]+\)$/gm));

  // Framework7's CSS and the Framework7 Icons font are in the bundle, though no rendered module comes from them.
  const files = ALWAYS_BUNDLED.map(name => root + `node_modules/${name}/package.json`);
  for (const chunk of output.filter(file => file.type === 'chunk')) {
    for (const [id, module] of Object.entries(chunk.modules)) {
      if (module.renderedLength > 0 && id.includes('/node_modules/')) files.push(id.split('?')[0]);
    }
  }
  const carried = new Set();
  for (const file of files) {
    const { name, version, license } = await owner(file);
    carried.add(`${name} ${version} (${license})`);
  }
  assert.deepEqual([...listed].sort(), [...carried].sort());
  // dom7 4.0.6 carries its own ssr-window 4.0.2 beside Framework7's 5.0.1, from a different package directory.
  assert.ok(listed.has('ssr-window 4.0.2 (MIT)') && listed.has('ssr-window 5.0.1 (MIT)'), [...listed].join('\n'));
});
