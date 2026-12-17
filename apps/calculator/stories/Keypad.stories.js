import KeyPreview from './KeyPreview.svelte';

export default { title: 'Molecules/Keypad', component: KeyPreview };
export const Initial = { args: { entryClear: false } };
export const Multiplying = { args: { pending: '×', entryClear: true } };
