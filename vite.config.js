import { readdir, readFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const ASSETS = '<!-- launcher assets: the build keeps them inert until their URLs can resolve against the mount (vite.config.js) -->';

export default defineConfig({
  base: './',
  // The Home Screen artwork and web app manifest, served beside the page.
  publicDir: 'public',
  plugins: [
    svelte(),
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
      async generateBundle() {
        const kit = './node_modules/uikit-lit/';
        const manifest = JSON.parse(await read('./package.json'));
        const fonts = (await readdir(new URL(kit + 'src/assets/fonts/', import.meta.url)))
          .filter(name => name.startsWith('OFL-')).sort();
        const files = [
          kit + 'THIRD_PARTY_NOTICES.md',
          ...fonts.map(name => kit + 'src/assets/fonts/' + name),
          ...['lit', 'lit-html', 'lit-element', '@lit/reactive-element', '@lit/context'].map(name => './node_modules/' + name + '/LICENSE'),
          './node_modules/kiwi.js/COPYING.txt',
          './node_modules/svelte/LICENSE.md',
        ];
        const texts = await Promise.all(files.map(async file => file.split('/').slice(2).join('/') + '\n\n' + await read(file)));
        this.emitFile({ type: 'asset', fileName: 'notices.txt',
          source: ['Fleet uikit-lit (MIT)\nSource: ' + manifest.devDependencies['uikit-lit'], ...texts,
            'The Apps launcher uses glyphs from @phosphor-icons/core 2.1.1 under the Phosphor Icons license above.']
            .map(text => text.trim().replace(/[ \t]+$/gm, '')).join('\n\n') + '\n' });
      },
    },
  ],
  build: {
    outDir: 'app/public',
    emptyOutDir: true,
    target: 'es2022',
    // Keep light-dark() native so each element resolves Kit tokens in its own color-scheme.
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    // NeoCloud's app source storage preserves UTF-8 assets. Inline the Kit's binary font files into the build.
    assetsInlineLimit: file => file.endsWith('.woff2'),
    rolldownOptions: { output: { codeSplitting: false } },
  },
  server: {
    // Vite 8.4.0's defaults (a set deny list replaces them), plus retired/, which is never served (retired/README.md).
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/retired/**'] },
    ...(process.env.APPS_API_ORIGIN && {
      proxy: { '/api': { target: process.env.APPS_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/apps' + path } },
    }),
  },
});
