import EmptyState from '../src/EmptyState.svelte';
import { fn } from 'storybook/test';

export default {
  title: 'Organisms/EmptyState',
  component: EmptyState,
  args: { 'data-testid': 'empty-state', glyph: 'tray', title: 'No Credentials' },
};

export const Empty = {};
export const Unavailable = {
  args: {
    title: 'Credentials Unavailable', message: 'Check your connection and try again.',
    actionLabel: 'Retry', actionTestId: 'retry', onAction: fn(),
  },
};
export const Retrying = { args: { ...Unavailable.args, actionDisabled: true } };
