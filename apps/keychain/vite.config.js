import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the web app manifest
// and icons to build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs). Only the kit
// components and SF Symbols the source names are kept (packages/kit/vite.js).
export default defineConfig(neocloudApp({
  name: 'Keychain', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte({ compilerOptions: { customElement: false } })],
}));
