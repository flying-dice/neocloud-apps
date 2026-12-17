import IssueTag from '../src/components/atoms/IssueTag.svelte';

export default { title: 'Atoms/IssueTag', component: IssueTag };
export const Priority = { args: { kind: 'priority', issue: { key: 'WEB-1', priority: 'high' } } };
export const Story = { args: { kind: 'type', issue: { key: 'WEB-3', type: 'story' } } };
