import { html } from 'lit';
import { messages } from './mail-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * Edit mode: the person picks several rows and acts on them together (Mail's Select Messages, Reminders' Select
 * Reminders), or edits the list itself (deleting folders, a contact's phone numbers).
 *
 * **Selecting.** In SwiftUI you'd write `List(selection: $selected)` with an `EditButton()` (or
 * `.environment(\.editMode, $editMode)`), and the actions on the selection in
 * `.toolbar { ToolbarItemGroup(placement: .bottomBar) { … } }`. Here:
 *
 * - Enter it from the ⋯ menu (Select Messages), as Notes and Reminders do; while it lasts the bar is **Select All**
 *   (leading), the count as the title ("2 Selected") and **Done** (trailing, bold).
 * - `<nc-list editing>` shows each row's editing accessories. Give the rows `accessories="multiselect"` for the
 *   selection circle, and mark the chosen ones `current`: your state owns the selection, as `List(selection:)`'s
 *   binding does, and a tap fires `select` for you to toggle it.
 * - The actions on the selection go in the stack's toolbar (`<nc-stack toolbar>` and `<nc-bar-item placement="toolbar">`),
 *   disabled while nothing is chosen. This is the one place a NeoCloud screen has a bottom toolbar.
 *
 * ```svelte
 * <nc-stack toolbar={selecting || undefined}>
 *   <nc-screen title={selected.size ? `${selected.size} Selected` : 'Select Messages'} ground="plain">
 *     <nc-bar-item title="Select All" placement="leading" onclick={selectAll}></nc-bar-item>
 *     <nc-bar-item system-item="done" prominent onclick={() => (selecting = false)}></nc-bar-item>
 *     <nc-list appearance="plain" editing={selecting || undefined}>
 *       <nc-section>
 *         {#each messages as m (m.id)}
 *           <nc-message-row accessories="multiselect" name={m.from} subject={m.subject} subtitle={m.preview} time={m.time}
 *             lines="2" current={selected.has(m.id) || undefined} onselect={() => toggle(m.id)}></nc-message-row>
 *         {/each}
 *       </nc-section>
 *     </nc-list>
 *     <nc-bar-item title="Mark" placement="toolbar" disabled={!selected.size || undefined}></nc-bar-item>
 *     <nc-bar-item system-item="flexibleSpace" placement="toolbar"></nc-bar-item>
 *     <nc-bar-item title="Move" placement="toolbar" disabled={!selected.size || undefined}></nc-bar-item>
 *     <nc-bar-item system-item="flexibleSpace" placement="toolbar"></nc-bar-item>
 *     <nc-bar-item title="Trash" placement="toolbar" disabled={!selected.size || undefined}></nc-bar-item>
 *   </nc-screen>
 * </nc-stack>
 * ```
 *
 * **Deleting and adding rows.** In SwiftUI, `.onDelete` and the edit mode's ⊖, or a ⊕ row. Here `accessory="delete"`
 * (the red ⊖) and `accessory="insert"` (the green ⊕) show while the list is `editing`; a tap on the row fires `select`.
 * Confirm a delete that can't be undone (Patterns/Sheets, alerts and confirmations).
 *
 * Not yet: `nc-row` takes no `multiselect` accessory (use `nc-message-row`, or set `accessories` as in
 * Patterns/Reminders app), ⊖ doesn't reveal a Delete button as iOS's does, and rows can't be dragged to reorder.
 */
export default {
  title: 'Patterns/Edit mode and selection',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

/** Selecting messages, live: tap rows to choose them; Select All, then Done. */
export const SelectMessages = {
  render: (args, context) => {
    const selected = new Set(['m2']);
    return screen((update) => {
      const all = selected.size === messages.length;
      const none = !selected.size || undefined;
      return html`<nc-stack toolbar>
        <nc-screen title="Mailboxes" data-screen="mailboxes"></nc-screen>
        <nc-screen title=${selected.size ? `${selected.size} Selected` : 'Select Messages'} ground="plain" data-screen="mailbox">
          <nc-bar-item title=${all ? 'Deselect All' : 'Select All'} placement="leading"
            @click=${() => { if (all) selected.clear(); else messages.forEach((m) => selected.add(m.id)); update(); }}></nc-bar-item>
          <nc-bar-item system-item="done" prominent></nc-bar-item>
          <nc-list appearance="plain" editing>
            <nc-section>
              ${messages.map((m) => html`<nc-message-row accessories="multiselect" name=${m.from} subject=${m.subject} subtitle=${m.preview}
                time=${m.time} lines="2" ?unread=${m.unread} ?current=${selected.has(m.id)}
                @select=${() => { if (selected.has(m.id)) selected.delete(m.id); else selected.add(m.id); update(); }}></nc-message-row>`)}
            </nc-section>
          </nc-list>
          <nc-bar-item title="Mark" placement="toolbar" ?disabled=${none}></nc-bar-item>
          <nc-bar-item system-item="flexibleSpace" placement="toolbar"></nc-bar-item>
          <nc-bar-item title="Move" placement="toolbar" ?disabled=${none}></nc-bar-item>
          <nc-bar-item system-item="flexibleSpace" placement="toolbar"></nc-bar-item>
          <nc-bar-item title="Trash" placement="toolbar" ?disabled=${none}></nc-bar-item>
        </nc-screen>
      </nc-stack>`;
    }, { appearance: appearanceOf(context) });
  },
};

/** Editing a list of places: ⊖ on the folders that can be deleted, the add row last; Done ends it. */
export const DeleteAndAdd = {
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="Mailboxes" data-screen="mailboxes">
      <nc-bar-item system-item="done" prominent></nc-bar-item>
      <nc-list editing>
        <nc-section header="iCloud">
          <nc-row text="Inbox" symbol="tray"></nc-row>
          <nc-row text="Drafts" symbol="doc"></nc-row>
          <nc-row text="Trash" symbol="trash"></nc-row>
        </nc-section>
        <nc-section header="Folders" footer="Deleting a folder moves its messages to Trash.">
          <nc-row text="Invoices" symbol="folder" accessory="delete"></nc-row>
          <nc-row text="Runbooks" symbol="folder" accessory="delete"></nc-row>
          <nc-row text="New Folder" accessory="insert" action></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};
