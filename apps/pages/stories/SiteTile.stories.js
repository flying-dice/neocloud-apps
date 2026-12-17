import SiteTile from '../src/components/atoms/SiteTile.svelte';

export default { title: 'Atoms/SiteTile', component: SiteTile };

export const Enabled = { args: { site: { enabled: true } } };
export const Disabled = { args: { site: { enabled: false }, large: true } };
export const Loading = { args: { site: { enabled: true }, large: true, skeleton: true } };
