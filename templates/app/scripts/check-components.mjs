// Compare sibling checkouts without linking their builds or copying product-specific examples.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const template = fileURLToPath(new URL('../', import.meta.url));
const read = (dir, path) => readFile(join(dir, path), 'utf8');
const expected = JSON.parse(await read(template, 'package.json'));
const files = [
  '.storybook/main.js', '.storybook/Frame.svelte', '.storybook/vite.config.js',
  'playwright.config.js', 'tests/ui/story.js', 'tests/ui/catalog.spec.js', 'scripts/ui-browsers.mjs',
];
const mismatch = (name, detail) => {
  console.error(`${name}: ${detail}`);
  process.exitCode = 1;
};
const differs = (name, what) => mismatch(name, `${what} differs from the starter`);
for (const name of await readdir(root)) {
  if (!/^neocloud-[\w-]+$/.test(name)) continue;
  const dir = join(root, name);
  const main = await read(dir, 'src/main.js').catch(() => '');
  if (!main.includes('framework7-svelte')) continue;
  const pkg = JSON.parse(await read(dir, 'package.json'));
  for (const lib of ['storybook', '@storybook/svelte-vite', '@playwright/test']) {
    if (pkg.devDependencies?.[lib] !== expected.devDependencies[lib]) differs(name, `package.json devDependency ${lib}`);
  }
  for (const key of ['storybook', 'build-storybook', 'test:ui', 'test:ui:built', 'ci:ui']) {
    if (pkg.scripts?.[key] !== expected.scripts[key]) differs(name, `package.json script ${key}`);
  }
  for (const path of files) {
    if (await read(template, path) !== await read(dir, path).catch(() => '')) differs(name, path);
  }
  const preview = await read(dir, '.storybook/preview.js').catch(() => '');
  for (const line of main.split('\n')) {
    if (/^(Framework7\.use|import .*framework7|import .*\.css')/.test(line) &&
        !preview.includes(line.replace("import './", "import '../src/"))) mismatch(name, `.storybook/preview.js lacks ${line}`);
  }
}
