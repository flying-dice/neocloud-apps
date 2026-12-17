import { expect, fn } from 'storybook/test';
import ContainerRows from '../src/components/molecules/ContainerRows.svelte';

const rows = [
  { id: 'api-1', name: 'shop-api-1', image: 'shop-api:2.3', state: 'running' },
  { id: 'cache-1', name: 'shop-cache-1', image: 'redis:7', state: 'exited' },
];

export default {
  title: 'Molecules/ContainerRows', component: ContainerRows,
  args: { rows, selection: 'api-1', compact: false, switches: false, open: fn(), toggle: fn() },
};

export const ReadOnly = {};
export const Phone = { args: { compact: true } };
export const Loading = { args: { loading: true } };
export const Inspect = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getAllByTestId('container-row')[1]);
    await expect(args.open).toHaveBeenCalledWith('cache-1');
    await expect(args.toggle).not.toHaveBeenCalled();
  },
};
