import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the web app manifest and
// icons to build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs). `PAGES_API_ORIGIN`
// sends the dev server's /api to a running Pages.
export default defineConfig(neocloudApp({
  name: 'Pages', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  server: process.env.PAGES_API_ORIGIN ? {
    proxy: { '/api': { target: process.env.PAGES_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/pages' + path } },
  } : undefined,
}));
