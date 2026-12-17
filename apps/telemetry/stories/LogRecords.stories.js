import { expect, fn } from 'storybook/test';
import LogRecords from '../src/components/molecules/LogRecords.svelte';

const logs = [
  { id: 7, app: 'notes', at: 1767225600.125, level: 'info', message: 'Saved note' },
  { id: 7, app: 'pages', at: 1767225599, level: 'warn', message: 'Site unavailable' },
];

export default {
  title: 'Molecules/LogRecords', component: LogRecords,
  args: { logs, compact: false, selection: 'pages:7', chooseLog: fn() },
};

export const MultipleWriters = {};
export const Phone = { args: { compact: true } };
export const OpenLog = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getAllByTestId('log-row')[1]);
    await expect(args.chooseLog).toHaveBeenCalledTimes(1);
    await expect(args.chooseLog).toHaveBeenCalledWith(args.logs[1]);
  },
};
