import NoteRowPreview from './NoteRowPreview.svelte';

export default { title: 'Molecules/NoteRow', component: NoteRowPreview };
const note = { id: 42, title: 'Launch notes', preview: 'Confirm the release date', pinned: true };
export const Pinned = { args: { note, folder: 'Work', time: '09:41', wide: false } };
export const SingleFolder = { args: { note: { ...note, pinned: false }, folder: '', time: 'Yesterday', wide: true } };
