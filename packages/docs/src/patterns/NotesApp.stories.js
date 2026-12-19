import { notesApp, notes } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * The Notes app the four demos build (`apps/notes-vanilla`, `notes-svelte`, `notes-react`, `notes-vue`), live: tap a
 * folder, a note, the ⋯ menus and compose; go back with the back button or a swipe from the left edge. It is the
 * blueprint every NeoCloud app follows:
 *
 * - **Folders**: a list of places on the grey ground, each with its symbol, a count and a chevron. Compose in the bar.
 * - **A folder's notes**: search under the bar, Pinned first, each row its title over the date and first line. ⋯ sorts.
 * - **A note**: the text itself, editable; its first line is its title. ⋯ pins or deletes it; deleting goes back.
 *
 * The state is one object (`@neocloud/shell/demo/notes.js`); every change returns the next state and the screens follow
 * it. The stack animates screens in and out as they appear and go. `apps/notes-svelte` is the one to copy.
 *
 * **Against iOS 18's Notes.** The screens and their order are Apple's; compose moves from Apple's bottom toolbar to the
 * bar (the house rule), and the titles are small. What a full notes app adds, and where it is in these docs:
 *
 * | iOS 18 Notes | NeoCloud |
 * | --- | --- |
 * | Notes sectioned by date (Today, Previous 7 Days) | more `nc-section`s, as Pinned is |
 * | Long-press a note: Pin, Share, Move, Delete | Patterns/Swipe actions and context menus |
 * | Select Notes, then Move and Delete | Patterns/Edit mode and selection |
 * | New Folder (an alert with a name) | Patterns/Sheets, alerts and confirmations › Name In Alert |
 * | Folders beside the notes on an iPad | Patterns/iPad split view |
 * | The first line set as a bold title, checklists, tables, formatting (Aa) and the editor's toolbar | not yet: the note is a plain `textarea` |
 * | The note's row with its title in bold and one line of preview | `nc-row` takes neither yet (its subtitle wraps) |
 */
export default {
  title: 'Patterns/Notes app',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

export const Interactive = {
  render: (args, context) => {
    let state = notes.initialState();
    return screen((update) => notesApp(state, (next) => { state = next; update(); }), { appearance: appearanceOf(context) });
  },
};
