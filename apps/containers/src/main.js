import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Preloader from 'framework7/components/preloader';
import Searchbar from 'framework7/components/searchbar';
import Skeleton from 'framework7/components/skeleton';
import Toggle from 'framework7/components/toggle';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/chip/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/preloader/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/skeleton/css';
import 'framework7/components/toggle/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Containers uses: the Discard and Remove questions' Dialog, the forms'
// Input, the More and Restart Policy menus' Popover, the New Container, Choose Docker and recipe Popups, the busy
// Preloader, Find a container's Searchbar, the first read's Skeleton and the run switches' Toggles. Chip, the state pill,
// needs only its styles. Page, Navbar, List, Block, Button, Segmented, Link and Icon are styled by the core.
Framework7.use([Dialog, Input, Popover, Popup, Preloader, Searchbar, Skeleton, Toggle]);
Framework7.use(Framework7Svelte);

// Safari's default keyboard setting leaves links, buttons and checkboxes out of the Tab order unless they set tabindex:
// keep the rows, the actions and the toggles' checkboxes reachable by Tab. A disabled control stays out of it all the
// same. A menu's items set their own (-1), so the arrow keys move between them. Framework7 gives a disabled Link -1 and
// removes it when the link is enabled again, so a removed tabindex is put back too.
const reachable = 'a[href]:not([tabindex]), button:not([tabindex]), input[type="checkbox"]:not([tabindex])';
const keepInTabOrder = () => document.querySelectorAll(reachable).forEach(control => { control.tabIndex = 0; });
new MutationObserver(keepInTabOrder)
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });

mount(App, { target: document.body });
