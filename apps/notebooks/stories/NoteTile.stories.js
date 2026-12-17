import NoteTile from '../src/components/atoms/NoteTile.svelte';

export default { title: 'Atoms/NoteTile', component: NoteTile };
export const Daily = { args: { noteId: 12, title: '2026-12-15', tag: 'launch' } };
export const Labelled = { args: { noteId: 12, title: 'Launch plan', tag: 'launch' } };
export const Untagged = { args: { noteId: 13, title: 'Ideas' } };
