import { defineConfig } from 'vite';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// No framework: the shell's elements made with the DOM (src/main.js).
export default defineConfig(neocloudApp({ name: 'Notes (Vanilla)', shortName: 'Vanilla Notes', icons: new URL('./app-icon/', import.meta.url), plugins: [kit()] }));
