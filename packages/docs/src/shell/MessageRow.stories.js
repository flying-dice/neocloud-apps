import { html } from 'lit';
import { panel, appearanceOf } from '../frames.js';

/**
 * `<nc-message-row>`: a message, as Mail lists it, or a conversation, as Messages does: the sender's picture, their
 * name in bold with the time on its line, and the preview beneath. Use it in a `plain` list.
 *
 * | Attribute | |
 * | --- | --- |
 * | `name` | the sender (or the conversation) |
 * | `subject` | a bold second line (Mail's) |
 * | `subtitle` | the preview |
 * | `time` | when, as the list shows it (09:41, Yesterday) |
 * | `avatar` | a picture URL, or nothing for the sender's initials |
 * | `lines` | `2`: the preview always takes two lines, as Mail's |
 * | `unread` | the blue dot |
 * | `chevron` | a chevron after the time |
 * | `current` | the open row |
 *
 * A tap fires `select`. In edit mode (`<nc-list editing>`), `accessories="multiselect"` gives it the selection circle,
 * filled while it is `current` (Patterns/Edit mode and selection).
 */
export default {
  title: 'Shell/Message row',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-list appearance="plain" style="width:100%"><nc-section>
    <nc-message-row name="Shockwave" subject="Cluster upgrade tonight" subtitle="The control plane moves to the new release at 22:00. Expect a minute or two without the API." time="09:41" lines="2" unread chevron></nc-message-row>
    <nc-message-row name="Soundwave" subject="Logs from the overnight run" subtitle="Attached the logs from the overnight batch. Two retries on the DNS sync, otherwise clean." time="08:12" lines="2" chevron></nc-message-row>
    <nc-message-row name="Starscream" subtitle="Tried the shell in React and Vue this afternoon." time="Yesterday"></nc-message-row>
  </nc-section></nc-list>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain', align: 'stretch' }),
};

export const Default = {};
