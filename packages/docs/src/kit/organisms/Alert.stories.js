import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-alert-controller>` with `<nc-alert-action>`s: NCAlertController and NCAlertAction. An alert asks the person to
 * decide something before they go on (delete a folder, discard a draft); an action sheet offers a choice of what to do
 * with the thing they're on (share, move or delete a note). Put the controller in the window (`<nc-app>`), beside the
 * `<nc-stack>`, and set `presented` to show it: it dims the screen behind it and takes the taps until an action is
 * chosen.
 *
 * - **Alert** for a question with two or three answers. Two actions sit side by side, the cancel action on the leading
 *   side; three or more stack, with cancel last.
 * - **Action sheet** (`preferred-style="actionSheet"`) for a list of things to do. On a phone it rises from the bottom
 *   with Cancel in its own group; on an iPad it is a popover pointing at `source` (Cancel is left out, as UIKit does).
 * - **Confirming a delete**: name the thing in the title, say what happens in the message, make the delete action
 *   `destructive` (red) and add a `cancel` action. Don't mark the destructive action `preferred`.
 *
 * For a menu of commands that doesn't need an answer before anything else can happen, use a pull-down
 * (`<nc-bar-item>` with `<nc-action>`s) instead.
 *
 * | `<nc-alert-controller>` | |
 * | --- | --- |
 * | `title` | the question, short (headline) |
 * | `message` | what will happen, in a sentence (footnote) |
 * | `preferred-style` | `alert` (the default) or `actionSheet` |
 * | `presented` | shown; the controller clears it when an action is chosen |
 * | `source` (property) | the element an iPad action sheet points at |
 * | `<nc-text-field>` children | text fields in an alert (a folder's name; `addTextField(configure)` in code): the first takes focus, and Return chooses the preferred action |
 *
 * | `<nc-alert-action>` | |
 * | --- | --- |
 * | `title` | the button's label: a verb (Delete, Rename), not Yes or OK where a verb fits |
 * | `action-style` | `default`, `cancel` (bold, unless another action is preferred) or `destructive` (red) |
 * | `preferred` | bold, and chosen by Return in a text field |
 * | `is-enabled` | `false` dims it and it can't be chosen |
 *
 * Events: `actionTriggered` ({ title, style, index }) on the controller when an action is chosen, after it dismisses;
 * `didDismiss` as it goes. In code:
 *
 * ```js
 * const alert = new NCAlertController({ title: 'Delete “Server Notes”?', message, preferredStyle: 'alert' });
 * alert.addAction(new NCAlertAction({ title: 'Cancel', style: 'cancel' }));
 * alert.addAction(new NCAlertAction({ title: 'Delete', style: 'destructive', handler: deleteFolder }));
 * app.append(alert);   // the <nc-app>
 * alert.present();
 * ```
 */
export default {
  title: 'NC Kit/Organisms/Alert',
  tags: ['autodocs'],
};

/** The screen the alerts are presented over: a Notes folder. */
const notes = html`<nc-stack>
  <nc-screen title="Server Notes">
    <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
    <nc-list>
      <nc-section header="Pinned">
        <nc-row text="Migration plan" subtitle="09:41  Move the DNS zone before the mail records" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section header="Today">
        <nc-row text="Backup schedule" subtitle="08:12  Nightly at 02:00, kept for 30 days" accessory="chevron"></nc-row>
        <nc-row text="Certificates to renew" subtitle="07:55  api, mail and the status page" accessory="chevron"></nc-row>
        <nc-row text="Container limits" subtitle="Yesterday  Raise the build runner to 4 GB" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>`;

/** A question with one answer: something the person needs to know before they go on. */
export const Alert = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented title="Can't Sync Notes" message="The server didn't answer. Your changes are kept on this device and sync when it's back.">
      <nc-alert-action title="OK" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** Confirming a delete: the thing named in the title, what happens in the message, Delete in red beside Cancel. */
export const ConfirmDelete = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented title="Delete “Server Notes”?" message="This folder and its 4 notes will be deleted from all your devices.">
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** Three answers stack, with Cancel last. */
export const StackedActions = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented title="Unsaved Changes" message="“Migration plan” has changes that haven't been saved to the server.">
      <nc-alert-action title="Save" preferred></nc-alert-action>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** An alert that asks for a name: a text field, with the preferred action chosen by Return. */
export const WithTextField = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented title="New Folder" message="Enter a name for this folder.">
      <nc-text-field placeholder="Name" text="Runbooks"></nc-text-field>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Save" preferred></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** An action sheet: what to do with the note, the destructive action in red, Cancel in its own group. */
export const ActionSheet = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented preferred-style="actionSheet" title="Migration plan" message="Edited today at 09:41">
      <nc-alert-action title="Share Note"></nc-alert-action>
      <nc-alert-action title="Move to Folder"></nc-alert-action>
      <nc-alert-action title="Duplicate"></nc-alert-action>
      <nc-alert-action title="Delete Note" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};

/** Confirming a delete with an action sheet, as Notes does from a toolbar: no title, a short message, one red action. */
export const ConfirmDeleteSheet = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`${notes}
    <nc-alert-controller presented preferred-style="actionSheet" message="This note will be deleted from all your devices.">
      <nc-alert-action title="Delete Note" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>`, { appearance: appearanceOf(context) }),
};
