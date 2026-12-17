import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popup from 'framework7/components/popup';
import Popover from 'framework7/components/popover';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/card/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/messages/css';
import 'framework7/components/popup/css';
import 'framework7/components/popover/css';
import 'framework7/components/preloader/css';
import 'framework7/components/skeleton/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Agents uses: the Remove and Discard alerts' Dialog, the fields' and the
// composer's resizable Input and the Info and registration sheet's Popup. The transcript's Messages and Card, Working…'s
// Preloader and the Skeleton styles need no module code. Page, Navbar, Toolbar, List, Block, Button, Link and Icon are
// styled by the core.
Framework7.use([Dialog, Input, Popup, Popover]);
Framework7.use(Framework7Svelte);

// Safari leaves links and buttons out of the Tab order unless they set tabindex: keep rows and bar items reachable by
// Tab. A control that sets its own (a disabled agent type's or bar link's -1) keeps it.
const reachable = 'a[href]:not([tabindex]), a[role="button"]:not([tabindex]), button:not([tabindex]), textarea:not([tabindex]), input:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
// Framework7 removes a re-enabled link's tabindex, so attribute changes count as well as new controls.
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });

mount(App, { target: document.body });
