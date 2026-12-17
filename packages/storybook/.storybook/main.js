// The hub: a Welcome page and no stories of its own. Each app's Storybook is built on its own into <site>/<app>/ and listed here, so an app
// loads its own styles and Framework7 setup and shares nothing with the others at run time. In development, run an app's
// `bun run storybook` instead; the hub is for the built site, which uses these relative paths.
const apps = {
  agents: 'Agents', calculator: 'Calculator', containers: 'Containers', desktop: 'Launcher', dns: 'DNS', keychain: 'Keychain',
  notebooks: 'Notebooks', notes: 'Notes', pages: 'Pages', processes: 'Processes', projects: 'Projects',
  services: 'Services', skills: 'Skills', telemetry: 'Telemetry', terminal: 'Terminal', todos: 'Todos',
};

export default {
  stories: ['../*.stories.js'],
  framework: { name: '@storybook/svelte-vite', options: { builder: { viteConfigPath: '.storybook/vite.config.js' }, docgen: false } },
  core: { disableTelemetry: true },
  refs: Object.fromEntries(Object.entries(apps).map(([id, title]) => [id, { title, url: './' + id }])),
};
