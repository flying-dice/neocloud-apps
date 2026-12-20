import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** The package directory a bundled module belongs to: the one under its last node_modules segment, or undefined for the
 *  app's own modules. A nested copy (dom7/node_modules/ssr-window) is its own package. */
const packageDirectory = id => id.replaceAll('\\', '/').match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    svelte(),
    {
      name: 'dns-release-notices',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Wait for the mount to have a trailing slash before the browser preloads relative assets.
          const tags = [];
          const entry = html.replace(/^ *<(?:script type="module"[^>]+><\/script|link rel="stylesheet"[^>]+)>/gm, tag => {
            tags.push(tag);
            return '';
          });
          if (tags.length !== 2) throw new Error('Expected the DNS module and stylesheet');
          const page = entry.replace('</body>', `  <template id="dns-assets">${tags.join('\n')}</template>
  <script>document.head.append(document.getElementById('dns-assets').content);</script>
</body>`);
          // Allow only the page's own inline scripts, by hash, and same-origin assets. Framework7 writes its theme
          // colours into one <style> element, and the Framework7 Icons font is inlined as a data: URL.
          const hashes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)]
            .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
          const policy = `default-src 'self'; script-src 'self' ${hashes.join(' ')}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; `
            + "font-src 'self' data:; form-action 'self'; object-src 'none'; base-uri 'none'";
          return page.replace('<meta name="referrer"', `<meta http-equiv="Content-Security-Policy" content="${policy}">\n  <meta name="referrer"`);
        },
      },
      async generateBundle(_, bundle) {
        // The notices name every package whose code the bundle carries, with its version and licence text. A module
        // belongs to the package directory of its last node_modules segment, so a nested copy (dom7's own ssr-window)
        // is listed with its own version. Framework7's CSS and the Framework7 Icons font are always in the bundle.
        const modules = fileURLToPath(new URL('./node_modules/', import.meta.url)).replaceAll('\\', '/');
        const packages = new Set([modules + 'framework7', modules + 'framework7-icons']);
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk') continue;
          for (const [id, module] of Object.entries(chunk.modules)) {
            // Tree-shaken modules contribute no code.
            if (!(module.renderedLength > 0)) continue;
            const directory = packageDirectory(id);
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
    outDir: 'app/public',
    emptyOutDir: true,
    target: 'es2022',
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    // NeoCloud's app source storage preserves UTF-8 assets. Inline the Framework7 Icons font into the build.
    assetsInlineLimit: file => file.endsWith('.woff2'),
    // The slashless-mount loader in transformIndexHtml expects exactly one entry module and one stylesheet, so code
    // splitting stays off.
    rolldownOptions: { output: { codeSplitting: false } },
  },
  server: {
    ...(process.env.DNS_API_ORIGIN && {
      proxy: { '/api': { target: process.env.DNS_API_ORIGIN,
        changeOrigin: true, rewrite: path => '/apps/dns' + path } },
    }),
  },
});
