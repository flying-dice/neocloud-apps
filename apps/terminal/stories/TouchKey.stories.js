import TouchPreview from './TouchPreview.svelte';
import { touchKeys } from '../src/session.js';

export default { title: 'Atoms/TouchKey', component: TouchPreview };
export const Ctrl = { args: { item: touchKeys.find(item => item.key === 'ctrl'), held: true } };
export const Up = { args: { item: touchKeys.find(item => item.key === 'up') } };
