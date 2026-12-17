import KeyPreview from './KeyPreview.svelte';
import { KEYS } from '../src/calculator.js';

export default { title: 'Atoms/CalculatorKey', component: KeyPreview };
const clear = KEYS.find(key => key.action === 'clear');
export const AllClear = { args: { key: clear } };
export const ClearEntry = { args: { key: clear, entryClear: true } };
export const Backspace = { args: { key: KEYS.find(key => key.action === 'backspace') } };
