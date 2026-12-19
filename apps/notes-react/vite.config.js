import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

// React renders the shell's elements (src/App.jsx); React 19 gives custom elements properties and listens for their
// events (onselect listens for `select`).
export default defineConfig(neocloudApp({
  name: 'Notes (React)', shortName: 'React Notes', icons: new URL('./app-icon/', import.meta.url),
  plugins: [kit(), react()],
}));
