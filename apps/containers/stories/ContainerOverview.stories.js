import { expect, fn } from 'storybook/test';
import ContainerOverview from '../src/components/organisms/ContainerOverview.svelte';

const record = { id: 'ce894f417e52', name: 'shop-api-1', image: 'shop-api:2.3', state: 'running' };
export default {
  title: 'Organisms/ContainerOverview', component: ContainerOverview,
  args: { record, controllable: false, restartable: true, onAction: fn() },
};
export const ReadOnly = {};
export const Running = {
  args: { controllable: true, record: { ...record, labels: { 'com.docker.compose.project': 'shop' } } },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByTestId('action-toggle'));
    await expect(args.onAction).toHaveBeenCalledWith(record.id, 'stop');
    await userEvent.click(canvas.getByTestId('action-restart'));
    await expect(args.onAction).toHaveBeenCalledWith(record.id, 'restart');
  },
};
export const Stopped = {
  args: { controllable: true, record: { ...record, state: 'exited' }, error: 'Start timed out.' },
};
export const Pending = { args: { controllable: true, pendingId: record.id } };
export const NoRestart = { args: { controllable: true, restartable: false } };
