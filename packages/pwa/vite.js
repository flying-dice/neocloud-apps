// The Vite plugin that makes an app installable, for any framework (Svelte, React, Vue or none):
//
//   import { pwa } from '@neocloud/pwa/vite';
//   plugins: [react(), pwa({ name: 'Mail', icons: new URL('./app-icon/', import.meta.url) })]
//
// The app's index.html needs only its <title> and its script: the plugin writes the rest of the <head> (pageHead and
// webAppHead), serves the manifest and icons in development and emits them with the build. `icons` is a folder holding
// icon-180.png, icon-192.png and icon-512.png, made by `bun ../../packages/pwa/app-icon.mjs <glyph>` in the app's folder.
//
// The build also writes sw.js, a service worker that keeps the build's hashed files (assets/*-<hash>.*) once fetched,
// and has the page register it. A hashed file never changes under its name, so the cached copy is always right, and a
// launch after the first loads the script, stylesheet and fonts from the device. The page, the manifest and the API
// always go to the network, so a deploy is picked up on the next launch: its new page names new files, and its sw.js
// (which lists the build's files) replaces the old worker, which drops the files the build no longer has.
import { readFile } from 'node:fs/promises';
import { ICONS, pageHead, webAppHead, webAppManifest } from './index.js';

export function pwa({ name, shortName = name, color, background, icons }) {
  const manifest = JSON.stringify(webAppManifest({ name, shortName, color, background }), null, 2) + '\n';
  const icon = file => readFile(new URL(file, icons));
  let assetsDir = 'assets';
  return {
    name: 'neocloud-pwa',
    configResolved(config) { assetsDir = config.build.assetsDir; },
    transformIndexHtml: {
      order: 'pre',
      handler: (html, context) => html
        .replace(/<head>/, '<head>' + pageHead())
        .replace('</head>', webAppHead({ shortName }) + (context.server ? '' : REGISTER) + '</head>'),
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
    async generateBundle(options, bundle) {
      const hashed = Object.keys(bundle).filter(file => file.startsWith(assetsDir + '/')).sort();
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorker(assetsDir, hashed) });
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source: manifest });
      for (const file of ICONS) this.emitFile({ type: 'asset', fileName: 'icons/' + file, source: await icon(file) });
    },
  };
}

// The first releases with CSS light-dark(); see neocloudApp().
const CSS_TARGET = ['chrome123', 'edge123', 'firefox120', 'safari17.5'];

const REGISTER = `<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));</script>`;

/** The service worker: the build's hashed files from the cache, once fetched; everything else from the network. */
function serviceWorker(assetsDir, files) {
  return `// Written by @neocloud/pwa (packages/pwa/vite.js) for this build.
const FILES = ${JSON.stringify(files)};
const HASHED = new URL('${assetsDir}/', self.registration.scope).href;
const CACHE = 'neocloud-assets ' + self.registration.scope;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keep = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
  const cache = await caches.open(CACHE);
  for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(HASHED)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  }));
});
`;
}

/**
 * A NeoCloud app's whole Vite config: the framework's plugins, then pwa(), and the build every app shares (one
 * script and its stylesheet in build/public/ with relative paths, which the deploy packages as the app's public/).
 *
 *   export default neocloudApp({ name: 'Mail', icons: new URL('./app-icon/', import.meta.url), plugins: [react()] });
 *
 * Anything else given is passed to Vite as it is (`build` is merged into the shared one).
 *
 * The stylesheet targets the browsers that have CSS light-dark(), which every browser NeoCloud supports has, so the
 * build keeps light-dark() as written. Vite's default CSS target follows `target` (es2022), which makes lightningcss
 * lower light-dark() to variables that only a `color-scheme` declaration defines, and the colour is dropped.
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
      cssTarget: CSS_TARGET,
      chunkSizeWarningLimit: 2000,
      rolldownOptions: { output: { codeSplitting: false } },
      ...build,
    },
  };
}
