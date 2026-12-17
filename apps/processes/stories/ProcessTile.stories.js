import ProcessTile from '../src/components/atoms/ProcessTile.svelte';

export default { title: 'Atoms/ProcessTile', component: ProcessTile };

export const Shell = { args: { symbol: 'terminal' } };
export const Fallback = { args: { symbol: 'unmapped.symbol', inspector: true } };
