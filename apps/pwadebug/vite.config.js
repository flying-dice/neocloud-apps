import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { pwa } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';
import { variants } from './variants/plugin.js';

// The reference configuration: the install configuration every app gets, @neocloud/pwa's pwa() (which neocloudApp()
// wraps), with nothing of its own, so installing PWA Debug checks what apps ship. The install variants (variants/) are built
// alongside, each from the same tooling with one change. `bun run build` writes build/public/, which the deploy
// packages as the app's public/ (scripts/neoc2-stage.mjs).
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    svelte({ compilerOptions: { customElement: false } }),
    // Only the kit components and SF Symbols the app uses (packages/kit/vite.js).
    kit(),
    pwa({ name: 'PWA Debug', icons: new URL('./app-icon/', import.meta.url) }),
    variants(),
  ],
  build: {
    outDir: 'build/public',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
