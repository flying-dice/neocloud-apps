import AgentTile from '../src/components/atoms/AgentTile.svelte';

export default { title: 'Atoms/AgentTile', parameters: { prototype: { ipad: { image: 'ipad-chat-11.jpg', state: 'chat:11' }, iphone: { image: 'phone-sidebar.jpg', state: 'col:sidebar' } } }, component: AgentTile };
const agent = { id: 11, kind: 'remote' };
export const Remote = { args: { agent } };
export const Author = { args: { agent, small: true } };
export const Container = { args: { agent: { ...agent, kind: 'container' } } };
// A picture replaces the glyph. A 2 × 2 grey PNG stands in for the registry's stored 128 px square.
const picture = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGNkYGD4z4AEmBjQAKUCAFEtAQ0hTIv2AAAAAElFTkSuQmCC';
export const Picture = { args: { agent: { ...agent, picture } } };
