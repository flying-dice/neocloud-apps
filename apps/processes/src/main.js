import { mount } from 'svelte';
import Framework7 from 'framework7/lite';
import Panel from 'framework7/components/panel';
import Input from 'framework7/components/input';
import Searchbar from 'framework7/components/searchbar';
import Popover from 'framework7/components/popover';
import Dialog from 'framework7/components/dialog';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/panel/css';
import 'framework7/components/input/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/popover/css';
import 'framework7/components/dialog/css';
import 'framework7/components/chip/css';
import 'framework7/components/progressbar/css';
import 'framework7/components/skeleton/css';
import '@neocloud/ui/ios.css';
import './style.css';
import App from './App.svelte';

// Framework7's lite core with only the modules Processes uses: the sidebar's Panel, the list's Searchbar and its clearable Input, the Sort and
// Refresh Every menus' Popover and the ending confirmation's Dialog. Lists, Navbars, Blocks, Buttons, Links and Icons
// are styled by the core; the state pill, the usage bars and the loading rows use the Chip, Progressbar and Skeleton
// stylesheets alone.
Framework7.use([Panel, Input, Searchbar, Popover, Dialog]);
Framework7.use(Framework7Svelte);
mount(App, { target: document.body });
