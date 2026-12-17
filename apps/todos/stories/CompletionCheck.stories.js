import TodoPreview from './TodoPreview.svelte';

export default { title: 'Atoms/CompletionCheck', component: TodoPreview, args: { single: true } };
export const Open = { args: { completed: false } };
export const Completed = { args: { completed: true } };
export const Saving = { args: { pending: true } };
