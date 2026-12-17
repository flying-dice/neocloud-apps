import TodoPreview from './TodoPreview.svelte';

export default { title: 'Molecules/TodoRow', component: TodoPreview };
export const Overdue = { args: { listName: 'Personal', due: 'Yesterday', overdue: true } };
export const Completed = { args: { listName: 'Personal', completed: true } };
export const PersonalList = { args: { due: 'Tomorrow' } };
