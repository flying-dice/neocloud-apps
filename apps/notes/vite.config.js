import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the web app manifest and
// icons to build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs). `kit()` keeps only
// the kit components and SF Symbols the source names. NOTES_API_ORIGIN proxies the dev server's API to a NeoCloud server.
export default defineConfig(neocloudApp({
  name: 'Notes', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  server: {
    ...(process.env.NOTES_API_ORIGIN && {
      proxy: { '/api': { target: process.env.NOTES_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/notes' + path } },
    }),
  },
}));
