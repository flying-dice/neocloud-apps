// The Notes blueprint the framework demos build (apps/shell-svelte, shell-react, shell-vue), with its data and its
// rules, so the demos differ only in how their framework renders the same three screens:
//
//   Folders (grey, inset groups: a folder symbol, a count, a chevron)
//     › a folder's notes (pinned notes first, the title over the date and first line; search; a ⋯ menu to sort;
//       a compose button in the bar)
//       › a note (its text, editable; Pin and Delete in its ⋯ menu, Delete goes back)
//
// State is one plain object, changed only through the functions below, which return a new one: every framework keeps
// it its own way (Svelte's $state, React's useState, Vue's ref).

export const FOLDERS = [
  { section: 'iCloud', items: [
    { id: 'all', title: 'All iCloud', symbol: 'folder' },
    { id: 'notes', title: 'Notes', symbol: 'folder' },
    { id: 'work', title: 'Work', symbol: 'folder' },
    { id: 'recipes', title: 'Recipes', symbol: 'folder' },
  ] },
  { section: 'On My iPhone', items: [
    { id: 'ideas', title: 'Ideas', symbol: 'folder' },
  ] },
];

const at = (day, hour, minute) => new Date(2026, 11, day, hour, minute).toISOString();

export const NOTES = [
  { id: 1, folder: 'notes', pinned: true, updated: at(19, 9, 30), text: 'Shopping\nMilk, eggs, coffee beans\nBatteries for the remote\nWrapping paper' },
  { id: 2, folder: 'notes', updated: at(18, 20, 15), text: 'Christmas cards\nStill to send: Grandma, the neighbours, the team at work.' },
  { id: 3, folder: 'notes', updated: at(16, 12, 0), text: 'Books to read\nThe Left Hand of Darkness\nPiranesi\nThe Dispossessed' },
  { id: 4, folder: 'work', pinned: true, updated: at(19, 8, 50), text: 'Shell rollout\nOne set of elements for every app: nc-app, nc-stack, nc-screen, nc-list.\nThe install configuration is one Vite plugin.' },
  { id: 5, folder: 'work', updated: at(17, 15, 40), text: 'Review notes\nMove Chats and Assistants onto the shell elements.\nCheck the bar on iOS 18 and 27.' },
  { id: 6, folder: 'work', updated: at(11, 10, 5), text: 'Deploy checklist\nBuild, seal, upload, wait for the listener.' },
  { id: 7, folder: 'recipes', updated: at(14, 18, 30), text: 'Mince pies\n250 g flour, 125 g butter, 1 egg, a jar of mincemeat.\n200 °C for 20 minutes.' },
  { id: 8, folder: 'recipes', updated: at(2, 19, 0), text: 'Mulled wine\nRed wine, orange, cloves, cinnamon, a little sugar. Warm, never boil.' },
  { id: 9, folder: 'ideas', updated: at(18, 23, 10), text: 'App ideas\nA timer that knows about the oven.\nA shared shopping list.' },
];

/** The state the demos start from. */
export const initialState = () => ({
  notes: NOTES.map((note) => ({ ...note, pinned: !!note.pinned })),
  folder: null, // the open folder's id
  note: null, // the open note's id
  query: '',
  sort: 'edited', // or 'title'
  nextId: NOTES.length + 1,
});

const inFolder = (state, folder) => state.notes.filter((note) => folder === 'all' ? note.folder !== 'ideas' : note.folder === folder);

/** Folders in their sections, each with how many notes it holds. */
export const folders = (state) => FOLDERS.map(({ section, items }) => ({ section, items: items.map((folder) => ({ ...folder, count: inFolder(state, folder.id).length })) }));
export const folderTitle = (id) => FOLDERS.flatMap((section) => section.items).find((folder) => folder.id === id)?.title ?? '';

/** A note's title (its first line, as Notes names it) and the rest. */
export const title = (note) => note.text.split('\n')[0].trim() || 'New Note';
export const rest = (note) => note.text.split('\n').slice(1).join(' ').trim() || 'No additional text';

/** The open folder's notes, searched and sorted, in sections: Pinned, then the rest. */
export function noteSections(state) {
  const query = state.query.trim().toLowerCase();
  const notes = inFolder(state, state.folder)
    .filter((note) => !query || note.text.toLowerCase().includes(query))
    .sort((a, b) => (state.sort === 'title' ? title(a).localeCompare(title(b)) : b.updated.localeCompare(a.updated)));
  return [
    { section: 'Pinned', notes: notes.filter((note) => note.pinned) },
    { section: 'Notes', notes: notes.filter((note) => !note.pinned) },
  ].filter((section) => section.notes.length);
}

export const openNote = (state) => state.notes.find((note) => note.id === state.note) ?? null;

/** The date as Notes lists it: the time today, Yesterday, the day this week, the date before that. */
export function listDate(iso, now = new Date(2026, 11, 19, 12, 0)) {
  const date = new Date(iso);
  const days = Math.floor((new Date(now.toDateString()) - new Date(date.toDateString())) / 86400000);
  if (days === 0) return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString('en-GB', { weekday: 'long' });
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'numeric', year: '2-digit' });
}
/** A note's row: its title over the date and the rest of its text, as Notes lists it. */
export const row = (note) => ({ text: title(note), subtitle: `${listDate(note.updated)}  ${rest(note)}` });
export const editedAt = (note) => new Date(note.updated).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' });

// The changes. Each returns the next state.
const update = (state, id, change) => ({ ...state, notes: state.notes.map((note) => (note.id === id ? { ...note, ...change } : note)) });
export const openFolder = (state, folder) => ({ ...state, folder, note: null, query: '' });
export const open = (state, id) => ({ ...state, note: id });
/** Where the stack went back to (its `pop` event): the state follows the screen now on top. */
export const poppedTo = (state, screen) => (screen === 'folders' ? { ...state, folder: null, note: null, query: '' }
  : screen === 'notes' ? { ...state, note: null } : state);
export const search = (state, query) => ({ ...state, query });
export const setSort = (state, sort) => ({ ...state, sort });
export const edit = (state, id, text) => update(state, id, { text, updated: new Date(2026, 11, 19, 12, 0).toISOString() });
export const togglePin = (state, id) => update(state, id, { pinned: !state.notes.find((note) => note.id === id)?.pinned });
/** A new, empty note in the open folder (Notes, from All iCloud), opened at once: the demo focuses its text. */
export function compose(state) {
  const folder = !state.folder || state.folder === 'all' ? 'notes' : state.folder;
  const note = { id: state.nextId, folder, pinned: false, updated: new Date(2026, 11, 19, 12, 0).toISOString(), text: '' };
  return { ...state, notes: [note, ...state.notes], nextId: state.nextId + 1, note: note.id };
}
/** Deleting the open note closes it: the stack slides back to the folder. */
export const remove = (state, id) => ({ ...state, notes: state.notes.filter((note) => note.id !== id), note: null });
