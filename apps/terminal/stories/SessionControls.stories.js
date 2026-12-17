import { expect, fn } from 'storybook/test';
import SessionControls from '../src/components/organisms/SessionControls.svelte';

export default {
  title: 'Organisms/SessionControls', component: SessionControls,
  args: {
    state: 'starting', message: 'Starting the shell…', usable: false, ctrl: false,
    onpress: fn(), onRetry: fn(), onRestart: fn(),
  },
};
export const Starting = {};
export const Running = { args: { state: 'running', message: '', usable: true } };
export const Away = {
  args: {
    state: 'away', usable: true,
    message: 'The host isn’t answering. What you type is sent when the connection is back.',
  },
};
export const Failed = {
  args: { state: 'failed', message: 'All terminal sessions are in use. Close one first.' },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try Again' }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
    await expect(args.onRestart).not.toHaveBeenCalled();
  },
};
export const Ended = {
  args: { state: 'ended', message: 'The shell exited with code 1.' },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New Session' }));
    await expect(args.onRestart).toHaveBeenCalledTimes(1);
    await expect(args.onRetry).not.toHaveBeenCalled();
  },
};
