import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Preloader from 'framework7/components/preloader';
import Searchbar from 'framework7/components/searchbar';
import Toggle from 'framework7/components/toggle';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/chip/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/preloader/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/toggle/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Services uses: the description's Input, the menus' Popover, the busy
// Preloader, the search field's Searchbar and the Start Automatically Toggle. Chip, the state pill, needs only its styles.
// Page, Navbar, List, Block, Button, Link and Icon are styled by the core.
Framework7.use([Input, Popover, Preloader, Searchbar, Toggle]);
Framework7.use(Framework7Svelte);

// Safari leaves links and buttons out of the Tab order unless they set tabindex: keep the rows and actions reachable by
// Tab. A menu's items set their own (-1), so the arrow keys move between them.
const reachable = 'a[href]:not([tabindex]), button:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true });

mount(App, { target: document.body });
