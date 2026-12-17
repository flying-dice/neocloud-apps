import { expect, fn } from 'storybook/test';
import ServiceOverview from '../src/components/organisms/ServiceOverview.svelte';

const record = { unit: 'archive.service', ok: true, active: 'active', main_pid: 721 };
export default {
  title: 'Organisms/ServiceOverview', component: ServiceOverview,
  args: { record, controllable: true, onAction: fn() },
};

export const Running = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Stop' }));
    await expect(args.onAction).toHaveBeenCalledWith('stop');
    await userEvent.click(canvas.getByRole('button', { name: 'Restart' }));
    await expect(args.onAction).toHaveBeenCalledWith('restart');
  },
};
const stopped = { unit: record.unit, ok: true, active: 'inactive', sub: 'dead' };
export const ReadyToStart = { args: { record: stopped } };
export const Stopped = {
  args: { record: stopped, error: 'Start timed out.' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
    await expect(args.onAction).toHaveBeenCalledWith('start');
  },
};
export const Waiting = { args: { pendingUnit: record.unit } };
export const ReadOnly = { args: { controllable: false, message: 'Showing the last reading.' } };
export const Unreadable = { args: { record: { unit: record.unit, ok: false, error: 'Reading refused.' } } };
