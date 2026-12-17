import { fn } from 'storybook/test';
import ItemRows from '../src/components/molecules/ItemRows.svelte';

export default {
  title: 'Molecules/ItemRows',
  component: ItemRows,
  args: {
    records: [
      { id: 'welcome', title: 'Getting started', summary: 'Open an item' },
      { id: 'how/to', title: 'Navigation', summary: 'Move between pages' },
    ],
    open: 'how/to', onSelect: fn(),
  },
};
export const Phone = {};
export const Split = { args: { twoPane: true } };
