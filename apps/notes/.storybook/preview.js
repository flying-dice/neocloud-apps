import Framework7 from 'framework7/lite';
import Panel from 'framework7/components/panel';
import Searchbar from 'framework7/components/searchbar';
import Popover from 'framework7/components/popover';
import Popup from 'framework7/components/popup';
import Dialog from 'framework7/components/dialog';
import Toast from 'framework7/components/toast';
import Input from 'framework7/components/input';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/panel/css';
import 'framework7/components/searchbar/css';
import 'framework7/components/popover/css';
import 'framework7/components/popup/css';
import 'framework7/components/dialog/css';
import 'framework7/components/toast/css';
import 'framework7/components/input/css';
import 'framework7/components/skeleton/css';
import '@neocloud/ui/ios.css';
import '../src/style.css';
import Frame from './Frame.svelte';

Framework7.use([Panel, Searchbar, Popover, Popup, Dialog, Toast, Input]);
Framework7.use(Framework7Svelte);

export const decorators = [() => ({ Component: Frame })];
export const parameters = { layout: 'fullscreen' };
