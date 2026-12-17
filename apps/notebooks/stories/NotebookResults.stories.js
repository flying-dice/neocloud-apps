import NotebookResults from '../src/components/organisms/NotebookResults.svelte';

const entries = [
  { note: { id: 12, title: 'Launch plan', bookmarked: true }, excerpt: 'Review the final copy', tags: ['launch'], time: '09:41' },
  { note: { id: 13, title: '15 Dec 2026', bookmarked: false }, excerpt: 'Confirm the date', tags: ['daily'], time: 'Yesterday' },
];
export default {
  title: 'Organisms/NotebookResults', component: NotebookResults,
  args: { entries, compact: false, selectedId: 13, ready: true, error: '', query: '', notebookName: 'Work', hasNotes: true, filter: '' },
};
export const SplitView = {};
export const Phone = { args: { compact: true } };
export const NoBookmarks = { args: { entries: [], filter: 'bookmarks' } };
export const NoMatches = { args: { entries: [], query: 'design' } };
export const NewNotebook = { args: { entries: [], hasNotes: false } };
export const LoadFailed = { args: { entries: [], ready: false, error: 'Notebook unavailable.' } };
