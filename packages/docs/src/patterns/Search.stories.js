import { notesApp, notes, stateAfter } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * Search lives under the bar (`<nc-search>` in the screen), on the page's ground, and filters the list as the person
 * types. When nothing matches, say so where the list was, with what to try next (`ui-content-unavailable-view`).
 * An empty place says what it would hold and how to add the first thing.
 */
export default {
  title: 'Patterns/Search and empty states',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const of = (state) => (args, context) => screen(notesApp(state), { appearance: appearanceOf(context) });

export const Searching = { render: of(stateAfter([notes.openFolder, 'all'], [notes.search, 'list'])) };
export const NoResults = { render: of(stateAfter([notes.openFolder, 'all'], [notes.search, 'quarterly'])) };
export const EmptyFolder = { render: of(stateAfter([notes.remove, 9], [notes.openFolder, 'ideas'])) };
