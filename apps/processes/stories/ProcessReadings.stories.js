import { expect, fn } from 'storybook/test';
import ProcessReadings from '../src/components/molecules/ProcessReadings.svelte';

const rows = [
  { id: 'boot1:81:22', pid: 81, name: 'archive', state: 'R', cpu_ticks: 292, rss_kb: 4096, managed: true },
  { id: 'boot1:98:26', pid: 98, name: 'index', state: 'S', cpu_ticks: 31, rss_kb: 0, managed: false },
];

export default {
  title: 'Molecules/ProcessReadings', component: ProcessReadings,
  args: {
    rows, heading: 'CPU ticks', scope: { uid: 501, tree: true }, busiest: rows[0].id,
    compact: false, selectedId: rows[0].id, selectProcess: fn(),
  },
};

export const Scoped = {};
export const ReusedPid = { args: { selectedId: 'boot1:81:16' } };
export const Phone = { args: { compact: true } };
export const Inspect = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getAllByTestId('process-row')[1]);
    await expect(args.selectProcess).toHaveBeenCalledWith(args.rows[1]);
  },
};
