// The fleet's Framework7 stack check (scripts/check-fleet-reuse.mjs) on fixture checkouts beside this launcher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const launcher = fileURLToPath(new URL('../../', import.meta.url));
const script = join(launcher, 'scripts/check-fleet-reuse.mjs');

const check = (...args) => new Promise((done) => {
  execFile(process.execPath, [script, ...args], (error, stdout, stderr) => done({ code: error?.code ?? 0, stdout, stderr }));
});

async function app(root, name, files) {
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(root, name, path, '..'), { recursive: true });
    await writeFile(join(root, name, path), typeof content === 'string' ? content : JSON.stringify(content));
  }
}

async function fleet() {
  const root = await mkdtemp(join(tmpdir(), 'fleet-'));
  // a migrated app on the launcher's exact stack
  await mkdir(join(root, 'neocloud-good'));
  for (const file of ['package.json', 'package-lock.json']) await cp(join(launcher, file), join(root, 'neocloud-good', file));
  await app(root, 'neocloud-good', {
    'src/main.js': "import Framework7 from 'framework7/lite';\nFramework7.use(Framework7Svelte);\n",
    'src/App.svelte': '<App theme="ios"><p class="note">Hi</p></App>\n<style>.list.notes { margin: 0; } .button { --f7-button-height: 44px; }</style>\n',
  });
  // a Fleet UI Kit app that has not moved yet
  await app(root, 'neocloud-old', { 'package.json': { scripts: { build: 'vite build' }, devDependencies: { 'uikit-lit': 'x' } } });
  // the template without a UI
  await app(root, 'neocloud-app-template', { 'package.json': {} });
  return root;
}

test('a migrated app on the launcher stack passes, and unmigrated apps are listed', async () => {
  const root = await fleet();
  try {
    const result = await check(root);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /Not on Framework7 Svelte yet: neocloud-old\./);
    assert.match(result.stdout, /passed for neocloud-apps, neocloud-good at framework7 9\.4\.0/);
    assert.doesNotMatch(result.stdout, /template/);
    const strict = await check('--all-migrated', root);
    assert.equal(strict.code, 1);
    assert.match(strict.stderr, /neocloud-old is not on Framework7 Svelte yet/);
  } finally {
    await rm(root, { recursive: true });
  }
});

test('a migrated app off the stack, with Kit leftovers, restyles or copies, fails', async () => {
  const root = await fleet();
  try {
    await app(root, 'neocloud-bad', {
      'package.json': { dependencies: { framework7: '^9.4.0', 'uikit-lit': 'x' } },
      'src/App.svelte': '<App theme="md"><ui-popover></ui-popover></App>\n<style>\n  :global(.searchbar) { color: red; }\n</style>\n',
      'src/main.js': "import 'uikit-lit/foundation';\n",
      // Naming the plugin call outside the app's code, as this checker's own messages do, does not install it.
      'scripts/notes.mjs': "console.log('Install it with Framework7.use(Framework7Svelte).');\n",
      'src/framework7.css': '',
      'patches/framework7+9.4.0.patch': '',
    });
    const { code, stderr } = await check(root, 'neocloud-bad');
    assert.equal(code, 1);
    for (const finding of [
      /neocloud-bad pins framework7 \^9\.4\.0, not the launcher's exact 9\.4\.0/,
      /neocloud-bad pins svelte nowhere/,
      /neocloud-bad still depends on the Fleet UI Kit/,
      /neocloud-bad\/src\/main\.js imports the Fleet UI Kit/,
      /neocloud-bad\/src\/App\.svelte uses a Fleet UI Kit element/,
      /neocloud-bad\/src\/App\.svelte:3 restyles \.searchbar/,
      /neocloud-bad does not install the Svelte plugin/,
      /neocloud-bad has no Framework7 App with theme="ios"/,
      /neocloud-bad\/src\/framework7\.css copies Framework7/,
      /neocloud-bad\/patches\/framework7\+9\.4\.0\.patch patches Framework7/,
    ]) assert.match(stderr, finding);
    assert.doesNotMatch(stderr, /neocloud-good/);
  } finally {
    await rm(root, { recursive: true });
  }
});

test('--self checks the launcher alone', async () => {
  const result = await check('--self', '/nonexistent');
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /passed for neocloud-apps at /);
});
