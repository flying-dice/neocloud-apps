import { html } from 'lit';
import { inboxRef } from './mail-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * What a screen presents over itself: a **sheet** for a task that stands apart (compose a message, a new contact, a
 * reminder's details), an **alert** for a question that must be answered first (delete this folder?), and an **action
 * sheet** for a choice of what to do (discard or save a draft). Each goes in the window, `<nc-app>`, beside the
 * `<nc-stack>`; your state says whether it is `presented`.
 *
 * | SwiftUI | NeoCloud |
 * | --- | --- |
 * | `.sheet(isPresented:) { NavigationStack { … } }` | `<nc-sheet presented>` holding its own `<nc-stack>` and `<nc-screen>` |
 * | `.presentationDetents([.medium, .large])`, `.presentationDragIndicator(.visible)` | `detents="medium,large"`, `prefers-grabber-visible` |
 * | `ToolbarItem(placement: .cancellationAction)` / `.confirmationAction` | `<nc-bar-item system-item="cancel" placement="leading">` / `<nc-bar-item … prominent>` |
 * | `.interactiveDismissDisabled(hasChanges)` | `is-modal-in-presentation`, then ask on `didAttemptToDismiss` |
 * | `.alert(title, isPresented:) { Button("Delete", role: .destructive) … } message: { … }` | `<nc-alert-controller presented title message>` with `<nc-alert-action action-style="destructive">` |
 * | `.alert` with a `TextField` | an `<nc-text-field>` inside the alert controller |
 * | `.confirmationDialog(title, isPresented:, titleVisibility:)` | `<nc-alert-controller preferred-style="actionSheet">` |
 * | `@Environment(\.dismiss)` | set your state so it is no longer `presented` (or call `dismiss()`) |
 *
 * ```svelte
 * <nc-app>
 *   <nc-stack>…</nc-stack>
 *   <nc-sheet presented={composing || undefined} is-modal-in-presentation={draft.changed || undefined}
 *     ondidDismiss={() => (composing = false)} ondidAttemptToDismiss={() => (askToDiscard = true)}>
 *     <nc-stack>
 *       <nc-screen title="New Message" ground="plain">
 *         <nc-bar-item system-item="cancel" placement="leading" onclick={cancel}></nc-bar-item>
 *         <nc-bar-item title="Send" prominent disabled={!draft.to || undefined} onclick={send}></nc-bar-item>
 *         …
 *       </nc-screen>
 *     </nc-stack>
 *   </nc-sheet>
 *   <nc-alert-controller preferred-style="actionSheet" presented={askToDiscard || undefined} onactionTriggered={(e) => choose(e.detail.title)}>
 *     <nc-alert-action title="Delete Draft" action-style="destructive"></nc-alert-action>
 *     <nc-alert-action title="Save Draft"></nc-alert-action>
 *     <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
 *   </nc-alert-controller>
 * </nc-app>
 * ```
 *
 * **The rules, as iOS 18 has them.** A sheet's bar has Cancel leading and the confirming action trailing in bold
 * (Done, Save, Send), disabled until the form can be saved; nothing at its foot. Swiping a sheet down cancels it, so
 * a sheet with changes is `is-modal-in-presentation` and Cancel asks first. An alert names the thing in its title,
 * says what happens in its message, puts Cancel on the leading side of two buttons and makes the destructive action
 * red, never the preferred one. Every element is shown on its own in NC Kit/Organisms/Sheet and NC Kit/Organisms/Alert.
 */
export default {
  title: 'Patterns/Sheets, alerts and confirmations',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const inbox = html`<nc-stack>
  <nc-screen title="Mailboxes" data-screen="mailboxes"></nc-screen>
  <nc-screen title="Inbox" ground="plain" data-screen="mailbox">
    <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
    <nc-search placeholder="Search"></nc-search>
    <nc-collection-view list-appearance="plain" scrolls="false" ${inboxRef()}></nc-collection-view>
  </nc-screen>
</nc-stack>`;

/** A labelled field, as Mail's To: and Subject: lines: the label is the text field's left view. */
const field = (label, text = '', keyboard = 'default') => html`<nc-row>
  <nc-text-field style="width:100%" left-view-mode="always" keyboard-type=${keyboard} .text=${text}>
    <nc-label slot="left-view" text=${label} text-color="secondaryLabel" style="margin-inline-end:6px"></nc-label>
  </nc-text-field>
</nc-row>`;

const compose = (to = '', subject = '') => html`
  <nc-sheet detents="large" presented ?is-modal-in-presentation=${!!(to || subject)}>
    <nc-stack>
      <nc-screen title="New Message" ground="plain">
        <nc-bar-item system-item="cancel" placement="leading"></nc-bar-item>
        <nc-bar-item title="Send" prominent ?disabled=${!to}></nc-bar-item>
        <nc-list appearance="plain">
          <nc-section>
            ${field('To:', to, 'emailAddress')}
            ${field('Cc/Bcc, From:', '', 'emailAddress')}
            ${field('Subject:', subject)}
          </nc-section>
        </nc-list>
        <nc-content>
          <textarea aria-label="Message" style="min-height:40vh" .value=${to ? 'Moving the zone to vos-eu on Saturday. Lower the TTLs to 300 the day before.' : ''}></textarea>
        </nc-content>
      </nc-screen>
    </nc-stack>
  </nc-sheet>`;

/** Compose, as a large sheet over the mailbox: Cancel, the title, Send (disabled until there is a recipient). */
export const ComposeSheet = {
  render: (args, context) => screen(html`${inbox}${compose()}`, { appearance: appearanceOf(context) }),
};

/**
 * Cancel on a draft with changes asks what to do with it, as an action sheet over the sheet: Delete Draft in red,
 * Save Draft, and Cancel to keep writing.
 */
export const DiscardDraft = {
  render: (args, context) => screen(html`${inbox}${compose('Shockwave', 'DNS move')}
    <nc-alert-controller preferred-style="actionSheet" presented>
      <nc-alert-action title="Delete Draft" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Save Draft"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/**
 * A reminder's details, in a large sheet: its title and notes, then switches that reveal what they turn on (the date
 * switch adds the date picker), a pop-up choice (Priority) and a value that opens a list (List). In SwiftUI, a `Form`
 * of `Toggle`s, a `Picker` (its menu style) and a `NavigationLink`.
 */
export const DetailsSheet = {
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Reminders" ground="plain">
        <nc-bar-item system-item="add" aria-label="New Reminder"></nc-bar-item>
        <nc-list appearance="plain"><nc-section>
          <nc-row text="Renew the TLS certificates" subtitle="Today"></nc-row>
          <nc-row text="Back up the DNS zone"></nc-row>
        </nc-section></nc-list>
      </nc-screen>
    </nc-stack>
    <nc-sheet detents="large" presented>
      <nc-stack>
        <nc-screen title="Details">
          <nc-bar-item system-item="cancel" placement="leading"></nc-bar-item>
          <nc-bar-item system-item="done" prominent></nc-bar-item>
          <nc-list>
            <nc-section>
              <nc-row><nc-text-field style="width:100%" .text=${'Renew the TLS certificates'} aria-label="Title"></nc-text-field></nc-row>
              <nc-row><nc-text-field style="width:100%" placeholder="Notes"></nc-text-field></nc-row>
            </nc-section>
            <nc-section>
              <nc-row text="Date" subtitle="Today" symbol="calendar" tile="systemRed" accessory="switch" on></nc-row>
              <nc-row><nc-date-picker preferred-date-picker-style="inline" .date=${new Date(2026, 11, 19)} style="width:100%"></nc-date-picker></nc-row>
              <nc-row text="Time" symbol="clock" tile="systemBlue" accessory="switch"></nc-row>
            </nc-section>
            <nc-section>
              <nc-row text="List" symbol="list.bullet" tile="systemBlue" value="Reminders" accessory="chevron"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </nc-sheet>`, { appearance: appearanceOf(context) }),
};

/** Deleting something that can't be brought back: the alert names it, says what happens, and Delete is red. */
export const ConfirmDelete = {
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Mailboxes">
        <nc-bar-item system-item="done" prominent></nc-bar-item>
        <nc-list editing>
          <nc-section header="Folders">
            <nc-row text="Invoices" symbol="folder" accessory="delete"></nc-row>
            <nc-row text="Runbooks" symbol="folder" accessory="delete"></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
    <nc-alert-controller presented title="Delete “Runbooks”?" message="Its 12 messages move to Trash.">
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** A name for something new, asked in an alert with a text field (Notes' New Folder): Save is chosen by Return. */
export const NameInAlert = {
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Mailboxes">
        <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
        <nc-list><nc-section header="iCloud">
          <nc-row text="Inbox" symbol="tray" value="2" accessory="chevron"></nc-row>
          <nc-row text="Archive" symbol="archivebox" accessory="chevron"></nc-row>
        </nc-section></nc-list>
      </nc-screen>
    </nc-stack>
    <nc-alert-controller presented title="New Mailbox" message="Enter a name for this mailbox.">
      <nc-text-field placeholder="Name"></nc-text-field>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Save" preferred></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};
