import AgentTile from '../src/components/atoms/AgentTile.svelte';

export default { title: 'Atoms/AgentTile', parameters: { prototype: { ipad: { image: 'ipad-chat-11.png', state: 'chat:11' }, iphone: { image: 'phone-sidebar.png', state: 'col:sidebar' } } }, component: AgentTile };
const agent = { id: 11, kind: 'remote' };
export const Remote = { args: { agent } };
export const Author = { args: { agent, small: true } };
export const Container = { args: { agent: { ...agent, kind: 'container' } } };
