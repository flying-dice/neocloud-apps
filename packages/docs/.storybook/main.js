// The developer docs Storybook: web components (the kit's ui-* and the shell's nc-* elements) rendered with lit-html,
// so every example's source is the markup an app writes, whatever its framework.
import remarkGfm from 'remark-gfm';

export default {
  framework: '@storybook/web-components-vite',
  stories: ['../src/**/*.mdx', '../src/**/*.stories.js'],
  // Tables in the guides need GitHub-flavoured Markdown.
  addons: [{ name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } }],
  core: { disableTelemetry: true },
};
