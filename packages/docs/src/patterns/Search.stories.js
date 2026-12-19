import { notesApp, notes, stateAfter } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * Search lives under the bar (`<nc-search>` in the screen), on the page's ground, and filters the list as the person
 * types. When nothing matches, say so where the list was, with what to try next (`nc-content-unavailable-view`), in
 * iOS's words: No Results for “quarterly”, Check the spelling or try a new search. An empty place says what it would
 * hold and how to add the first thing.
 *
 * In SwiftUI this is `.searchable(text:)` with `ContentUnavailableView.search(text:)`. iOS also shows Cancel beside the
 * field while searching, and Mail a scope bar under it: `shows-cancel-button` and `scope-button-titles` with
 * `shows-scope-bar` (Patterns/Mail app › Searching). Settings lists its results with where each one is as the second
 * line (Patterns/Settings app › Searching). Unlike iOS, the field stays on the ground under the bar while searching.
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
