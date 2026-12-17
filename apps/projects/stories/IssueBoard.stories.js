import { expect, fn } from 'storybook/test';
import IssueBoard from '../src/components/organisms/IssueBoard.svelte';

const issues = [
  { id: 3, key: 'WEB-3', title: 'Choose dates', type: 'task', priority: 'high', status: 'todo' },
  { id: 1, key: 'WEB-1', title: 'Book a room', type: 'task', priority: 'low', status: 'todo' },
  { id: 2, key: 'WEB-2', title: 'Fix the calendar', type: 'bug', priority: 'high', status: 'todo' },
  { id: 4, key: 'WEB-4', title: 'Invite the team', type: 'task', priority: 'medium', status: 'doing' },
];
export default {
  title: 'Organisms/IssueBoard', component: IssueBoard,
  args: {
    issues, draggingId: null, target: null, onopen: fn(), onmenu: fn(), ondrag: fn(),
    onover: fn(), ondrop: fn(), onend: fn(), onleave: fn(),
  },
};
export const InProgress = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByTestId('open-issue-WEB-2'));
    await expect(args.onopen).toHaveBeenCalledWith(issues[2], expect.anything());
  },
};
export const Moving = { args: { draggingId: 2, target: 'doing' } };
export const Empty = { args: { issues: [] } };
