import Framework7 from 'framework7/lite';
import Input from 'framework7/components/input';
import Popover from 'framework7/components/popover';
import Preloader from 'framework7/components/preloader';
import Searchbar from 'framework7/components/searchbar';
import Toggle from 'framework7/components/toggle';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/chip/css';
import 'framework7/components/input/css';
import 'framework7/components/popover/css';
import 'framework7/components/preloader/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/toggle/css';
import '@neocloud/ui/ios.css';
import '../src/style.css';
import Frame from './Frame.svelte';

Framework7.use([Input, Popover, Preloader, Searchbar, Toggle]);
Framework7.use(Framework7Svelte);

export const decorators = [() => ({ Component: Frame })];
export const parameters = { layout: 'fullscreen' };
