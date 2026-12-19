import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-activity-sheet-view>`: the share sheet's content (NCActivityViewController): a header naming what's shared, a
 * row of apps to share to, a group of actions (Copy, Print, Save to Files) and Edit Actions. It is drawn by the kit, so
 * the share sheet looks the same in every browser; the browser's own mechanisms do the work where they exist (More
 * opens the Web Share sheet, Messages and Mail open `sms:` and `mailto:`, Copy writes the clipboard).
 *
 * Offer sharing from a Share button (`square.and.arrow.up`) in the bar, or a Share action in an item's menu. **An app
 * doesn't write this element:** it presents a `NCActivityViewController`, which fills this view in from what's shared,
 * puts it in a `<nc-sheet>` 464 pt tall and presents it, and reports what the person chose.
 *
 * ```js
 * const share = new NCActivityViewController(['Migration plan', 'https://notes.neocloud.dev/n/migration-plan']);
 * share.completionWithItemsHandler = (activityType, completed) => { … };
 * share.present();
 * ```
 *
 * | Attribute | |
 * | --- | --- |
 * | `heading` | the header's first line: the link's host, or the shared text |
 * | `subheading` | the second line: the link itself |
 * | `header-image` | the header's SF Symbol (`safari` for a link); none when not set |
 * | `apps` (property) | the app row: `{ title, icon }`, `icon` one of `messages`, `mail`, `notes`, `reminders`, `airdrop`, `more` |
 * | `rows` (property) | the actions: `{ title, image }` (an SF Symbol) |
 *
 * Events (not bubbling): `close` when the close button is tapped, `app` ({ detail: the app }) and `row` ({ detail: the
 * row }) when one is chosen, `editActions` for Edit Actions.
 */
export default {
  title: 'NC Kit/Organisms/Activity Sheet View',
  tags: ['autodocs'],
};

const apps = [
  { title: 'Messages', icon: 'messages' },
  { title: 'Mail', icon: 'mail' },
  { title: 'Notes', icon: 'notes' },
  { title: 'More', icon: 'more' },
];
const rows = [
  { title: 'Copy', image: 'doc.on.doc' },
  { title: 'Print', image: 'printer' },
  { title: 'Save to Files', image: 'folder' },
];

/** The note being shared, under the sheet. */
const note = html`<nc-stack>
  <nc-screen title="Server Notes"></nc-screen>
  <nc-screen title="" ground="plain">
    <nc-bar-item image="square.and.arrow.up" aria-label="Share"></nc-bar-item>
    <nc-content>
      <p class="nc-meta center">Today at 09:41</p>
      <h2>Migration plan</h2>
      <p>Move the DNS zone to vos-eu before the mail records, so nothing bounces while the MX records change.</p>
    </nc-content>
  </nc-screen>
</nc-stack>`;

/** Sharing a link to a note: the link's host and address in the header, Safari's symbol beside them. */
export const ShareALink = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${note}
    <nc-sheet presented detents="464">
      <nc-activity-sheet-view heading="notes.neocloud.dev" subheading="notes.neocloud.dev/n/migration-plan" header-image="safari"
        .apps=${apps} .rows=${rows}></nc-activity-sheet-view>
    </nc-sheet>`, { appearance: appearanceOf(context) }),
};

/** Sharing text: the text as the heading, no header symbol, and only Messages, Mail and Copy. */
export const ShareText = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${note}
    <nc-sheet presented detents="464">
      <nc-activity-sheet-view heading="Migration plan" .headerImage=${null}
        .apps=${apps.slice(0, 2)} .rows=${rows.slice(0, 1)}></nc-activity-sheet-view>
    </nc-sheet>`, { appearance: appearanceOf(context) }),
};
