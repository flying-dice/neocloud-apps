import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte). `bun run build` writes one bundle with the web app manifest
// and icons to build/public/, which the deploy packages as the app's public/ (scripts/neoc2-stage.mjs).
export default defineConfig(neocloudApp({
  name: 'Skills', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  server: {
    // `SKILLS_API_ORIGIN=https://<server> bun run dev` answers /api from a NeoCloud server's Skills app.
    ...(process.env.SKILLS_API_ORIGIN && {
      proxy: { '/api': { target: process.env.SKILLS_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/skills' + path } },
    }),
  },
}));
