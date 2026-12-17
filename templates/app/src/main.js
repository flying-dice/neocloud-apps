import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core: its router, View, Page, Navbar, List, Block, Button, Link and Preloader are all the starter
// uses. Add a component's module and stylesheet here when the app needs one, for example a Searchbar:
//   import Input from 'framework7/components/input';
//   import 'framework7/components/input/css';
//   import Searchbar from 'framework7/components/searchbar';
//   import 'framework7/components/searchbar/css';
//   Framework7.use([Input, Searchbar]);
Framework7.use(Framework7Svelte);

// Safari's default keyboard setting leaves links, buttons and checkboxes out of the Tab order unless they set tabindex.
// Keep the rows, the back link and any later controls reachable by Tab. A disabled button or checkbox stays out of it.
// Framework7 gives a disabled Link tabindex -1 and removes it again when the link is enabled, so a removed tabindex is
// put back too.
const reachable = 'a[href]:not([tabindex]), button:not([tabindex]), input[type="checkbox"]:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder)
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });

mount(App, { target: document.body });
