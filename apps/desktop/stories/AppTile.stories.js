import LauncherPreview from './LauncherPreview.svelte';

export default {
  title: 'Molecules/AppTile', component: LauncherPreview,
  args: { app: { id: 'notes', title: 'Notes', icon: 'pencil', description: 'Write a note', color: '#dd9900' } },
};
export const Active = { args: { tabStop: true } };
export const Inactive = { args: { tabStop: false } };
