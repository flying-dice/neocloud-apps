// Every story runs with the shell (and through it the kit) registered, in the light or dark chosen in the toolbar.
import '@neocloud/shell';
import { MOBILE } from '../src/frames.js';

export default {
  globalTypes: {
    appearance: {
      description: 'Light or dark, as the system sets it',
      toolbar: { title: 'Appearance', icon: 'mirror', items: [{ value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }], dynamicTitle: true },
    },
  },
  initialGlobals: { appearance: 'light' },
  parameters: {
    layout: 'centered',
    viewport: { options: { mobile: MOBILE } },
    options: { storySort: { order: ['Start here', ['Welcome', 'Getting started', 'Frameworks'], 'Guidelines', 'Shell', 'Patterns', 'UI Kit', ['Atoms', 'Molecules', 'Organisms', 'Templates']] } },
    docs: { codePanel: true },
  },
};
