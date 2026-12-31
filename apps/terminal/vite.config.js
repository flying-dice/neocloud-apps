import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte); xterm draws each session's output. `neocloudApp` is the whole
// build: one bundle in build/public/ with the manifest, icons and page head, which the deploy packages as the app's
// public/; `kit` keeps only the kit's components and SF Symbols the source names. `TERMINAL_API_ORIGIN` proxies the dev
// server's API to a NeoCloud server.
export default defineConfig(neocloudApp({
  name: 'Terminal', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
  server: {
    ...(process.env.TERMINAL_API_ORIGIN && {
      proxy: { '/api': { target: process.env.TERMINAL_API_ORIGIN, changeOrigin: true, rewrite: path => '/apps/terminal' + path } },
    }),
  },
}));
