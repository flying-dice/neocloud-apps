// The Notes demo with no framework: the shell's elements made with the DOM, and one render() that brings them in line
// with the state (@neocloud/shell/demo/notes.js, shared with the Svelte, React and Vue demos). Screens are made once
// and kept while they are on the stack (adding one pushes it, removing it pops it), so the stack can animate and every
// screen keeps its scroll position and, in the note, the caret.
import '@neocloud/shell';
import * as notes from '@neocloud/shell/demo/notes.js';

let state = notes.initialState();
const set = (next) => { state = next; render(); };

/** An element with its properties (set as properties when the element has them, as attributes otherwise) and children. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (value === false || value == null) continue;
    else if (key in node && !key.includes('-')) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

/** Notes' compose button, in every screen's bar, at its trailing edge (the first trailing item is outermost). */
const composeButton = () => el('nc-bar-item', { 'system-item': 'compose', 'aria-label': 'New Note', onclick: () => set(notes.compose(state)) });

// The window and its stack: going back (the back button or a swipe) pops by itself; the state follows.
const stack = el('nc-stack', { onpop: (event) => set(notes.poppedTo(state, event.detail.screen?.dataset.screen)) });
document.body.append(el('nc-app', {}, stack));

// Folders: made once; its rows are made again when the counts change.
const foldersList = el('nc-list');
stack.append(el('nc-screen', { title: 'Folders', 'data-screen': 'folders' }, composeButton(), foldersList));

// A folder's notes, and a note: each made when opened and removed (popped) when closed.
let notesScreen = null, notesList = null, sortMenu = null;
let noteScreen = null, noteMenu = null, noteDate = null, noteText = null;

function render() {
  foldersList.replaceChildren(...notes.folders(state).map(({ section, items }) => el('nc-section', { header: section },
    items.map((folder) => el('nc-row', { text: folder.title, symbol: folder.symbol, value: String(folder.count), accessory: 'chevron',
      current: state.folder === folder.id, onselect: () => set(notes.openFolder(state, folder.id)) })))));

  if (state.folder && !notesScreen) {
    sortMenu = el('nc-bar-item', { image: 'ellipsis.circle', 'aria-label': 'More' });
    notesList = el('nc-list');
    notesScreen = el('nc-screen', { title: notes.folderTitle(state.folder), 'data-screen': 'notes' },
      composeButton(), sortMenu, el('nc-search', { placeholder: 'Search', onsearch: (event) => set(notes.search(state, event.detail.text)) }), notesList);
    // A note opened from Folders (a new one) sits on Folders: the folder goes beneath it.
    stack.insertBefore(notesScreen, noteScreen);
  } else if (!state.folder && notesScreen) {
    notesScreen.remove();
    notesScreen = notesList = sortMenu = null;
  }
  if (notesScreen) {
    // The ⋯ menu: a submenu with one choice checked.
    sortMenu.replaceChildren(el('nc-action', { title: 'Sort By', symbol: 'line.3.horizontal.decrease', single: true, subtitle: state.sort === 'title' ? 'Title' : 'Date Edited' },
      el('nc-action', { title: 'Date Edited', checked: state.sort === 'edited', onselect: () => set(notes.setSort(state, 'edited')) }),
      el('nc-action', { title: 'Title', checked: state.sort === 'title', onselect: () => set(notes.setSort(state, 'title')) })));
    notesList.replaceChildren(...notes.noteSections(state).map(({ section, notes: list }) => el('nc-section', { header: section },
      list.map((note) => el('nc-row', { ...notes.row(note), current: state.note === note.id, onselect: () => set(notes.open(state, note.id)) })))));
  }

  const note = notes.openNote(state);
  if (note && !noteScreen) {
    noteMenu = el('nc-bar-item', { image: 'ellipsis.circle', 'aria-label': 'More' });
    noteDate = el('p', { className: 'nc-meta center' });
    noteText = el('textarea', { 'aria-label': 'Note', placeholder: 'Start typing', oninput: (event) => set(notes.edit(state, state.note, event.target.value)) });
    noteScreen = el('nc-screen', { title: '', ground: 'plain', 'data-screen': 'note' }, composeButton(), noteMenu, el('nc-content', {}, noteDate, noteText));
    stack.append(noteScreen);
  } else if (!note && noteScreen) {
    noteScreen.remove();
    noteScreen = noteMenu = noteDate = noteText = null;
  }
  if (note) {
    noteMenu.replaceChildren(
      el('nc-action', { title: note.pinned ? 'Unpin Note' : 'Pin Note', symbol: 'pin', onselect: () => set(notes.togglePin(state, note.id)) }),
      el('nc-action', { inline: true }, el('nc-action', { title: 'Delete', symbol: 'trash', destructive: true, onselect: () => set(notes.remove(state, note.id)) })));
    noteDate.textContent = notes.editedAt(note);
    // Only when it differs, so typing keeps its caret.
    if (noteText.value !== note.text) noteText.value = note.text;
    // A new note opens ready to type, as Notes' do: its screen focuses it as it comes on top.
    noteText.autofocus = !note.text;
  }
}

render();
