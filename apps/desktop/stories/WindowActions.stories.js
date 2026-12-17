import LauncherPreview from './LauncherPreview.svelte';

export default { title: 'Organisms/WindowActions', component: LauncherPreview };
export const Phone = { args: { isPhone: true } };
export const Desktop = { args: { isPhone: false, current: 'left' } };
