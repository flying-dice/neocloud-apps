import GridPreview from './GridPreview.svelte';

const shown = [
  ['Notes', 'pencil', '#d99c26'], ['Pages', 'globe', '#1465dd'], ['Projects', 'folder', '#338895'],
  ['Skills', 'doc_text', '#5e55b2'], ['Keychain', 'key', '#367bd8'], ['Terminal', 'chevron_right', '#353535'],
].map(([title, icon, color]) => ({ title, id: title.toLowerCase(), icon, color, description: 'Open ' + title }));

export default { title: 'Organisms/AppGrid', component: GridPreview, args: { shown } };
export const Home = {};
export const Filtered = { args: { shown: shown.slice(2, 4) } };
export const Empty = { args: { shown: [] } };
