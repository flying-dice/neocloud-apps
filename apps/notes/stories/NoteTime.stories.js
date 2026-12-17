import NoteTime from '../src/components/atoms/NoteTime.svelte';

export default { title: 'Atoms/NoteTime', component: NoteTime };
export const Today = { args: { noteId: 42, time: '09:41', wide: false } };
export const Earlier = { args: { noteId: 7, time: 'Yesterday', wide: true } };
