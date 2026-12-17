import Framework7 from 'framework7/lite';
import Dialog from 'framework7/components/dialog';
import Input from 'framework7/components/input';
import Popup from 'framework7/components/popup';
import Popover from 'framework7/components/popover';
import Framework7Svelte from 'framework7-svelte/shared/plugin.js';
import 'framework7/css';
import 'framework7/components/card/css';
import 'framework7/components/dialog/css';
import 'framework7/components/input/css';
import 'framework7/components/messages/css';
import 'framework7/components/popup/css';
import 'framework7/components/popover/css';
import 'framework7/components/preloader/css';
import 'framework7/components/skeleton/css';
import '@neocloud/ui/ios.css';
import '../src/style.css';
import Frame from './Frame.svelte';
import Bare from './Bare.svelte';

Framework7.use([Dialog, Input, Popup, Popover]);
Framework7.use(Framework7Svelte);

// A story with `parameters.fullApp` is a whole app (src/App.svelte) and brings its own Framework7 App.
export const decorators = [(_, { parameters }) => ({ Component: parameters.fullApp ? Bare : Frame })];
// The sizes of the simulators the prototype screenshots come from, in points: iPad Pro 11-inch (M5) and iPhone 17.
export const parameters = {
  layout: 'fullscreen',
  viewport: {
    options: {
      ipadPro11: { name: 'iPad Pro 11-inch (834 × 1210)', styles: { width: '834px', height: '1210px' }, type: 'tablet' },
      iphone17: { name: 'iPhone 17 (402 × 874)', styles: { width: '402px', height: '874px' }, type: 'mobile' },
    },
  },
};
