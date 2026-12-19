import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, ground = 'plain') => panel(content, { appearance: appearanceOf(context), align: 'stretch', ground });
const NOTE = `Migration checklist

Move the staging database to the new rack, then rotate its keys in Keychain.
Backups run nightly at 02:00 and are kept for thirty days.`;

/**
 * `<nc-text-view>`: NCTextView, several lines of text, editable (a note, a message, a description) or read-only. For a
 * single line use `<nc-text-field>`. A whole page of text the person reads or edits is `<nc-content>` (with a textarea
 * for editing), which keeps the page's margins and readable width.
 *
 * | Attribute or property | |
 * | --- | --- |
 * | `text` | the text |
 * | `.attributedText` | styled text (an `NSAttributedString`: fonts, colours, links), shown when read-only |
 * | `font` | a text style (`body` and the rest) or `system:17` |
 * | `text-color`, `text-alignment` | the text's colour and alignment (`natural`, `left`, `center`, `right`, `justified`) |
 * | `editable` | editable by default; `editable="false"` makes it read-only |
 * | `selectable` | read-only text can be selected by default; `selectable="false"` stops it |
 * | `scroll-enabled` | scrolls within its own height by default; `scroll-enabled="false"` grows with its text instead (in a cell or a form) |
 * | `autocapitalization-type`, `autocorrection-type`, `spell-checking-type` | as for a text field |
 *
 * Give a scrolling text view a height. Its text is inset 8 pt top and bottom and 5 pt at the sides (`textContainerInset`,
 * `textContainer.lineFragmentPadding`); set the padding to 0 to line the text up with labels.
 *
 * It fires no control events: set a `delegate` with `textViewDidBeginEditing`, `textViewDidChange` and
 * `textViewDidEndEditing` (each given the text view), and `primaryActionFor` to handle a tapped link.
 */
export default {
  title: 'NC Kit/Atoms/TextView',
  tags: ['autodocs'],
};

export const Editable = {
  render: (args, context) => frame(html`<nc-text-view text=${NOTE} style="height:180px" aria-label="Note"></nc-text-view>`, context),
};

export const ReadOnly = {
  render: (args, context) => frame(html`<nc-text-view editable="false" text=${NOTE}></nc-text-view>`, context),
};

/** Grows with its text, in a form: it never scrolls on its own. */
export const GrowsWithText = {
  render: (args, context) => frame(html`<div style="background:var(--nc-color-secondary-system-grouped-background);border-radius:10px">
    <nc-text-view scroll-enabled="false" text="Summarise new papers on retrieval each morning and file them under Research." aria-label="Instructions"></nc-text-view></div>`, context, 'grouped'),
};

/** A secondary, smaller text: a caption under a chart, read-only. */
export const Styled = {
  render: (args, context) => frame(html`<nc-text-view editable="false" font="footnote" text-color="secondaryLabel" text-alignment="center"
    text="Usage is measured every five minutes. Figures for today are estimates until midnight."></nc-text-view>`, context),
};
