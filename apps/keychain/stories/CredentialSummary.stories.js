import { expect, fn } from 'storybook/test';
import CredentialSummary from '../src/components/organisms/CredentialSummary.svelte';
import { key } from '../src/item.js';

const item = { service: 'mail.example.test', account: 'alex@example.test' };
const shown = { key: key(item), state: 'shown', password: 'storybook sample text' };

export default {
  title: 'Organisms/CredentialSummary', component: CredentialSummary,
  args: { item, allowed: true, result: { state: 'hidden' }, onShow: fn(), onHide: fn() },
};

export const Masked = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await expect(args.onShow).toHaveBeenCalledTimes(1);
  },
};
export const Asking = { args: { result: { key: key(item), state: 'asking' } } };
export const Refused = {
  args: { result: { key: key(item), state: 'failed', error: 'Keychain locked. Unlock it, then press Show.' } },
};
export const Shown = {
  args: { result: shown },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Hide password' }));
    await expect(args.onHide).toHaveBeenCalledTimes(1);
  },
};
export const AccountChanged = { args: { item: { ...item, account: 'studio@example.test' }, result: shown } };
export const ReadOnly = { args: { allowed: false, result: shown } };
