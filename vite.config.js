import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const ASSETS = '<!-- launcher assets: the build keeps them inert until their URLs can resolve against the mount (vite.config.js) -->';
// The Home Screen artwork and web app manifest stay at their Git paths in app/public/, which also keeps the retired kit
// bundle (README: Building the UI). Only these files are copied into the build or served beside the page.
const ARTWORK = ['manifest.json', 'icons/apps-180.png', 'icons/apps-192.png', 'icons/apps-512.png'];
const artwork = name => readFile(new URL('./app/public/' + name, import.meta.url));

export default defineConfig({
  base: './',
  // Nothing is copied wholesale into the build: app/public/ holds the retired bundle.
  publicDir: false,
  plugins: [
    svelte(),
    {
      name: 'launcher-artwork',
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const name = request.url.split('?')[0].slice(1);
          if (!ARTWORK.includes(name)) return next();
          response.setHeader('Content-Type', name.endsWith('.png') ? 'image/png' : 'application/manifest+json');
          response.end(await artwork(name));
        });
      },
      async generateBundle() {
        for (const fileName of ARTWORK) this.emitFile({ type: 'asset', fileName, source: await artwork(fileName) });
      },
    },
    {
      name: 'launcher-release',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // NeoCloud serves the page at /apps/apps as well as /apps/apps/. The browser must not resolve (or speculatively
          // preload) the bundle until index.html's first script has pointed <base> at the mount. The stylesheet waits
          // inert in a template; an inline module imports the code, so loading the page still waits for it.
          let module, stylesheet;
          const page = html
            .replace(/^ *<script type="module" crossorigin src="([^"]+)"><\/script>\n?/m, (_, src) => { module = src; return ''; })
            .replace(/^ *(<link rel="stylesheet"[^>]+>)\n?/m, (_, tag) => { stylesheet = tag; return ''; });
          if (!module || !stylesheet || !page.includes(ASSETS) || !page.includes('</body>')) {
            throw new Error('Expected the launcher module, stylesheet and asset marker');
          }
          return page
            .replace(ASSETS, `<template id="launcher-style">${stylesheet}</template>
  <script>document.head.append(document.getElementById("launcher-style").content);</script>`)
            .replace('</body>', `  <script type="module">import ${JSON.stringify(module)};</script>
</body>`);
        },
      },
      async generateBundle(_, bundle) {
        // The notices name every package whose code the bundle carries, with its licence text. Framework7's CSS and the
        // Framework7 Icons font are always in it. A module belongs to the package directory after its last node_modules/,
        // so a nested copy (dom7's own ssr-window) is a package of its own, with its own version and licence.
        const packages = new Set(['framework7', 'framework7-icons']
          .map(name => fileURLToPath(new URL('./node_modules/' + name, import.meta.url))));
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk') continue;
          for (const [id, module] of Object.entries(chunk.modules)) {
            const directory = module.renderedLength > 0 && id.match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
            if (directory) packages.add(directory);
          }
        }
        const notices = new Map(await Promise.all([...packages].map(async directory => {
          const { name, version, license } = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
          const file = (await readdir(directory)).find(entry => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(entry));
          if (!file) throw new Error(`No licence file in ${directory}`);
          const heading = `${name} ${version} (${license})`;
          return [heading, `${heading}\n\n${await readFile(join(directory, file), 'utf8')}`];
        })));
        this.emitFile({ type: 'asset', fileName: 'notices.txt',
          source: [...notices.keys()].sort().map(heading => notices.get(heading).trim().replace(/[ \t]+$/gm, '')).join('\n\n') + '\n' });
      },
    },
  ],
  build: {
    // A clean staging directory, ignored by Git. Packaging ships it as the app's public/ (scripts/package_release.py).
    outDir: 'build/public',
    emptyOutDir: true,
    target: 'es2022',
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    // NeoCloud's app source storage preserves UTF-8 assets. Inline the Framework7 Icons font into the build.
    assetsInlineLimit: file => file.endsWith('.woff2'),
    rolldownOptions: { output: { codeSplitting: false } },
  },
  server: {
    // Vite 8.4.0's defaults (a set deny list replaces them), plus the retired kit bundle, which is never served.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/app/public/uikit*'] },
    ...(process.env.APPS_API_ORIGIN && {
      proxy: { '/api': { target: process.env.APPS_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/apps' + path } },
    }),
  },
});
