import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Checkbox from 'framework7/components/checkbox';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Searchbar from 'framework7/components/searchbar';
import Toast from 'framework7/components/toast';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/checkbox/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/toast/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Notebooks uses: the Markdown tasks' Checkbox, the alerts' Dialog and
// its field, the menus' Popover, Go to Note's Popup, the search fields' Searchbar and the Toast. Page, Navbar, List,
// Block, Segmented, Button, Link and Icon are styled by the core.
Framework7.use([Checkbox, Dialog, Input, Popover, Popup, Searchbar, Toast]);
Framework7.use(Framework7Svelte);

// Safari leaves links and buttons out of the Tab order unless they set tabindex: keep the controls, including those in
// rendered Markdown, reachable by Tab. A menu's items set their own (-1), so the arrow keys move between them.
const reachable = 'a[href]:not([tabindex]), button:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true });

mount(App, { target: document.body });
