import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the manifest and icons to
// build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs). `NOTEBOOKS_API_ORIGIN`
// proxies the dev server's /api to a deployed Notebooks.
export default defineConfig(neocloudApp({
  name: 'Notebooks', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  server: process.env.NOTEBOOKS_API_ORIGIN ? {
    proxy: { '/api': { target: process.env.NOTEBOOKS_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/notebooks' + path } },
  } : undefined,
}));
