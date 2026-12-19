import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { neocloudApp } from '@neocloud/pwa/vite';

// Vue renders the shell's elements (src/App.vue): told they are custom elements, it gives them properties and
// listens for their events (@select, @pop).
export default defineConfig(neocloudApp({
  name: 'Notes (Vue)', shortName: 'Vue Notes', icons: new URL('./app-icon/', import.meta.url),
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('nc-') || tag.startsWith('ui-') } } })],
}));
