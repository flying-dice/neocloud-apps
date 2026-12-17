import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** The package directory a bundled module belongs to: the one under its last node_modules segment, or undefined for the
 *  app's own modules. A nested copy (dom7/node_modules/ssr-window) is a package of its own. */
const packageDirectory = id => id.replaceAll('\\', '/').match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];

const modules = fileURLToPath(new URL('./node_modules/', import.meta.url)).replaceAll('\\', '/');
const manifest = JSON.parse(await readFile(new URL('./app/neocloud.json', import.meta.url), 'utf8'));

export default defineConfig({
  base: './',
  // Everything the page loads comes from the build.
  publicDir: false,
  plugins: [
    svelte(),
    {
      name: 'neocloud-release',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // The browser must not resolve (or preload) the module and stylesheet until index.html's first script has
          // pointed <base> at the mount, so they wait inert in a template that a second inline script appends.
          const tags = [];
          const page = html.replace(/^ *<(?:script type="module"[^>]+><\/script|link rel="stylesheet"[^>]+)>\n?/gm, tag => {
            tags.push(tag.trim());
            return '';
          });
          if (tags.length !== 2 || !page.includes('</body>')) throw new Error('Expected one module and one stylesheet');
          return page.replace('</body>', `  <template id="app-assets">${tags.join('\n')}</template>
  <script>document.head.append(document.getElementById("app-assets").content);</script>
</body>`);
        },
      },
      async generateBundle(_, bundle) {
        // The notices name every package whose code the bundle carries, with its version and licence text. Framework7's
        // CSS is always in the bundle, and the Framework7 Icons font is whenever the stylesheet declares its @font-face.
        // Tree-shaken modules contribute no code.
        const packages = new Set([modules + 'framework7']);
        const declaresIcons = Object.values(bundle).some(file => file.type === 'asset' && file.fileName.endsWith('.css')
          && /@font-face\s*\{[^}]*font-family:\s*["']?Framework7 Icons/.test(String(file.source)));
        if (declaresIcons) packages.add(modules + 'framework7-icons');
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk') continue;
          for (const [id, module] of Object.entries(chunk.modules)) {
            const directory = module.renderedLength > 0 && packageDirectory(id);
            if (directory) packages.add(directory);
          }
        }
        const notices = await Promise.all([...packages].map(async directory => {
          const { name, version, license } = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
          const file = (await readdir(directory)).find(entry => /^(licen[cs]e|copying)(-[a-z]+)?(\.(md|txt))?$/i.test(entry));
          if (!file) throw new Error(`No licence file in ${directory}`);
          return { name, version, text: `${name} ${version} (${license})\n\n${await readFile(join(directory, file), 'utf8')}` };
        }));
        notices.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, undefined, { numeric: true }));
        this.emitFile({ type: 'asset', fileName: 'notices.txt',
          source: notices.map(notice => notice.text.trim().replace(/[ \t]+$/gm, '')).join('\n\n') + '\n' });
      },
    },
  ],
  build: {
    // Ignored by Git: packaging ships it as the app's public/ (scripts/package_release.py).
    outDir: 'app/public',
    emptyOutDir: true,
    target: 'es2022',
    // Keep the local icon font in the stylesheet for NeoCloud’s UTF-8 app storage.
    assetsInlineLimit: file => file.endsWith('.woff2'),
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    // The slashless-mount loader above expects exactly one module and one stylesheet.
    rolldownOptions: { output: { codeSplitting: false } },
  },
  server: {
    // npm run dev serves the page alone. Point APP_API_ORIGIN at a node running the app (for example
    // https://vos-dev.beluga-sirius.ts.net:8444) to answer its api/ requests there.
    ...(process.env.APP_API_ORIGIN && {
      proxy: { '/api': { target: process.env.APP_API_ORIGIN, changeOrigin: true, rewrite: path => `/apps/${manifest.app}${path}` } },
    }),
  },
});
