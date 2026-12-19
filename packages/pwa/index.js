// What makes a NeoCloud app installable on its own (Add to Home Screen on iPhone and iPad, Install on desktop), written
// once for every app whatever it is built with: the web app manifest, its icons, the page's home-screen tags and the
// page boilerplate every app's index.html needs. The Vite plugin (./vite.js) applies all of it; these builders are for
// pages made another way (apps/pwadebug's install variants).
//
// No apple-mobile-web-app-status-bar-style (the default): the page starts below the status bar and iOS paints the strip
// above it in the colour of the app's bar, which the shell's window keeps theme-color, the page background and its edge
// strips in step with (@neocloud/uikit's ui-window). With black-translucent the page runs up under the status bar, but
// iOS 27 lays its own fade over the top of it, blurring the page's bar buttons, which a web app can't put above it.
// Measured with apps/pwadebug (its README's Findings). iOS keeps the value a page had when it was added to the Home
// Screen, so an installed app picks a change up only when it is added again.

/** The icons every app ships, made by app-icon.mjs: 180 for the iOS home screen, 192 and 512 for the manifest. */
export const ICONS = ['icon-180.png', 'icon-192.png', 'icon-512.png'];

/** The launcher's colour (its wallpaper's base), so every installed app opens on the same ground as the launcher. */
export const LAUNCHER = '#2a1f5c';

/** The web app manifest. `icons` is the icons folder relative to the manifest; start and scope are the app's folder. */
export function webAppManifest({ name, shortName = name, color = LAUNCHER, background = LAUNCHER, start = './', scope = './', icons = './icons/' }) {
  return {
    name, short_name: shortName, start_url: start, scope, display: 'standalone',
    background_color: background, theme_color: color,
    icons: [
      { src: icons + 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: icons + 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  };
}

/** The page's install tags, for its <head>. Paths are relative to the page. */
export function webAppHead({ shortName, manifest = './manifest.json', icons = './icons/' }) {
  return `
  <link rel="manifest" href="${manifest}">
  <link rel="apple-touch-icon" sizes="180x180" href="${icons}icon-180.png">
  <link rel="icon" type="image/png" sizes="192x192" href="${icons}icon-192.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${shortName}">
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#000000">
`;
}

/**
 * The start of every app page's <head>: an app's screen, not a document (no zoom, drawn to the screen's edges), in
 * the system's light or dark, on its own ground before the app arrives (no white flash in dark mode), and served
 * at /apps/<id> with or without the trailing slash (the app's files resolve against the folder).
 */
export function pageHead() {
  return `
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <style>html { background: #fff; } @media (prefers-color-scheme: dark) { html { background: #000; } }</style>
  <script>if (/^\\/apps\\/[^/]+$/.test(location.pathname)) history.replaceState(null, '', location.pathname + '/' + location.search + location.hash);</script>
`;
}
