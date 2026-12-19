import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-screen>`: one screen in an `nc-stack`: its bar (title, back button, `nc-bar-item`s, `nc-search`), its ground and
 * its content (the children). The content scrolls under the bar.
 *
 * | Attribute | |
 * | --- | --- |
 * | `title` | the bar's title; empty on a page for one thing (the back button says where you came from) |
 * | `ground` | `grouped` (grey, the default: lists of places, settings) or `plain` (white: a page of text) |
 * | `large-title` | a large title, in a stack with `bar="large"` |
 * | `tint-color` | this screen's tint, for its buttons, symbols and controls (a Reminders list in its own colour) |
 *
 * An `[autofocus]` field inside it is focused as the screen comes on top, straight after the tap that opened it, so
 * iOS brings the keyboard up (a new note opens ready to type).
 */
export default { title: 'Shell/Screen', tags: ['autodocs'], parameters: screenStory, globals: screenGlobals };

export const Grouped = {
  render: (args, context) => screen(html`<nc-stack><nc-screen title="Folders"><nc-list><nc-section header="iCloud">
    <nc-row text="Notes" symbol="folder" value="3" accessory="chevron"></nc-row><nc-row text="Work" symbol="folder" value="3" accessory="chevron"></nc-row>
  </nc-section></nc-list></nc-screen></nc-stack>`, { appearance: appearanceOf(context) }),
};
export const Plain = {
  render: (args, context) => screen(html`<nc-stack><nc-screen title="Folders"></nc-screen><nc-screen title="" ground="plain">
    <nc-content><p class="nc-meta center">19 December 2026 at 09:30</p><p>Shopping<br>Milk, eggs, coffee beans</p></nc-content>
  </nc-screen></nc-stack>`, { appearance: appearanceOf(context) }),
};
