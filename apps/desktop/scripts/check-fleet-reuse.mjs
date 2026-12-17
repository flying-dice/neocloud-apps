// The fleet's stack check: the NeoCloud apps move from the Fleet UI Kit to Framework7 Svelte, with this launcher as the
// reference (design/2026-12-12-portfolio-decisions.md). Run it from a directory holding the app checkouts, or with
// --self to check the launcher alone. README: Building the UI.
//
//   node scripts/check-fleet-reuse.mjs [--self] [--all-migrated] [root] [repository...]
import { readFile, readdir } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

/** The packages a migrated app pins to exactly the launcher's versions. */
const STACK = ['framework7', 'framework7-svelte', 'svelte', 'vite', '@sveltejs/vite-plugin-svelte'];
/** Framework7 component classes: a migrated app themes them with Framework7's variables or a product modifier class. */
const COMPONENT_CLASSES = ['.block', '.button', '.card', '.dialog', '.item-content', '.item-link', '.item-title',
  '.list', '.list-button', '.navbar', '.page', '.page-content', '.popover', '.popover-backdrop', '.searchbar',
  '.segmented', '.sheet-modal', '.toolbar'];

const SOURCE_EXTENSIONS = new Set(['.css', '.html', '.js', '.mjs', '.ts', '.svelte']);
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'vendor', 'dist', 'build', '.git']);
// Built bundles of older apps, which ship their own copy of the kit or the app.
const GENERATED = /^app\/public\/(?:uikit\.(?:css|js)|assets\/index-[\w-]+\.(?:css|js))$/;

async function read(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

const readJson = async path => JSON.parse(await read(path) ?? '{}');

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  return (await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !SKIPPED_DIRECTORIES.has(entry.name)) return files(path);
    return entry.isFile() ? [path] : [];
  }))).flat().sort();
}

/** The workspace root's pinned catalog: the one place the fleet's versions are written down. */
async function workspaceCatalog(from) {
  for (let directory = resolve(from); ; directory = dirname(directory)) {
    const { workspaces } = await readJson(join(directory, 'package.json'));
    if (workspaces?.catalog) return workspaces.catalog;
    if (dirname(directory) === directory) return {};
  }
}

/** A package's declared spec, from dependencies or devDependencies, with "catalog:" resolved to the pinned version. */
const spec = (manifest, name) => manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
const declared = (manifest, name, catalog = {}) => {
  const named = /^catalog:(.*)$/.exec(spec(manifest, name) ?? '');
  return named ? catalog[named[1] || name] : spec(manifest, name);
};

/** The version of the copy installed for an app (its own package.json under node_modules), or undefined if not installed. */
const installedVersion = async (directory, name) => (await readJson(join(directory, 'node_modules', name, 'package.json'))).version;

/** A repository with a browser UI: a build script, or a UI stack among its packages. */
const hasUi = manifest => Boolean(manifest.scripts?.build || spec(manifest, 'uikit-lit') || spec(manifest, 'framework7'));

/** Migrated: Framework7 Svelte is among its packages. */
const isMigrated = manifest => Boolean(spec(manifest, 'framework7') || spec(manifest, 'framework7-svelte'));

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

/** Findings for one stylesheet: rules that restyle a Framework7 component class itself, beyond its variables. */
function restyledComponents(css, from = 'style.css') {
  const found = [];
  postcss.parse(css, { from }).walkRules(rule => {
    const matched = rule.selectors.map(unscoped).find(selector => COMPONENT_CLASSES.includes(selector));
    if (matched && rule.nodes.some(node => node.type === 'decl' && !node.prop.startsWith('--'))) {
      found.push({ line: rule.source.start.line, selector: matched });
    }
  });
  return found;
}

/** The launcher's exact stack: each package's version in the root catalog, and the copy installed for the launcher. */
async function referenceStack(directory, catalog) {
  const manifest = await readJson(join(directory, 'package.json'));
  const findings = [];
  const stack = {};
  for (const name of STACK) {
    const version = declared(manifest, name, catalog);
    const installed = await installedVersion(directory, name);
    if (!/^\d+\.\d+\.\d+$/.test(version ?? '') || (installed !== undefined && installed !== version)) {
      findings.push(`The launcher needs an exact ${name} version in the workspace catalog, matching the installed package.`);
    }
    stack[name] = { version };
  }
  return { stack, findings };
}

/** Findings for one migrated repository against the launcher's stack. */
async function auditMigrated(directory, name, stack, catalog) {
  const findings = [];
  const manifest = await readJson(join(directory, 'package.json'));
  for (const [pkg, { version }] of Object.entries(stack)) {
    const installed = await installedVersion(directory, pkg);
    if (declared(manifest, pkg, catalog) !== version || (installed !== undefined && installed !== version)) {
      findings.push(`${name} pins ${pkg} ${declared(manifest, pkg, catalog) ?? 'nowhere'}, not the launcher's exact ${version}. Pin it in package.json, or use "catalog:" for the workspace's pin.`);
    }
  }
  if (spec(manifest, 'uikit-lit')) {
    findings.push(`${name} still depends on the Fleet UI Kit. Remove uikit-lit from package.json.`);
  }

  const owned = [join(directory, 'index.html'), ...(await Promise.all(['app/public', 'src', 'scripts'].map(path => files(join(directory, path))))).flat()]
    .filter(path => SOURCE_EXTENSIONS.has(extname(path)) && !GENERATED.test(relative(directory, path).replaceAll('\\', '/')));
  const sources = (await Promise.all(owned.map(async path => [path, await read(path)]))).filter(([, source]) => source !== undefined);
  const at = path => `${name}/${relative(directory, path).replaceAll('\\', '/')}`;

  let plugin = false;
  let iosApp = false;
  // Only the app's own code installs the plugin: scripts/ (this checker's messages included) only names it.
  const appCode = path => path === join(directory, 'index.html') || !relative(join(directory, 'src'), path).startsWith('..');
  for (const [path, source] of sources) {
    if (/from\s+['"]uikit-lit|import\s+['"]uikit-lit/.test(source)) findings.push(`${at(path)} imports the Fleet UI Kit. Use Framework7 Svelte components.`);
    if (['.svelte', '.html'].includes(extname(path)) && /<ui-[a-z]/.test(source)) {
      findings.push(`${at(path)} uses a Fleet UI Kit element. Use the Framework7 Svelte component.`);
    }
    if (appCode(path) && /Framework7\.use\(\s*Framework7Svelte\s*\)/.test(source)) plugin = true;
    if (extname(path) === '.svelte' && /<(?:App|F7App)\b[^>]*\btheme=["']ios["']/.test(source)) iosApp = true;
    for (const { css, offset } of stylesheetBlocks(path, source)) {
      for (const { line, selector } of restyledComponents(css, path)) {
        findings.push(`${at(path)}:${line + offset} restyles ${selector}. Use Framework7's theme variables or a product modifier class.`);
      }
    }
  }
  if (!plugin) findings.push(`${name} does not install the Svelte plugin with Framework7.use(Framework7Svelte).`);
  if (!iosApp) findings.push(`${name} has no Framework7 App with theme="ios".`);

  for (const path of [...await files(join(directory, 'patches')), ...await files(join(directory, 'src'))]) {
    const local = relative(directory, path);
    if (/\.(?:diff|patch)$/.test(path) && /framework7/i.test(local + (await read(path)))) {
      findings.push(`${at(path)} patches Framework7. Use its parameters, events or theme variables.`);
    }
    if (/^framework7(?:-[\w-]+)?\.(?:css|js|less)$/.test(basename(path))) {
      findings.push(`${at(path)} copies Framework7. Import it from the pinned package.`);
    }
  }
  return findings;
}

const args = process.argv.slice(2);
const flags = new Set(args.filter(arg => arg.startsWith('--')));
const [rootArg, ...only] = args.filter(arg => !arg.startsWith('--'));
const launcher = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(rootArg ?? join(launcher, '..'));

const catalog = await workspaceCatalog(launcher);
const { stack, findings } = await referenceStack(launcher, catalog);
const migrated = [];
const pending = [];
// The launcher is the reference and the first migrated app: always this checkout, whatever the root holds.
findings.push(...await auditMigrated(launcher, 'neocloud-apps', stack, catalog));
migrated.push('neocloud-apps');
if (!flags.has('--self')) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('neocloud-') || entry.name === 'neocloud-apps') continue;
    if (only.length && !only.includes(entry.name)) continue;
    const directory = join(root, entry.name);
    const manifest = await readJson(join(directory, 'package.json'));
    // The template joins the fleet's checks once it has a UI of its own.
    if (!hasUi(manifest)) continue;
    if (isMigrated(manifest)) {
      migrated.push(entry.name);
      findings.push(...await auditMigrated(directory, entry.name, stack, catalog));
    } else {
      pending.push(entry.name);
    }
  }
  if (flags.has('--all-migrated')) {
    for (const name of pending) findings.push(`${name} is not on Framework7 Svelte yet.`);
  }
}

const pin = Object.entries(stack).map(([name, { version }]) => `${name} ${version}`).join(', ');
if (pending.length) console.log(`Not on Framework7 Svelte yet: ${pending.join(', ')}.`);
if (findings.length) {
  for (const finding of findings) console.error(finding);
  console.error(`Framework7 stack check failed with ${findings.length} finding(s) across ${migrated.length} migrated repositories.`);
  process.exitCode = 1;
} else {
  console.log(`Framework7 stack check passed for ${migrated.join(', ')} at ${pin}.`);
}
