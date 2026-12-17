import { expect, fn } from 'storybook/test';
import ProcessOverview from '../src/components/organisms/ProcessOverview.svelte';

const row = { id: 'boot1:81:22', pid: 81, name: 'archive', state: 'R', managed: true };

export default {
  title: 'Organisms/ProcessOverview', component: ProcessOverview,
  args: { row, scope: { uid: 501, tree: true }, current: true, reason: '', onRequest: fn() },
};

export const Managed = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByTestId('terminate'));
    await expect(args.onRequest).toHaveBeenCalledWith('terminate');
    await userEvent.click(canvas.getByTestId('force-terminate'));
    await expect(args.onRequest).toHaveBeenCalledWith('force-terminate');
  },
};
export const Quit = {
  args: { current: false, reason: 'This process has quit or is no longer in the reading.' },
};
export const Unmanaged = {
  args: { row: { ...row, managed: false }, reason: 'Ending is available only for processes the operator allowed this provider to manage.' },
};
export const RefreshFailed = {
  args: { reason: 'Refresh the reading before ending a process.', result: { ok: false, text: 'Provider unavailable.' } },
};
