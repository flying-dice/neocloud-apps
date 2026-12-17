import ItemContent from '../src/components/organisms/ItemContent.svelte';

const item = {
  summary: 'Start with the sample collection.',
  file: 'app/main.luau',
  detail: 'Change the sample records to see your own data in the list.',
};
export default { title: 'Organisms/ItemContent', component: ItemContent, args: { item } };
export const Overview = {};
export const LongPath = { args: { item: {
  ...item, file: 'app/workspaces/collections/production/very-long-generated-document-identifier/main.luau',
} } };
