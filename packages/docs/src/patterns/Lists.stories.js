import { html } from 'lit';
import { notesApp, notes, stateAfter } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * The two kinds of list every app has, and a settings list.
 *
 * **A list of places** (folders, mailboxes, lists of lists) sits on the grey ground in rounded groups. Each row: the
 * place's symbol in the tint, its name, a count in grey, a chevron. Group the places under short headers (iCloud,
 * On My iPhone).
 *
 * **A list of items** (notes, messages, assistants) puts its search field under the bar, its pinned items in a section
 * of their own at the top, and each row's title over a grey second line (when, then the start of its text). No
 * chevrons: the whole row opens the item (Mail's message rows are the exception: iOS 18 draws a small chevron after
 * the time, `nc-message-row chevron`).
 *
 * **Settings** mixes switches, values that open a choice (with a chevron), and a destructive action in its own group at
 * the end, with a footer saying what it does.
 */
export default {
  title: 'Patterns/Lists',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const of = (state) => (args, context) => screen(notesApp(state), { appearance: appearanceOf(context) });

export const ListOfPlaces = { render: of(notes.initialState()) };
export const ListOfItems = { render: of(stateAfter([notes.openFolder, 'work'])) };
export const Settings = {
  render: (args, context) => screen(html`
    <nc-stack>
      <nc-screen title="Settings">
        <nc-list>
          <nc-section header="Sync" footer="Notes on iCloud are kept up to date on every device signed in to it.">
            <nc-row text="Sync" symbol="arrow.triangle.2.circlepath" tile="systemBlue" accessory="switch" on></nc-row>
            <nc-row text="Default Folder" value="Notes" accessory="chevron"></nc-row>
          </nc-section>
          <nc-section header="Viewing">
            <nc-row text="Sort Notes By" value="Date Edited" accessory="chevron"></nc-row>
            <nc-row text="Lines in Preview" value="2" accessory="chevron"></nc-row>
            <nc-row text="Show Note Count" accessory="switch"></nc-row>
          </nc-section>
          <nc-section footer="Deleted notes stay in Recently Deleted for 30 days.">
            <nc-row text="Delete All Notes" destructive></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>`, { appearance: appearanceOf(context) }),
};
