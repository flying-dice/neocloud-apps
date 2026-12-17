import RecordTile from '../src/components/atoms/RecordTile.svelte';

export default { title: 'Atoms/RecordTile', component: RecordTile };

export const Exact = { args: { row: { subdomains: false } } };
export const Wildcard = { args: { row: { subdomains: true }, large: true } };
