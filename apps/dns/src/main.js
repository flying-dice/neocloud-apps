import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popup from 'framework7/components/popup';
import Searchbar from 'framework7/components/searchbar';
import Skeleton from 'framework7/components/skeleton';
import Toggle from 'framework7/components/toggle';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/popup/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/skeleton/css';
import 'framework7/components/toggle/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules DNS uses: the Discard question's Dialog, the fields' Input, the Add sheet's
// Popup, the Names search field's Searchbar, the first read's Skeleton and the switches' Toggle. Page, Navbar, List,
// Block, Button, Link and Icon are styled by the core.
Framework7.use([Dialog, Input, Popup, Searchbar, Skeleton, Toggle]);
Framework7.use(Framework7Svelte);

// Safari's default keyboard setting leaves links, buttons and checkboxes out of the Tab order unless they set tabindex:
// keep the rows, the actions and the switches' checkboxes reachable by Tab. A disabled checkbox or button stays out of it
// all the same. Framework7 gives a disabled Link -1 and removes it when the link is enabled again, so a removed tabindex
// is put back too.
const reachable = 'a[href]:not([tabindex]), button:not([tabindex]), input[type="checkbox"]:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder)
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });

mount(App, { target: document.body });
