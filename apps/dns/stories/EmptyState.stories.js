import EmptyState from '../src/EmptyState.svelte';
import { fn } from 'storybook/test';

export default {
  title: 'Organisms/EmptyState',
  component: EmptyState,
  args: { 'data-testid': 'empty-state', glyph: 'tray', title: 'No Names' },
};

export const Empty = {
  args: { glyph: 'globe', message: 'Give a device a name to use instead of its IP address.' },
};
export const Unmatched = {
  args: { glyph: 'search', title: 'No Matching Names', message: 'No names match “demo”.' },
};
export const Unavailable = {
  args: {
    title: 'Names Unavailable', message: 'Check your connection and try again.',
    actionLabel: 'Retry', actionTestId: 'retry', onAction: fn(),
  },
};
export const Retrying = { args: { ...Unavailable.args, actionDisabled: true } };
