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
import '../src/style.css';
import Frame from './Frame.svelte';

Framework7.use([Dialog, Popover, Popup, Toast]);
Framework7.use(Framework7Svelte);

export const decorators = [() => ({ Component: Frame })];
export const parameters = { layout: 'fullscreen' };
