import { expect, fn } from 'storybook/test';
import RecordList from '../src/components/molecules/RecordList.svelte';

const rows = [
  { name: 'nas.home', address: '192.0.2.10', subdomains: false },
  { name: 'nas.home', address: '2001:db8::10', subdomains: true },
];

export default {
  title: 'Molecules/RecordList', component: RecordList,
  args: { rows, compact: false, selected: 'nas.home|2001:db8::10', choose: fn() },
};

export const DualStack = {};
export const Phone = { args: { compact: true } };
export const ChooseAddress = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getAllByTestId('record-row')[1]);
    await expect(args.choose).toHaveBeenCalledWith('nas.home|2001:db8::10');
  },
};
