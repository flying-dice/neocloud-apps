import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-search>`: the screen's search field. Put it in an `nc-screen`: it sits under the bar on the page's ground, 10 pt
 * below the bar's edge, with the list close under it. Its microphone dictates into it where the browser can.
 *
 * | Attribute | |
 * | --- | --- |
 * | `placeholder` | `Search`, or what is searched (`Search Notes`) |
 * | `text` (property) | the current text, when your state sets it |
 * | `shows-cancel-button` | Cancel beside the field, while the person searches |
 * | `scope-button-titles`, `shows-scope-bar` | a scope bar under the field (`All Mailboxes, Current Mailbox`) |
 *
 * Events: `search` ({ text }) as the text changes; `textDidBeginEditing` and `textDidEndEditing`;
 * `cancelButtonClicked`; `selectedScopeButtonIndexDidChange` ({ selectedScope }). Filter the list as the person types.
 */
export default { title: 'Shell/Search', tags: ['autodocs'], parameters: screenStory, globals: screenGlobals };

export const Default = {
  render: (args, context) => screen(html`<nc-stack><nc-screen title="Work">
    <nc-search placeholder="Search"></nc-search>
    <nc-list><nc-section header="Notes">
      <nc-row text="Review notes" subtitle="Thursday  Move Chats and Assistants onto the shell"></nc-row>
      <nc-row text="Deploy checklist" subtitle="11/12/26  Build, seal, upload, wait for the listener."></nc-row>
    </nc-section></nc-list></nc-screen></nc-stack>`, { appearance: appearanceOf(context) }),
};
