import { expect, fireEvent, fn } from 'storybook/test';
import NoteGroups from './NoteGroupsPreview.svelte';

const groups = [
  { heading: 'Pinned', notes: [
    { id: 42, title: 'Launch notes', preview: 'Confirm the release date', pinned: true, edited: 1, folder: 7 },
  ] },
  { heading: 'Today', notes: [
    { id: 56, title: 'Agenda', preview: 'Review sketches', edited: 2, folder: 9 },
  ] },
];
export default {
  title: 'Organisms/NoteGroups', component: NoteGroups,
  args: {
    groups, wide: false, selected: 56, deleted: false,
    folderName: id => id === 7 ? 'Work' : 'Studio', formatTime: edited => edited === 1 ? 'Yesterday' : '09:41',
    onChoose: fn(), onMenu: fn(),
  },
};
export const AllNotes = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByTestId('notes-note-42'));
    await expect(args.onChoose).toHaveBeenCalledWith(42);
  },
};
export const SingleFolder = { args: { wide: true, folderName: undefined, groups: groups.slice(1) } };
export const RecentlyDeleted = {
  args: { deleted: true, folderName: undefined, groups: groups.slice(1) },
  play: async ({ canvas, args }) => {
    await fireEvent.contextMenu(canvas.getByTestId('notes-note-56'));
    await expect(args.onMenu).not.toHaveBeenCalled();
  },
};
