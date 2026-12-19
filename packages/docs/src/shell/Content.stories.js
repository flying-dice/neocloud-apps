import { html } from 'lit';
import { panel, appearanceOf } from '../frames.js';

/**
 * `<nc-content>`: a page of text on its screen (a note, a message, an article): the system's body type and colours,
 * inset from the screen's edges and kept to a readable width. Write plain HTML inside it:
 *
 * | Element | |
 * | --- | --- |
 * | `h1`, `h2` | the title, a heading |
 * | `p`, `ul`, `ol`, `a`, `hr` | text, lists, links (in the tint), a rule |
 * | `.nc-meta` | a line of secondary text: who, when; `.nc-meta.center` for the date over a note |
 * | `textarea` | text the person edits (a note): it takes the page's type and grows as they type |
 */
export default {
  title: 'Shell/Content',
  tags: ['autodocs'],
};

export const ReadingPage = {
  render: (args, context) => panel(html`<nc-content>
    <p class="nc-meta">From Shockwave · Today at 09:41</p>
    <h1>Cluster upgrade tonight</h1>
    <hr>
    <p>The control plane moves to the new release at 22:00. Expect a minute or two without the API while it restarts.</p>
    <h2>What to do</h2>
    <ul><li>Nothing: the apps reconnect by themselves.</li><li>Check the <a href="#">status page</a> if one doesn't.</li></ul>
  </nc-content>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain', align: 'stretch' }),
};
export const EditableNote = {
  render: (args, context) => panel(html`<nc-content>
    <p class="nc-meta center">19 December 2026 at 09:30</p>
    <textarea aria-label="Note" placeholder="Start typing" style="min-height:200px">Shopping
Milk, eggs, coffee beans
Batteries for the remote</textarea>
  </nc-content>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain', align: 'stretch' }),
};
