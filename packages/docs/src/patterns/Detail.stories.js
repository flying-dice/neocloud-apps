import { html } from 'lit';
import { notesApp, notes, stateAfter } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * A page for one thing, on the white ground, inside `nc-content` (the system's body type, inset from the edges, kept
 * to a readable width).
 *
 * **A note** is the text itself, editable, with when it was last edited centred above it. Its actions (pin, delete) are
 * in the bar's ⋯ menu, compose beside it. The bar's title is empty: the back button says where you came from.
 *
 * **A reading page** (a message, an article) leads with a line of who and when (`.nc-meta`), the title (`h1`), a rule
 * (`hr`) and then the text.
 */
export default {
  title: 'Patterns/Detail page',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

export const Note = { render: (args, context) => screen(notesApp(stateAfter([notes.openFolder, 'work'], [notes.open, 5])), { appearance: appearanceOf(context) }) };
export const NewNote = { render: (args, context) => screen(notesApp(stateAfter([notes.openFolder, 'work'], [notes.compose])), { appearance: appearanceOf(context) }) };
export const ReadingPage = {
  render: (args, context) => screen(html`
    <nc-stack>
      <nc-screen title="Inbox" data-screen="inbox"></nc-screen>
      <nc-screen title="" ground="plain">
        <nc-bar-item image="trash" aria-label="Delete"></nc-bar-item>
        <nc-content>
          <p class="nc-meta">From Shockwave · Today at 09:41</p>
          <h1>Cluster upgrade tonight</h1>
          <p class="nc-meta">To the platform team</p>
          <hr>
          <p>The control plane moves to the new release at 22:00. Expect a minute or two without the API while it restarts.</p>
          <p>Nothing to do on your side: the apps reconnect by themselves.</p>
        </nc-content>
      </nc-screen>
    </nc-stack>`, { appearance: appearanceOf(context) }),
};
