import DisplayPreview from './DisplayPreview.svelte';
import { fresh } from '../src/calculator.js';

export default { title: 'Molecules/CalculationDisplay', component: DisplayPreview };
export const Entry = { args: { session: { ...fresh(), entry: '123456789012' }, resultSize: 28 } };
export const Negative = { args: { session: { ...fresh(), entry: '-12' }, resultSize: 64 } };
