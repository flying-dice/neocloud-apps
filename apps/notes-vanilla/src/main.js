// The Notes demo with no framework: the markup is in index.html (the shell's elements, plain HTML), and this script
// only keeps the state (@neocloud/shell/demo/notes.js, shared with the Svelte, React and Vue demos), listens for the
// shell's events, and fills content in. Screens are cloned from their <template> when they open and removed when they
// close: adding one pushes it, removing it pops it, and every screen keeps its scroll position and caret while open.
import '@neocloud/shell';
import * as notes from '@neocloud/shell/demo/notes.js';

let state = notes.initialState();
const set = (next) => { state = next; render(); };

const stack = document.getElementById('stack');
const foldersList = document.getElementById('folders');
/** A copy of a <template>'s element, made in this document so the shell's elements are ready at once. */
const clone = (id) => document.importNode(document.getElementById(id).content, true).firstElementChild;

// One listener per event, on the stack: each element's data- attributes say what it does.
stack.addEventListener('pop', (event) => set(notes.poppedTo(state, event.detail.screen?.dataset.screen)));
stack.addEventListener('click', (event) => { if (event.target.closest?.('[data-action="compose"]')) set(notes.compose(state)); });
stack.addEventListener('search', (event) => set(notes.search(state, event.detail.text)));
stack.addEventListener('input', (event) => { if (event.target.matches('textarea')) set(notes.edit(state, state.note, event.target.value)); });
stack.addEventListener('select', ({ target }) => {
  const { folder, note, sort, action } = target.dataset ?? {};
  if (folder) set(notes.openFolder(state, folder));
  else if (note) set(notes.open(state, Number(note)));
  else if (sort) set(notes.setSort(state, sort));
  else if (action === 'pin') set(notes.togglePin(state, state.note));
  else if (action === 'delete') set(notes.remove(state, state.note));
});

/** Fills a list with its sections, each row made by `row`. */
function fill(list, sections, row) {
  list.replaceChildren(...sections.map(({ header, items }) => {
    const section = clone('section');
    section.header = header;
    section.append(...items.map(row));
    return section;
  }));
}

let notesScreen = null;
let noteScreen = null;

function render() {
  fill(foldersList, notes.folders(state).map((group) => ({ header: group.section, items: group.items })), (folder) => {
    const row = Object.assign(clone('folder-row'), { text: folder.title, symbol: folder.symbol, value: String(folder.count), current: state.folder === folder.id });
    row.dataset.folder = folder.id;
    return row;
  });

  // A folder's notes. A note opened from Folders (a new one) sits on Folders: the folder goes beneath it.
  if (state.folder && !notesScreen) stack.insertBefore(notesScreen = clone('notes-screen'), noteScreen);
  else if (!state.folder && notesScreen) { notesScreen.remove(); notesScreen = null; }
  if (notesScreen) {
    notesScreen.title = notes.folderTitle(state.folder);
    const sortBy = notesScreen.querySelector('[data-menu="sort"]');
    sortBy.setAttribute('subtitle', state.sort === 'title' ? 'Title' : 'Date Edited');
    for (const choice of sortBy.children) choice.toggleAttribute('checked', choice.dataset.sort === state.sort);
    fill(notesScreen.querySelector('nc-list'), notes.noteSections(state).map((group) => ({ header: group.section, items: group.notes })), (note) => {
      const row = Object.assign(clone('note-row'), { ...notes.row(note), current: state.note === note.id });
      row.dataset.note = note.id;
      return row;
    });
  }

  // A note.
  const note = notes.openNote(state);
  if (note && !noteScreen) stack.append(noteScreen = clone('note-screen'));
  else if (!note && noteScreen) { noteScreen.remove(); noteScreen = null; }
  if (note) {
    noteScreen.querySelector('[data-action="pin"]').setAttribute('title', note.pinned ? 'Unpin Note' : 'Pin Note');
    noteScreen.querySelector('.nc-meta').textContent = notes.editedAt(note);
    const text = noteScreen.querySelector('textarea');
    if (text.value !== note.text) text.value = note.text; // only when it differs, so typing keeps its caret
    text.autofocus = !note.text; // a new note opens ready to type: its screen focuses it as it comes on top
  }
}

render();
