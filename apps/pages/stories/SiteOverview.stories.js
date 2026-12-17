import SiteOverview from '../src/components/organisms/SiteOverview.svelte';

const site = { id: 10, name: 'Handbook', folder: '/Sites/handbook', port: 8081, hostnames: [], served: true };
export default {
  title: 'Organisms/SiteOverview', component: SiteOverview,
  args: { site, server: { host: '127.0.0.1' }, onNode: false, problem: '' },
};
export const Remote = {};
export const Local = { args: { onNode: true } };
export const Published = {
  args: { site: { ...site, hostnames: ['docs.example.test'] }, server: { host: 'work.example.test', sharedPort: 8181 } },
};
export const Stale = { args: { problem: 'Hosting unavailable' } };
export const Disabled = { args: { site: { ...site, enabled: false } } };
