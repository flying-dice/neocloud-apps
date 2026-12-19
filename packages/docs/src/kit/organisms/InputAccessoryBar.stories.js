import { html } from 'lit';
import { panel, screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-input-accessory-bar>`: an input accessory view (NCResponder.inputAccessoryView) as a formatting bar: a toolbar
 * docked above the keyboard while a text field or text view is being edited, as Notes shows checklist, attachment
 * and markup buttons there. It sits at the foot of the window and rises with the keyboard; with a hardware keyboard (or
 * none showing) it rests at the window's bottom edge.
 *
 * Use it for the tools that act on the text being typed (formatting, inserting an attachment, a checklist). Commands
 * for the screen as a whole (Done, share, delete) belong in the bar at the top, with Done outermost. Put it in the
 * window (`<nc-app>`), beside the stack, and fill it with `<nc-bar-button-item>`s: image items (`image`, an SF Symbol),
 * and `system-item="flexibleSpace"` to push the next items to the trailing edge.
 *
 * | Attribute | |
 * | --- | --- |
 * | `active` | shown (on by default); without a `responder` it shows whenever this is set |
 * | `responder` (property) | the field it belongs to (a NCResponderInputAccessory): it shows only while that field is first responder |
 *
 * Its items fire their own events: a `<nc-bar-button-item>` fires `primaryActionTriggered` when tapped (or runs its
 * `primaryAction`), or opens its `menu`.
 */
export default {
  title: 'NC Kit/Organisms/Input Accessory Bar',
  tags: ['autodocs'],
};

const items = html`
  <nc-bar-button-item image="bold" aria-label="Bold"></nc-bar-button-item>
  <nc-bar-button-item image="italic" aria-label="Italic"></nc-bar-button-item>
  <nc-bar-button-item image="underline" aria-label="Underline"></nc-bar-button-item>
  <nc-bar-button-item image="list.bullet" aria-label="Bulleted List"></nc-bar-button-item>
  <nc-bar-button-item system-item="flexibleSpace"></nc-bar-button-item>
  <nc-bar-button-item image="paperclip" aria-label="Attach File"></nc-bar-button-item>
  <nc-bar-button-item image="camera" aria-label="Take Photo"></nc-bar-button-item>`;

/** The bar on its own: formatting buttons at the leading edge, attachments pushed to the trailing edge. */
export const FormattingBar = {
  render: (args, context) => panel(html`<nc-input-accessory-bar>${items}</nc-input-accessory-bar>`,
    { appearance: appearanceOf(context), height: 44, padding: 0, ground: 'plain' }),
};

/** In a note being edited: the bar at the foot of the window, Done in the bar at the top. */
export const InANoteEditor = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Server Notes"></nc-screen>
      <nc-screen title="" ground="plain">
        <nc-bar-item system-item="done" prominent aria-label="Done"></nc-bar-item>
        <nc-bar-item image="square.and.arrow.up" aria-label="Share"></nc-bar-item>
        <nc-content>
          <p class="nc-meta center">Today at 09:41</p>
          <textarea aria-label="Note">Migration plan

Move the DNS zone to vos-eu before the mail records, so nothing bounces while the MX records change.

Lower the TTLs to 300 the day before.</textarea>
        </nc-content>
      </nc-screen>
    </nc-stack>
    <nc-input-accessory-bar>${items}</nc-input-accessory-bar>`, { appearance: appearanceOf(context) }),
};
