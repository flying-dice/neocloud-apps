// The Vite build: the page waits for its mount before loading its one module and stylesheet, and notices.txt names
// every package copy whose code the bundle carries, nested copies included.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
// Built in memory, so app/public/ stays as the build step left it.
const output = (await build({ root, configFile: root + 'vite.config.js', logLevel: 'silent',
  build: { write: false, emptyOutDir: false } })).output;
const asset = name => output.find(file => file.fileName === name)?.source;
const stylesheet = String(output.find(file => file.fileName.endsWith('.css')).source);
// An app that draws EmptyState glyphs bundles the Framework7 Icons font (README: Empty states).
const bundlesIcons = /@font-face\s*\{[^}]*font-family:\s*["']?Framework7 Icons/.test(stylesheet);

// The package a file belongs to: the nearest package.json above it that names a package and its version.
async function owner(file) {
  for (let directory = dirname(file); directory !== dirname(directory); directory = dirname(directory)) {
    const manifest = await readFile(join(directory, 'package.json'), 'utf8').then(JSON.parse, () => null);
    if (manifest?.name && manifest.version) return manifest;
  }
  throw new Error(`No package owns ${file}`);
}

test('the page loads its module and stylesheet only once <base> points at the mount', () => {
  const page = asset('index.html');
  const [head, template] = page.split('<template id="app-assets">');
  assert.ok(template, 'the assets wait in a template');
  assert.doesNotMatch(head, /<script type="module"|<link rel="stylesheet"/);
  assert.match(template, /^<script type="module" crossorigin src="\.\/assets\/index-[\w-]+\.js"><\/script>\n<link rel="stylesheet" crossorigin href="\.\/assets\/index-[\w-]+\.css">/);
  assert.equal(output.filter(file => file.type === 'chunk').length, 1, 'one module chunk');
  assert.equal(output.filter(file => file.fileName.endsWith('.css')).length, 1, 'one stylesheet');
});

test('the bundle loads nothing from another origin', () => {
  for (const file of output) {
    const source = String(file.type === 'chunk' ? file.code : file.source);
    if (file.fileName === 'notices.txt') continue;
    assert.doesNotMatch(source, /(?:src|href|url\()\s*=?\s*["']?https?:\/\//i, file.fileName);
    assert.doesNotMatch(source, /@import\s+url\(/i, file.fileName);
  }
});

test('notices.txt lists each bundled package copy, including nested ones, with its own version', async () => {
  const listed = new Set(asset('notices.txt').match(/^\S+ \d+\.\d+\.\d+\S* \([^)\n]+\)$/gm));
  // Framework7's stylesheet is in the bundle, though no rendered module may come from its package directory.
  const files = [root + 'node_modules/framework7/package.json'];
  // So is the Framework7 Icons font, when the app bundles it.
  if (bundlesIcons) files.push(root + 'node_modules/framework7-icons/package.json');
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
  for (const heading of listed) assert.match(asset('notices.txt'), new RegExp(`${heading.replace(/[()]/g, '\\$&')}\\n\\n\\S`));
});

// Source without its comments: HTML, block and line comments (a line comment's // follows no colon, so URLs stay).
const uncommented = source => source.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1');

test('an EmptyState glyph draws only with the Framework7 Icons font in the bundle', async t => {
  const src = root + 'src/';
  const files = (await readdir(src, { recursive: true })).filter(file => /\.(svelte|js)$/.test(file));
  // Any code outside EmptyState that names a glyph counts, whatever its syntax: glyph="…", {glyph}, a spread object's
  // glyph key, or a wrapper that forwards one.
  const callers = [];
  for (const file of files) {
    if (file.endsWith('EmptyState.svelte')) continue;
    if (/\bglyph\b/.test(uncommented(await readFile(src + file, 'utf8')))) callers.push(file);
  }
  if (!callers.length) return t.skip('no EmptyState is given a glyph');
  // Without the font, Framework7 draws the glyph's name as text.
  assert.ok(bundlesIcons, `${callers.join(', ')} name an EmptyState glyph, which needs the Framework7 Icons font in the stylesheet`);
});

test('a starter without the icon font omits its notice even when a selector still names the family', async () => {
  const withoutFont = await build({
    root, configFile: root + 'vite.config.js', logLevel: 'silent', build: { write: false, emptyOutDir: false },
    plugins: [{
      name: 'fixture-without-icon-font', enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/style.css')) return code.replace(/@font-face\s*\{[^}]*Framework7 Icons[^}]*\}/g, '');
      },
    }],
  });
  const notices = withoutFont.output.find(file => file.fileName === 'notices.txt').source;
  assert.doesNotMatch(notices, /framework7-icons/);
  assert.match(notices, /framework7\b/);
});
