import base from '@neocloud/tooling/storybook-main';

// The prototype screenshots in .storybook/prototype/ are served at /prototype/ for the Prototype panel.
export default { ...base, staticDirs: [{ from: './prototype', to: '/prototype' }] };
