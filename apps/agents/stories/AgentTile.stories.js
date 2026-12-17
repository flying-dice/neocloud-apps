import AgentTile from '../src/components/atoms/AgentTile.svelte';

export default { title: 'Atoms/AgentTile', component: AgentTile };
const agent = { id: 11, kind: 'remote' };
export const Remote = { args: { agent } };
export const Author = { args: { agent, small: true } };
export const Container = { args: { agent: { ...agent, kind: 'container' } } };
