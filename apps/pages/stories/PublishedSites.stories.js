import { expect, fn } from 'storybook/test';
import PublishedSites from '../src/components/molecules/PublishedSites.svelte';

const rows = [
  { id: 10, name: 'Handbook', folder: '/Sites/handbook', port: 8081, hostnames: [], served: true },
  { id: 12, name: 'Portfolio', folder: '/Sites/portfolio', port: 8082, hostnames: [], served: false },
];

export default {
  title: 'Molecules/PublishedSites', component: PublishedSites,
  args: {
    rows, selected: 10, compact: false, server: { host: '127.0.0.1' }, problem: '',
    canSwitch: false, locked: false, choose: fn(), setOn: fn(),
  },
};

export const Hosted = {};
export const Stale = { args: { problem: 'Hosting unavailable', locked: true, compact: true } };
export const OpenSite = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByTestId('site-state-10'));
    await expect(args.choose).not.toHaveBeenCalled();
    await userEvent.click(canvas.getAllByTestId('open-site')[0]);
    await expect(args.choose).toHaveBeenCalledWith(10);
    await expect(args.setOn).not.toHaveBeenCalled();
  },
};
