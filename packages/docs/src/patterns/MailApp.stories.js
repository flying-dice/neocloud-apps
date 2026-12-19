import { html } from 'lit';
import { mailboxes, messages, inboxRef } from './mail-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * A mail app, as iOS 18's Mail is built and as NeoCloud builds it: Mailboxes › a mailbox › a message, with compose in a
 * sheet. Swipe actions, selecting messages and the compose sheet have pages of their own (Patterns/Swipe actions and
 * context menus, Patterns/Edit mode and selection, Patterns/Sheets, alerts and confirmations); the iPad layout is in
 * Patterns/iPad split view.
 *
 * | Screen | iOS 18 Mail | NeoCloud |
 * | --- | --- | --- |
 * | **Mailboxes** | a list of places on grey: each mailbox's symbol, name, unread count, chevron | `nc-list` of `nc-row symbol value accessory="chevron"`; compose in the bar |
 * | **A mailbox** | messages edge to edge on white: sender in bold, time and chevron, subject, two lines of preview, the blue unread dot | `nc-message-row`s with `lines="2"`, `unread`, `chevron`, on `ground="plain"` |
 * | **Searching** | the field under the title; while searching, Cancel and a scope bar (All Mailboxes, Current Mailbox) | `nc-search` with `shows-cancel-button`, `scope-button-titles`, `shows-scope-bar` |
 * | **A message** | who and when, the subject, the body; Reply, Trash and Move in a toolbar | `nc-content` on white; reply and trash in the bar |
 *
 * **In SwiftUI** you'd write `List(selection:)` of a custom row inside a `NavigationStack`, `.searchable(text:scopes:)`
 * for the search, `.swipeActions` for the swipes and a `ToolbarItem(placement: .bottomBar)` for compose. Here a mailbox
 * is a `nc-collection-view` of `nc-message-row`s: the kit's list with a diffable data source, for a long, changing
 * mailbox. In an `nc-list` the rows swipe too: give each `<nc-action swipe="trailing">` children (Shell/List).
 *
 * ```svelte
 * <nc-screen title="Inbox" ground="plain" data-screen="mailbox">
 *   <nc-bar-item system-item="compose" aria-label="New Message" onclick={() => (composing = true)}></nc-bar-item>
 *   <nc-search placeholder="Search" onsearch={(e) => (query = e.detail.text)}></nc-search>
 *   <nc-collection-view list-appearance="plain" scrolls="false" {@attach inbox(messages)}
 *     onselect={(e) => open(e.target.dataset.id)}></nc-collection-view>
 * </nc-screen>
 * ```
 *
 * **Where NeoCloud differs on purpose** (Guidelines/Style guide): compose is the outermost item in the bar, not in a
 * bottom toolbar; the titles are small; the search field sits on the page's ground under the bar, so searching keeps
 * the title rather than moving the field up into the bar.
 */
export default {
  title: 'Patterns/Mail app',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const mailboxesScreen = html`
  <nc-screen title="Mailboxes" data-screen="mailboxes">
    <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
    <nc-list>
      <nc-section header="iCloud">
        ${mailboxes.map((box) => html`<nc-row text=${box.title} symbol=${box.symbol} value=${box.count ? String(box.count) : ''} accessory="chevron"></nc-row>`)}
      </nc-section>
    </nc-list>
  </nc-screen>`;

/** The mailboxes: a list of places, each with its unread count. */
export const Mailboxes = {
  render: (args, context) => screen(html`<nc-stack>${mailboxesScreen}</nc-stack>`, { appearance: appearanceOf(context) }),
};

/** A mailbox: two-line message rows on white, the unread ones with a blue dot. Swipe a row, or press and hold it. */
export const Mailbox = {
  render: (args, context) => screen(html`<nc-stack>
    ${mailboxesScreen}
    <nc-screen title="Inbox" ground="plain" data-screen="mailbox">
      <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
      <nc-bar-item image="ellipsis.circle" aria-label="More">
        <nc-action title="Select Messages" symbol="checkmark.circle"></nc-action>
        <nc-action title="Filter" symbol="line.3.horizontal.decrease" single subtitle="All Mail">
          <nc-action title="All Mail" checked></nc-action>
          <nc-action title="Unread"></nc-action>
        </nc-action>
      </nc-bar-item>
      <nc-search placeholder="Search"></nc-search>
      <nc-collection-view list-appearance="plain" scrolls="false" ${inboxRef()}></nc-collection-view>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/**
 * Searching: Cancel beside the field and the scope bar under it, the results filtered as the person types. Show them
 * while the person searches (set them on `textDidBeginEditing`, and while there is text), and on `cancelButtonClicked`
 * clear the text and take them away. The scope bar fires `selectedScopeButtonIndexDidChange` ({ selectedScope }).
 */
export const Searching = {
  render: (args, context) => screen(html`<nc-stack>
    ${mailboxesScreen}
    <nc-screen title="Inbox" ground="plain" data-screen="mailbox">
      <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
      <nc-search placeholder="Search" .text=${'dns'} shows-cancel-button scope-button-titles="All Mailboxes, Current Mailbox" shows-scope-bar></nc-search>
      <nc-collection-view list-appearance="plain" scrolls="false" ${inboxRef(messages.filter((m) => /dns/i.test(m.subject + m.preview)))}></nc-collection-view>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/**
 * A message: a reading page on white. Reply (a menu of Reply, Reply All and Forward) and Trash are in the bar; the
 * bar's title is empty, since the back button names the mailbox.
 */
export const Message = {
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="Inbox" ground="plain" data-screen="mailbox"></nc-screen>
    <nc-screen title="" ground="plain" data-screen="message">
      <nc-bar-item image="arrowshape.turn.up.left" aria-label="Reply">
        <nc-action title="Reply" symbol="arrowshape.turn.up.left"></nc-action>
        <nc-action title="Reply All"></nc-action>
        <nc-action title="Forward"></nc-action>
      </nc-bar-item>
      <nc-bar-item system-item="trash" aria-label="Trash"></nc-bar-item>
      <nc-content>
        <p class="nc-meta">Shockwave · Today at 09:41</p>
        <h1>Cluster upgrade tonight</h1>
        <p class="nc-meta">To: Platform team</p>
        <hr>
        <p>The control plane moves to the new release at 22:00. Expect a minute or two without the API while it restarts.</p>
        <p>Nothing to do on your side: the apps reconnect by themselves. If one doesn't, check the status page and reply here.</p>
      </nc-content>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};
