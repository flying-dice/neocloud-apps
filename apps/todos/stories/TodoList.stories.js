import { expect, fn } from 'storybook/test';
import TodoList from '../src/components/organisms/TodoList.svelte';

const todos = [
  { id: 9, title: 'Send the deposit', list: 3, due: '2025-02-10', flagged: true },
  { id: 11, title: 'Confirm the menu', list: 4, due: '2025-02-12' },
];
export default {
  title: 'Organisms/TodoList', component: TodoList,
  args: {
    todos, showList: true, day: '2025-02-11', listFor: id => ({ name: id === 3 ? 'Personal' : 'Work' }),
    label: 'All', selected: 11, onopen: fn(), ontoggle: fn(),
  },
};
export const All = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByTestId('todos-completion-9'));
    await expect(args.ontoggle).toHaveBeenCalledWith(todos[0]);
    await expect(args.onopen).not.toHaveBeenCalled();
  },
};
export const Pending = { args: { pending: { 9: true } } };
export const Personal = { args: { todos: todos.slice(0, 1), showList: false, label: 'Personal' } };
export const Completed = { args: { todos: [{ ...todos[0], completed: true }], label: 'Completed' } };
export const Loading = { args: { loading: true } };
