#!/usr/bin/env bun
// An app's home-screen icons, as the launcher's own: the launcher's wallpaper (apps/desktop/src/style.css) with the
// app's glyph in white on it, soft-shadowed like the Apps icon's tiles. Run in an app's folder with a Framework7 Icons
// glyph name; writes app-icon/icon-180.png (iOS), icon-192.png and icon-512.png (the manifest's, full bleed so the
// system can round or mask them), which the pwa() Vite plugin (vite.js) ships.
//
//   bun ../../packages/pwa/app-icon.mjs chat_bubble_2_fill        (the app's "icons" script)
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const glyph = process.argv[2];
if (!glyph) { console.error('Give a Framework7 Icons glyph name, such as chat_bubble_2_fill.'); process.exit(1); }

const require = createRequire(import.meta.url);
const font = readFileSync(join(require.resolve('framework7-icons/package.json'), '..', 'fonts', 'Framework7Icons-Regular.woff2')).toString('base64');
// The launcher's wallpaper, as its stylesheet draws it.
const WALLPAPER = `radial-gradient(120% 90% at 15% 10%, #6d5dfc 0%, transparent 55%),
  radial-gradient(90% 80% at 85% 20%, #ff7ac6 0%, transparent 55%),
  radial-gradient(120% 100% at 60% 100%, #ffb057 0%, transparent 60%), #2a1f5c`;

const out = join(process.cwd(), 'app-icon');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>
    @font-face { font-family: F7; src: url(data:font/woff2;base64,${font}); }
    html, body { margin: 0; width: ${size}px; height: ${size}px; }
    body { display: grid; place-items: center; overflow: hidden; position: relative; background: #2a1f5c; }
    /* The wallpaper, softened as the Apps icon's is: blurred past the edges so its colours blend without spots. */
    body::before { content: ''; position: absolute; inset: -15%; background: ${WALLPAPER}; filter: blur(${size * 0.07}px); }
    i { position: relative; }
    i { font: normal ${Math.round(size * 0.5)}px/1 F7; color: #fff; font-feature-settings: "liga";
      filter: drop-shadow(0 ${size * 0.02}px ${size * 0.04}px rgb(0 0 0 / 0.22)); }
  </style><i>${glyph}</i>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, `icon-${size}.png`) });
  await page.close();
}
await browser.close();
console.log(`Wrote ${out}/icon-{180,192,512}.png (${glyph})`);
