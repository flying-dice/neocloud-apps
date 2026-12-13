import { readFile, readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const root = process.argv[2] ?? fileURLToPath(new URL('../../', import.meta.url));
const selectors = new Map([
  ['fleet-workspace', ['.ui-workspace']],
  ['fleet-list', ['.ui-list-row']],
  ['fleet-dialog', ['.ui-sheet', 'dialog.ui-sheet']],
  ['fleet-toolbar', ['.ui-toolbar-icon']],
]);
const sourceExtensions = new Set(['.css', '.html', '.js', '.mjs', '.ts', '.svelte']);
const skippedDirectories = new Set(['node_modules', 'vendor', 'dist']);
const lockKey = 'node_modules/uikit-lit';
const exactPin = /^https:\/\/codeload\.github\.com\/flying-dice\/uikit-lit\/tar\.gz\/[0-9a-f]{40}$/;
const findings = [];

async function read(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  return (await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !skippedDirectories.has(entry.name)) return files(path);
    return entry.isFile() ? [path] : [];
  }))).flat().sort();
}

function stylesheetBlocks(path, source) {
  if (extname(path) === '.css') return [{ css: source, offset: 0 }];
  if (!['.svelte', '.html'].includes(extname(path))) return [];
  return [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match => ({
    css: match[1],
    offset: source.slice(0, match.index).split('\n').length - 1,
  }));
}

// Svelte scopes a component's rules; :global(...) reaches the shared class itself. Both restyle it.
const unscoped = selector => selector.replace(/:global\(([^()]*)\)/g, '$1').trim();

/** A repository with a browser UI: a build script, or the Fleet UI Kit among its packages. */
function hasUi(manifest) {
  return Boolean(manifest.scripts?.build || manifest.dependencies?.['uikit-lit'] || manifest.devDependencies?.['uikit-lit']);
}

async function auditSources(directory) {
  // A Svelte app's sources (src/), its Vite entry page, and the built or hand-written public assets of older apps.
  const ownedFiles = [join(directory, 'index.html'), ...(await Promise.all(['app/public', 'src', 'scripts'].map(path => files(join(directory, path))))).flat()]
    .filter(path => {
      const localPath = relative(directory, path).replaceAll('\\', '/');
      const generatedPublicAsset = /^app\/public\/(?:uikit\.(?:css|js)|assets\/index-[\w-]+\.(?:css|js))$/.test(localPath);
      return sourceExtensions.has(extname(path)) && !generatedPublicAsset;
    });
  const sourceFiles = (await Promise.all(ownedFiles.map(async path => [path, await read(path)])))
    .filter(([, source]) => source !== undefined);
  for (const [path, source] of sourceFiles) {
    const entry = relative(directory, path).replaceAll('\\', '/');
    if (['scripts/uikit-entry.js', 'src/uikit.js'].includes(entry)
        && source.includes('DOMParser') && source.includes('UIImage.registerSymbols(')) {
      findings.push(`${relative(root, path)} parses bundled SVG symbols. Use UIImage.registerBundledSvgSymbols instead.`);
    }
  }

  const imported = [...selectors.keys()].filter(style => sourceFiles.some(([, source]) => source.includes(`uikit-lit/styles/${style}`)));
  const sharedSelectors = new Set(imported.flatMap(style => selectors.get(style)));

  const patchFiles = (await files(join(directory, 'patches'))).filter(path => /\.(?:diff|patch)$/.test(path));
  for (const path of patchFiles) {
    if (/uikit/i.test(relative(join(directory, 'patches'), path)) || /node_modules[/\\]uikit-lit/.test(await read(path))) {
      findings.push(`${relative(root, path)} patches Fleet UI Kit. Move the change into the shared package.`);
    }
  }

  if (!sharedSelectors.size) return;
  for (const [path, source] of sourceFiles) {
    for (const { css, offset } of stylesheetBlocks(path, source)) {
      postcss.parse(css, { from: path }).walkRules(rule => {
        const matched = rule.selectors.map(unscoped).find(selector => sharedSelectors.has(selector));
        if (matched && rule.nodes.some(node => node.type === 'decl' && !node.prop.startsWith('--'))) {
          findings.push(`${relative(root, path)}:${rule.source.start.line + offset} redefines ${matched}. Use shared styles, component properties or a product modifier.`);
        }
      });
    }
  }
}

const canonicalManifest = JSON.parse(await read(join(root, 'neocloud-apps', 'package.json')) ?? '{}');
const canonicalLock = JSON.parse(await read(join(root, 'neocloud-apps', 'package-lock.json')) ?? '{}');
const canonical = canonicalManifest.devDependencies?.['uikit-lit'];
const integrity = canonicalLock.packages?.[lockKey]?.integrity;
if (!exactPin.test(canonical) || !/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(integrity)) {
  findings.push('neocloud-apps needs a 40-character Fleet UI Kit codeload pin and a matching npm sha512 lock entry.');
}

let consumers = 0;
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || !entry.name.startsWith('neocloud-')) continue;
  const directory = join(root, entry.name);
  const manifest = JSON.parse(await read(join(directory, 'package.json')) ?? '{}');
  // The template joins the fleet's checks once it has a UI of its own.
  if (entry.name === 'neocloud-app-template' && !hasUi(manifest)) continue;
  consumers++;
  const lock = JSON.parse(await read(join(directory, 'package-lock.json')) ?? '{}');
  if (manifest.devDependencies?.['uikit-lit'] !== canonical || lock.packages?.['']?.devDependencies?.['uikit-lit'] !== canonical
      || lock.packages?.[lockKey]?.resolved !== canonical || lock.packages?.[lockKey]?.integrity !== integrity) {
    findings.push(`${entry.name} has a different Fleet UI Kit manifest or lock pin. Use the exact launcher pin and run npm install.`);
  }
  await auditSources(directory);
}

if (findings.length) {
  for (const finding of findings) console.error(finding);
  console.error(`Fleet UI Kit reuse failed with ${findings.length} finding(s) across ${consumers} repositories.`);
  process.exitCode = 1;
} else {
  console.log(`Fleet UI Kit reuse passed for ${consumers} repositories at ${canonical.split('/').at(-1)}.`);
}
