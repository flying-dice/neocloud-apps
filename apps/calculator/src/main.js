import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Toast from 'framework7/components/toast';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/toast/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the module Calculator uses: the Toast that reports a failed key press.
// Page, Block Title, Button and Icon are styled by the core.
Framework7.use([Toast]);
Framework7.use(Framework7Svelte);
mount(App, { target: document.body });
