import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Toast from 'framework7/components/toast';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/dialog/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/preloader/css';
import 'framework7/components/toast/css';
import '@xterm/xterm/css/xterm.css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Terminal uses: the two confirmations' Dialog, the More menu's Popover, the
// Session sheet's Popup and the notices' Toast. The Starting spinner's Preloader needs only its styles. Page, Navbar, List,
// Block, Button, Link and Icon are styled by the core. xterm still draws the terminal itself.
Framework7.use([Dialog, Popover, Popup, Toast]);
Framework7.use(Framework7Svelte);

// Safari and macOS WebKit leave links and buttons out of the Tab order unless they set tabindex: keep the bar items, the
// state bar's action and the touch keys reachable by Tab. A control that sets its own (a menu item's or a disabled
// control's -1, xterm's input while no shell runs) keeps it. Framework7 removes a re-enabled link's tabindex, so
// attribute changes count as well as new controls.
const reachable = 'a[href]:not([tabindex]), a[role="button"]:not([tabindex]), button:not([tabindex]):not(:disabled)';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
mount(App, { target: document.body });
keepInTabOrder();
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });
