import PanelPreview from './PanelPreview.svelte';
import { fresh } from '../src/calculator.js';

export default { title: 'Organisms/CalculatorPanel', component: PanelPreview };
export const Ready = { args: { initial: fresh(), inlineTitle: true } };
export const Completed = {
  args: { initial: { ...fresh(), phase: 'result', finished: '2 + 3 × 4', value: 14, display: '14' } },
};
export const Failed = {
  args: { initial: { ...fresh(), phase: 'error', finished: '1 ÷ 0', message: 'Division by zero' } },
};
