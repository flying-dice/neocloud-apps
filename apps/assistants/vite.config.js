import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { pwa } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// The UI is @neocloud/kit (packages/kit): its exports are TypeScript source, which Vite compiles with the app.
// `bun run build` writes one bundle (a single script, its stylesheet and the kit's fonts) with the web app manifest
// and icons to build/public/, which the deploy packages as the app's public/ (scripts/deploy.mjs).
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    svelte({ compilerOptions: { customElement: false } }),
    // Installable on its own, on the launcher's colours with its own icon (`bun run icons`): Add to Home Screen opens Assistants full screen, with its own icon.
    // Only the kit components and SF Symbols the app uses (packages/kit/vite.js).
    kit(),
    pwa({ name: 'Assistants', icons: new URL('./app-icon/', import.meta.url) }),
  ],
  build: {
    outDir: 'build/public',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
