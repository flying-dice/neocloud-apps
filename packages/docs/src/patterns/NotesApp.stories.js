import { notesApp, notes } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * The Notes app the four demos build (`apps/shell-vanilla`, `shell-svelte`, `shell-react`, `shell-vue`), live: tap a
 * folder, a note, the ⋯ menus and compose; go back with the back button or a swipe from the left edge. It is the
 * blueprint every NeoCloud app follows:
 *
 * - **Folders**: a list of places on the grey ground, each with its symbol, a count and a chevron. Compose in the bar.
 * - **A folder's notes**: search under the bar, Pinned first, each row its title over the date and first line. ⋯ sorts.
 * - **A note**: the text itself, editable; its first line is its title. ⋯ pins or deletes it; deleting goes back.
 *
 * The state is one object (`@neocloud/shell/demo/notes.js`); every change returns the next state and the screens follow
 * it. The stack animates screens in and out as they appear and go.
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
