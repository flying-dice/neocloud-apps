import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the web app manifest and
// icons to build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs). Only the kit
// components and SF Symbols the app names are kept (packages/kit/vite.js).
export default defineConfig(neocloudApp({
  name: 'Containers', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  // `CONTAINERS_API_ORIGIN=https://<server> bun run dev` answers the API from a NeoCloud server.
  server: {
    ...(process.env.CONTAINERS_API_ORIGIN && {
      proxy: { '/api': { target: process.env.CONTAINERS_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/containers' + path } },
    }),
  },
}));
