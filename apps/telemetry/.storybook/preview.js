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
import '../src/style.css';
import Frame from './Frame.svelte';

Framework7.use([Dialog, Input, Searchbar, Toast]);
Framework7.use(Framework7Svelte);

export const decorators = [() => ({ Component: Frame })];
export const parameters = { layout: 'fullscreen' };
