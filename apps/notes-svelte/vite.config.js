import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// Svelte renders the shell's elements (src/App.svelte); Svelte gives them properties and listens for their events.
export default defineConfig(neocloudApp({
  name: 'Notes (Svelte)', shortName: 'Svelte Notes', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), svelte()],
}));
