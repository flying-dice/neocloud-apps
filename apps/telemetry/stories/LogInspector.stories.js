import { expect, fn } from 'storybook/test';
import LogInspector from '../src/components/organisms/LogInspector.svelte';

const line = {
  id: 7, app: 'pages', node: 'dev-node', revision: 'r8', at: 1767225600.125,
  level: 'warn', message: 'Site unavailable', trace: '9a51ad94f50f407884811d095ccfd503', span: '116ae853c8a844e7',
};
export default {
  title: 'Organisms/LogInspector', component: LogInspector,
  args: { line, traces: true, onTrace: fn() },
};

export const Linked = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByTestId('show-trace'));
    await expect(args.onTrace).toHaveBeenCalledWith(args.line);
  },
};
export const LogsOnly = { args: { traces: false } };
export const OutsideCall = { args: { line: { ...line, trace: null, span: null } } };
export const Expired = { args: { notice: 'This trace is no longer available.' } };
