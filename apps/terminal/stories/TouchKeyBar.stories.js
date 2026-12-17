import TouchPreview from './TouchPreview.svelte';

export default { title: 'Molecules/TouchKeyBar', component: TouchPreview };
export const Running = { args: { usable: true } };
export const CtrlHeld = { args: { usable: true, held: true } };
export const Ended = { args: { usable: false } };
