import { expect, fn } from 'storybook/test';
import ServiceReadings from '../src/components/molecules/ServiceReadings.svelte';

const rows = [
  { unit: 'archive.service', ok: true, active: 'active', description: 'Nightly archive', main_pid: 721, enabled: 'enabled' },
  { unit: 'index.service', ok: false, error: 'The manager refused this reading.' },
];

export default {
  title: 'Molecules/ServiceReadings', component: ServiceReadings,
  args: { rows, selection: 'archive.service', compact: false, busy: '', choose: fn() },
};

export const Partial = {};
export const Phone = { args: { compact: true } };
export const SelectUnit = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByTestId('row-index.service'));
    await expect(args.choose).toHaveBeenCalledWith('index.service');
  },
};
