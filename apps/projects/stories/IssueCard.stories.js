import IssueCardPreview from './IssueCardPreview.svelte';

export default { title: 'Molecules/IssueCard', component: IssueCardPreview };
const issue = { id: 1, key: 'WEB-1', title: 'Fix the footer links', type: 'bug', priority: 'high', status: 'todo' };
export const Bug = { args: { issue } };
export const Moving = { args: { issue: { ...issue, status: 'doing' }, dragging: true } };
export const Completed = { args: { issue: { id: 6, key: 'WEB-6', title: 'Set up analytics',
  type: 'task', priority: 'medium', status: 'done' } } };
