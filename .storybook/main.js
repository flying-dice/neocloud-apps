export default {
  stories: ['../stories/**/*.stories.js'],
  framework: {
    name: '@storybook/svelte-vite',
    // Keep the release packager and its single-bundle restrictions out of Storybook.
    options: { builder: { viteConfigPath: '.storybook/vite.config.js' }, docgen: false },
  },
  core: { disableTelemetry: true },
};
