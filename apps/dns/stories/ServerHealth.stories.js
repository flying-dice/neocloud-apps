import { expect, fn } from 'storybook/test';
import ServerHealth from '../src/components/organisms/ServerHealth.svelte';

const running = { supported: true, enabled: true, state: 'running' };
const stopped = { ...running, state: 'stopped', problem: 'Port 53 is already in use.' };

export default {
  title: 'Organisms/ServerHealth', component: ServerHealth,
  args: { server: running, port: 5353, controllable: true, busy: false, onToggle: fn(), onRetry: fn() },
};
export const Answering = {};
export const TurningOff = { args: { server: stopped, operation: 'off', busy: true } };
export const OlderSettings = { args: { server: { ...running, current: false } } };
export const ReadOnly = { args: { server: stopped, controllable: false } };
export const Unavailable = {
  args: { server: { supported: false, problem: 'Adapter unavailable' }, controllable: false },
};
export const Stopped = {
  args: { server: stopped },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByTestId('server-retry'));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
    await expect(args.onToggle).not.toHaveBeenCalled();
  },
};
