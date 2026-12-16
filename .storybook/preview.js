import Framework7 from 'framework7/lite';
import Popover from 'framework7/components/popover';
import Searchbar from 'framework7/components/searchbar';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/popover/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/preloader/css';
import '../src/controls.css';
import '../src/style.css';
import Frame from './Frame.svelte';

Framework7.use([Popover, Searchbar]);
Framework7.use(Framework7Svelte);

export const decorators = [() => ({ Component: Frame })];
export const parameters = { layout: 'fullscreen' };
