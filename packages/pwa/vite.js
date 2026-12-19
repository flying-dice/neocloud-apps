// The Vite plugin that makes an app installable, for any framework (Svelte, React, Vue or none):
//
//   import { pwa } from '@neocloud/pwa/vite';
//   plugins: [react(), pwa({ name: 'Mail', icons: new URL('./app-icon/', import.meta.url) })]
//
// The app's index.html needs only its <title> and its script: the plugin writes the rest of the <head> (pageHead and
// webAppHead), serves the manifest and icons in development and emits them with the build. `icons` is a folder holding
// icon-180.png, icon-192.png and icon-512.png, made by `bun ../../packages/pwa/app-icon.mjs <glyph>` in the app's folder.
import { readFile } from 'node:fs/promises';
import { ICONS, pageHead, webAppHead, webAppManifest } from './index.js';

export function pwa({ name, shortName = name, color, background, icons }) {
  const manifest = JSON.stringify(webAppManifest({ name, shortName, color, background }), null, 2) + '\n';
  const icon = file => readFile(new URL(file, icons));
  return {
    name: 'neocloud-pwa',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html
        .replace(/<head>/, '<head>' + pageHead())
        .replace('</head>', webAppHead({ shortName }) + '</head>'),
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = request.url.split('?')[0];
        if (path.endsWith('/manifest.json')) {
          response.setHeader('Content-Type', 'application/manifest+json');
          return response.end(manifest);
        }
        const file = ICONS.find(file => path.endsWith('/icons/' + file));
        if (!file) return next();
        response.setHeader('Content-Type', 'image/png');
        response.end(await icon(file));
      });
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source: manifest });
      for (const file of ICONS) this.emitFile({ type: 'asset', fileName: 'icons/' + file, source: await icon(file) });
    },
  };
}

/**
 * A NeoCloud app's whole Vite config: the framework's plugins, then pwa(), and the build every app shares (one
 * script and its stylesheet in build/public/ with relative paths, which the deploy packages as the app's public/).
 *
 *   export default neocloudApp({ name: 'Mail', icons: new URL('./app-icon/', import.meta.url), plugins: [react()] });
 *
 * Anything else given is passed to Vite as it is (`build` is merged into the shared one).
 */
export function neocloudApp({ name, shortName, color, background, icons, plugins = [], build = {}, ...config }) {
  return {
    base: './',
    publicDir: false,
    ...config,
    plugins: [...plugins, pwa({ name, shortName, color, background, icons })],
    build: {
      outDir: 'build/public',
      emptyOutDir: true,
      target: 'es2022',
      chunkSizeWarningLimit: 2000,
      rolldownOptions: { output: { codeSplitting: false } },
      ...build,
    },
  };
}
