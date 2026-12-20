// The kit's Vite plugin: an app's build carries only the components and SF Symbols it uses.
//
//   import { kit } from '@neocloud/kit/vite';
//   export default defineConfig(neocloudApp({ name, icons, plugins: [kit(), svelte()] }));
//
// Components. Every component module registers its tag (`define('nc-…', …)`) when it loads, and the kit's entry
// re-exports them all, so a bundler keeps every one. At build start the plugin finds the tags the app can reach: each
// `nc-…` name written in the app's source, the kit's patterns and foundation, and @neocloud/shell, and then in each
// component those name, until nothing new turns up. Those modules keep their registration; the others are marked free
// of side effects, so the bundler drops them unless the app uses one of their classes (whose module then registers
// its tag as before). A tag is reached only when its name is written out, as markup (`<nc-list>`), a string
// (`'nc-list-section'`) or a selector, which is how the kit and the apps make every element.
//
// Symbols. The geometry table (src/foundation/generated/symbols.ts) measures every symbol the kit knows. When the bundle
// is written, the plugin keeps the symbols whose names appear in it as strings, with their aliases, their `.fill`
// variants (the tab bar switches to them) and their glyphs. A name that only arrives at run time (from the server)
// needs `kit({ symbols: ['name', …] })`.
//
// Production builds only: the dev server and Storybook load everything.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = dirname(fileURLToPath(import.meta.url));
const COMPONENTS = join(KIT, 'src', 'components') + sep;
const SYMBOLS = join(KIT, 'src', 'foundation', 'generated', 'symbols.ts');
const SHELL = resolve(KIT, '..', 'shell', 'src');
const TAG = /nc-[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g;
const PLACEHOLDER = '"__NC_SYMBOL_TABLE__"';

function files(dir, out = []) {
  let names;
  try { names = readdirSync(dir); } catch { return out; }
  for (const name of names) {
    if (name === 'node_modules' || name === 'build' || name === 'dist' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(ts|js|mjs|svelte|vue|jsx|tsx|html)$/.test(name) && !/\.(test|spec|stories)\./.test(name)) out.push(path);
  }
  return out;
}
const tagsIn = (path) => new Set(readFileSync(path, 'utf8').match(TAG) ?? []);

/** The component modules an app reaches, from the tags named outside the kit's components. */
function reachedComponents(appRoot) {
  const byTag = new Map(); // tag → module that defines it
  const components = files(COMPONENTS);
  for (const path of components) {
    for (const [, tag] of readFileSync(path, 'utf8').matchAll(/define\(\s*['"](nc-[a-z0-9-]+)['"]/g)) byTag.set(tag, path);
  }
  const seeds = [join(appRoot, 'src'), join(appRoot, 'index.html'), join(KIT, 'patterns'), join(KIT, 'src'), SHELL]
    .flatMap((p) => (p.endsWith('.html') ? [p] : files(p)))
    .filter((p) => !p.startsWith(COMPONENTS));
  const reached = new Set();
  const todo = [];
  const reach = (tag) => { const path = byTag.get(tag); if (path && !reached.has(path)) { reached.add(path); todo.push(path); } };
  for (const path of seeds) { try { for (const tag of tagsIn(path)) reach(tag); } catch {} }
  while (todo.length) for (const tag of tagsIn(todo.pop())) reach(tag);
  return { reached, defining: new Set(byTag.values()) };
}

/** The table cut to the symbols named in `code` (and `keep`). */
function pruneSymbols(table, code, keep) {
  const named = new Set(keep);
  for (const [, s] of code.matchAll(/["'`]([a-z0-9]+(?:\.[a-z0-9]+)*)["'`]/g)) named.add(s);
  const symbols = {}, aliases = {}, glyphs = {};
  const add = (name) => {
    const target = table.symbols[name] ? name : table.aliases[name];
    if (!target || !table.symbols[target]) return;
    if (target !== name) aliases[name] = target;
    symbols[target] = table.symbols[target];
    const g = table.symbols[target].g;
    if (g && table.glyphs[g]) glyphs[g] = table.glyphs[g];
  };
  for (const name of named) { add(name); add(`${table.aliases[name] ?? name}.fill`); }
  return { ...table, symbols, aliases, glyphs };
}

export function kit({ symbols: keep = [] } = {}) {
  let build = false, root = process.cwd(), reached = null, defining = null, table = null;
  return {
    name: 'neocloud-kit',
    enforce: 'pre',
    configResolved(config) { build = config.command === 'build'; root = config.root; },
    buildStart() {
      if (!build) return;
      ({ reached, defining } = reachedComponents(root));
      this.info?.(`${reached.size} of ${defining.size} kit component modules reached`);
    },
    // A component module the app doesn't reach is free of side effects, so its registration goes unless it's imported.
    // Only modules that define a tag: the folders' index.ts re-exports keep theirs, or what they lead to would go too.
    async resolveId(source, importer, options) {
      if (!build || !reached || !importer) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      const path = resolved?.id.split('?')[0];
      if (!resolved || resolved.external || !defining.has(path)) return resolved;
      return { ...resolved, moduleSideEffects: reached.has(path) };
    },
    // The symbol table is filled in once the bundle is known (renderChunk).
    transform(code, id) {
      if (!build || id.split('?')[0] !== SYMBOLS) return null;
      const match = code.match(/JSON\.parse\(("(?:[^"\\]|\\.)*")\)/s);
      if (!match) return null;
      table = JSON.parse(JSON.parse(match[1]));
      return { code: code.replace(match[1], PLACEHOLDER), map: null };
    },
    renderChunk(code) {
      if (!table || !code.includes(PLACEHOLDER)) return null;
      const pruned = pruneSymbols(table, code, keep);
      this.info?.(`${Object.keys(pruned.symbols).length} of ${Object.keys(table.symbols).length} SF Symbols kept`);
      return { code: code.replace(PLACEHOLDER, JSON.stringify(JSON.stringify(pruned))), map: null };
    },
  };
}
