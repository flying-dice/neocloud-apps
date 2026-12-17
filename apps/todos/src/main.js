import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Calendar from 'framework7/components/calendar';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Toggle from 'framework7/components/toggle';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/calendar/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/skeleton/css';
import 'framework7/components/toggle/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Todos uses: Due Day's inline Calendar, the Delete List alert's Dialog, the
// fields' Input, the list and colour menus' Popover, the Due Day and New List sheets' Popup and Flagged's Toggle. The
// Skeleton styles need no module code. Page, Navbar, Toolbar, List, Block, Button, Link and Icon are styled by the core.
Framework7.use([Calendar, Dialog, Input, Popover, Popup, Toggle]);
Framework7.use(Framework7Svelte);

// Safari leaves links and buttons out of the Tab order unless they set tabindex: keep rows and bar items reachable by
// Tab. A menu's items set their own (-1), so the arrow keys move between them.
const reachable = 'a[href]:not([tabindex]), a[role="button"]:not([tabindex]), button:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true });

mount(App, { target: document.body });
