import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Actions from 'framework7/components/actions';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Preloader from 'framework7/components/preloader';
import Searchbar from 'framework7/components/searchbar';
import Skeleton from 'framework7/components/skeleton';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/actions/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/preloader/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/skeleton/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Keychain uses: Searchbar for search, Popup for the New Item sheet,
// Actions for the discard question, Dialog for the delete alert, Popover for the item's More menu, Input for the
// sheet's fields, and Preloader and Skeleton for waiting. Page, Navbar, List, Block, Button, Link and Icon are core.
Framework7.use([Actions, Dialog, Input, Popover, Popup, Preloader, Searchbar, Skeleton]);
Framework7.use(Framework7Svelte);

// The opening sentence in index.html is for a browser that has not run the window yet.
document.getElementById('opening')?.remove();
mount(App, { target: document.body });
