import { mount } from 'svelte';
import './style.css';
import App from './App.svelte';

// The launcher's own shell, no UI framework: Svelte, its styles and the Framework7 Icons font (style.css).
mount(App, { target: document.body });

// Safari can still start a pinch in a browser tab despite user-scalable=no: cancel it, so nothing zooms.
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, event => event.preventDefault(), { passive: false });
