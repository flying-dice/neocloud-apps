import EmptyState from '../src/EmptyState.svelte';
import { fn } from 'storybook/test';

export default {
  title: 'Organisms/EmptyState', parameters: { prototype: { ipad: { image: 'ipad-empty.png', state: 'empty' }, iphone: { image: 'phone-empty.png', state: 'empty' } } },
  component: EmptyState,
  args: { 'data-testid': 'empty-state', glyph: 'tray', title: 'No Agents' },
};

export const Empty = {};
export const Unavailable = {
  args: {
    title: 'Agents Unavailable', message: 'Check your connection and try again.',
    actionLabel: 'Retry', actionTestId: 'retry', onAction: fn(),
  },
};
export const Retrying = { args: { ...Unavailable.args, actionDisabled: true } };
