import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// The UI is @neocloud/kit (packages/kit): its exports are TypeScript source, which Vite compiles with the app.
// `neocloudApp` is the whole build: one bundle (a single script, its stylesheet and the kit's fonts) with the web app
// manifest and icons in build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs).
// Installable on its own, on the launcher's colours with its own icon (`bun run icons`): Add to Home Screen opens
// Assistants full screen. `kit` keeps only the kit components and SF Symbols the app uses (packages/kit/vite.js).
export default defineConfig(neocloudApp({
  name: 'Assistants', icons: new URL('./app-icon/', import.meta.url),
  plugins: [svelte({ compilerOptions: { customElement: false } }), kit()],
}));
