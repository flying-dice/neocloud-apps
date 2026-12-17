import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Searchbar from 'framework7/components/searchbar';
import Toast from 'framework7/components/toast';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/preloader/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/skeleton/css';
import 'framework7/components/toast/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Telemetry uses: Render Error's alert (Dialog), the Show and Written By
// pickers and the searches' fields (Input), the log and trace searches (Searchbar) and the Copied notice (Toast). The spinners' Preloader and the loading rows' Skeleton need only their
// styles. Page, Navbar, List, Block, Button, Link and Icon are styled by the core.
Framework7.use([Dialog, Input, Searchbar, Toast]);
Framework7.use(Framework7Svelte);

// Safari and macOS WebKit leave links, buttons and native fields out of the Tab order unless they set tabindex: keep the
// bar items, rows, pickers and search fields reachable by Tab. A control that sets its own (-1 while disabled) keeps it.
// Framework7 removes a re-enabled link's tabindex, so attribute changes count as well as new controls.
const reachable = 'a[href]:not([tabindex]), a[role="button"]:not([tabindex]), button:not([tabindex]):not(:disabled), '
  + 'select:not([tabindex]):not(:disabled), input:not([type="hidden"]):not([tabindex]):not(:disabled)';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
// A link drawn as a button presses with Space, as a button does.
document.addEventListener('keydown', event => {
  const control = event.target.closest?.('a[role="button"]');
  if (event.key !== ' ' || !control || event.repeat) return;
  event.preventDefault();
  control.click();
});
mount(App, { target: document.body });
keepInTabOrder();
new MutationObserver(keepInTabOrder).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex', 'disabled'] });
