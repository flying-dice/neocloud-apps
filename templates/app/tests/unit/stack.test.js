// The portfolio's stack: Framework7 Svelte with the iOS theme, pinned exactly in the workspace catalog
// (neocloud-apps/design/2026-12-12-portfolio-decisions.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const json = async path => JSON.parse(await readFile(root + path, 'utf8'));
const STACK = { framework7: '9.4.0', 'framework7-icons': '5.0.5', 'framework7-svelte': '9.4.0', svelte: '5.59.2', vite: '8.4.0',
  '@sveltejs/vite-plugin-svelte': '7.3.2' };

// The workspace root's package.json holds the exact pins in workspaces.catalog; apps depend on them as "catalog:".
const catalog = (await json('../../package.json')).workspaces.catalog;
const spec = (manifest, name) => manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
const pinned = (manifest, name) => spec(manifest, name) === 'catalog:' ? catalog[name] : spec(manifest, name);

test('the stack is pinned exactly in the workspace catalog and installed at those versions', async () => {
  const manifest = await json('package.json');
  for (const [name, version] of Object.entries(STACK)) {
    assert.equal(pinned(manifest, name), version, name);
    assert.equal(catalog[name], version, `${name} in the catalog`);
    const installed = await json(`node_modules/${name}/package.json`).catch(() => null);
    if (installed) assert.equal(installed.version, version, `${name} installed`);
  }
  for (const [name, version] of Object.entries(catalog)) {
    assert.match(version, /^\d+\.\d+\.\d+$/, `${name} is pinned exactly`);
  }
  for (const name of Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })) {
    assert.match(spec(manifest, name), /^(?:catalog:|workspace:\*|\d+\.\d+\.\d+)$/, `${name} is pinned exactly`);
  }
  assert.ok(!('uikit-lit' in { ...manifest.dependencies, ...manifest.devDependencies }), 'no Fleet UI Kit');
});

test('the app mounts with Svelte 5 on Framework7 lite, the plugin and an iOS App root', async () => {
  const main = await readFile(root + 'src/main.js', 'utf8');
  assert.match(main, /import \{ mount \} from 'svelte';/);
  assert.match(main, /import Framework7 from 'framework7\/lite';/);
  assert.match(main, /Framework7\.use\(Framework7Svelte\);/);
  assert.match(main, /mount\(App, \{ target: document\.body \}\);/);
  const app = await readFile(root + 'src/App.svelte', 'utf8');
  assert.match(app, /<F7App theme="ios"/);
  for (const file of await readdir(root + 'src', { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const source = await readFile(file.parentPath + '/' + file.name, 'utf8');
    assert.doesNotMatch(source, /uikit|<ui-|framework7-bundle|framework7\/bundle/i, file.name);
  }
});
