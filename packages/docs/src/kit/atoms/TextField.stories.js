import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });
/** A text field with no border sits on a row's white, as in a form. */
const field = (content) => html`<div style="background:var(--ui-color-secondary-system-grouped-background);border-radius:10px;padding:11px 16px">${content}</div>`;

/**
 * `<ui-text-field>`: UITextField, one line of text the person types (a name, a host, a password). In a form it has no
 * border and sits in a row; `border-style="roundedRect"` draws the field on its own, outside a list. For several lines
 * use `<ui-text-view>`; for search, `<nc-search>` in a screen or `<ui-search-text-field>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text` | the text |
 * | `placeholder` | grey text while it is empty: say what goes in it |
 * | `border-style` | `none` (default), `roundedRect`, `line`, `bezel` |
 * | `clear-button-mode` | `never` (default), `whileEditing`, `unlessEditing`, `always` |
 * | `left-view-mode`, `right-view-mode` | when the `left-view` and `right-view` slots show: `never` (default), `always`, `whileEditing`, `unlessEditing` |
 * | `is-secure-text-entry` | hides the text (a password) |
 * | `keyboard-type` | `default`, `emailAddress`, `URL`, `numberPad`, `decimalPad`, `phonePad`… |
 * | `return-key-type` | `default`, `done`, `go`, `next`, `search`, `send`… |
 * | `autocapitalization-type` | `sentences` (default), `words`, `allCharacters`, `none` |
 * | `autocorrection-type`, `spell-checking-type` | `default`, `yes`, `no` (use `no` for hosts, keys and identifiers) |
 * | `font`, `text-color`, `text-alignment` | the text's style |
 * | `clears-on-begin-editing` | empties the field when editing starts |
 * | `disabled` | can't be edited (it is drawn unchanged) |
 *
 * Events: `editingChanged` ({ text }) as the person types, `editingDidBegin`, `editingDidEnd` ({ text }),
 * `primaryActionTriggered` and `editingDidEndOnExit` on Return. A `delegate` can refuse an edit
 * (`shouldChangeCharactersIn`) or handle Return (`textFieldShouldReturn`).
 */
export default {
  title: 'UI Kit/Atoms/TextField',
  tags: ['autodocs'],
  render: (args, context) => frame(field(html`<ui-text-field placeholder=${args.placeholder} text=${args.text} ?disabled=${args.disabled} aria-label="Server name"></ui-text-field>`), context),
  args: { placeholder: 'Server name', text: '', disabled: false },
};

/** In a form row, with no border of its own. */
export const InARow = {};
export const WithText = { args: { text: 'staging-eu-1' } };

/** On its own, outside a list. */
export const RoundedRect = {
  render: (args, context) => frame(html`<ui-text-field border-style="roundedRect" placeholder="Folder name" aria-label="Folder name"></ui-text-field>`, context),
};

/** The clear button empties the field with a tap. */
export const WithClearButton = {
  render: (args, context) => frame(field(html`<ui-text-field text="db-primary.internal" clear-button-mode="always" autocapitalization-type="none" autocorrection-type="no" aria-label="Host"></ui-text-field>`), context),
};

export const Password = {
  render: (args, context) => frame(field(html`<ui-text-field is-secure-text-entry text="correct horse" placeholder="Password" return-key-type="go" aria-label="Password"></ui-text-field>`), context),
};

/** An email address: the email keyboard, no capitals or corrections. */
export const Email = {
  render: (args, context) => frame(field(html`<ui-text-field keyboard-type="emailAddress" autocapitalization-type="none" autocorrection-type="no" placeholder="name@example.com" aria-label="Email"></ui-text-field>`), context),
};

/** A view in the `left-view` slot, shown when `left-view-mode` says. */
export const WithLeftView = {
  render: (args, context) => frame(html`<ui-text-field border-style="roundedRect" left-view-mode="always" placeholder="Tag" aria-label="Tag">
    <ui-image-view slot="left-view" image="tag" point-size="15" tint-color="secondaryLabel" style="margin-inline-end:6px"></ui-image-view></ui-text-field>`, context),
};
