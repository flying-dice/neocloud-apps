import NotebookPreview from './NotebookPreview.svelte';

export default { title: 'Molecules/NotebookEntry', component: NotebookPreview };
export const Bookmarked = { args: { note: { id: 12, title: 'Launch plan', bookmarked: true },
  excerpt: 'Review the final copy', time: '09:41', tags: ['launch', 'writing'] } };
export const Daily = { args: { note: { id: 13, title: '15 Dec 2026', bookmarked: false },
  excerpt: 'Confirm the release date', time: 'Yesterday', tags: ['daily'] } };
