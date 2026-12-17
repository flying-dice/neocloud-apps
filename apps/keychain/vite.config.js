import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const sha256 = text => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    svelte(),
    {
      name: 'keychain-release',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Wait for the mount to have a trailing slash before the browser preloads relative assets.
          const tags = [];
          let entry = html.replace(/^ *<(?:script type="module"[^>]+><\/script|link rel="stylesheet"[^>]+)>/gm, tag => {
            tags.push(tag);
            return '';
          });
          if (tags.length !== 2) throw new Error('Expected the Keychain module and stylesheet');
          entry = entry.replace('</body>', `  <template id="keychain-assets">${tags.join('\n')}</template>
  <script>document.head.append(document.getElementById('keychain-assets').content);</script>
</body>`);
          // Only the window's own inline scripts may run: hash each into the content security policy.
          const scripts = [...entry.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => sha256(match[1]));
          const policy = `default-src 'self'; script-src 'self' ${scripts.join(' ')}; img-src 'self' data:; `
            + `style-src 'self' 'unsafe-inline'; font-src 'self' data:; form-action 'none'; object-src 'none'; base-uri 'none'`;
          return entry.replace('<meta charset="utf-8">', `<meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${policy}">`);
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
    outDir: 'app/public',
    emptyOutDir: true,
    target: 'es2022',
    // The engines NeoCloud supports, as in the launcher: Framework7's CSS ships as written (range media queries,
    // :is() and :has()) instead of being lowered for older browsers.
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    // NeoCloud's app source storage preserves UTF-8 assets. Inline the Framework7 Icons font into the build.
    assetsInlineLimit: file => file.endsWith('.woff2'),
  },
  server: {
    ...(process.env.KEYCHAIN_API_ORIGIN && {
      proxy: { '/api': { target: process.env.KEYCHAIN_API_ORIGIN,
        changeOrigin: true, rewrite: path => '/apps/keychain' + path } },
    }),
  },
});
