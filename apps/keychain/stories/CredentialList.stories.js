import { expect, fn } from 'storybook/test';
import CredentialList from '../src/components/molecules/CredentialList.svelte';
import { key } from '../src/item.js';

const rows = [
  { service: 'mail.example.test', account: 'alex@example.test' },
  { service: 'mail.example.test', account: 'studio.backup.notifications+production@accounts.example.test' },
];

export default {
  title: 'Molecules/CredentialList', component: CredentialList,
  args: { rows, title: 'All Items', compact: false, selection: key(rows[0]), choose: fn() },
};

export const TwoAccounts = {};
export const Phone = { args: { compact: true } };
export const ChooseAccount = {
  play: async ({ canvas, userEvent, args }) => {
    const entry = canvas.getByTestId('item-mail.example.test/alex@example.test');
    await userEvent.click(entry);
    await expect(args.choose).toHaveBeenCalledTimes(1);
    await expect(args.choose).toHaveBeenCalledWith(args.rows[0]);
  },
};
