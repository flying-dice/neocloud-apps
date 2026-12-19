import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Popover from 'framework7/components/popover';
import Searchbar from 'framework7/components/searchbar';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/popover/css';
import 'framework7/components/searchbar/css';
import './controls.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules the launcher uses: Search's Searchbar and the window menu's Popover.
// List, Segmented, Button and Icon are styled by the core.
Framework7.use([Popover, Searchbar]);
Framework7.use(Framework7Svelte);
mount(App, { target: document.body });

// Safari can still start a pinch in a browser tab despite user-scalable=no: cancel it, so nothing zooms.
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, event => event.preventDefault(), { passive: false });
