import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), align: 'stretch', ...options });
const NOTE = 'Moved the staging database to the new server rack and rotated its keys. Backups now run nightly at 02:00 and are kept for thirty days.';

/**
 * `<nc-label>`: NCLabel, a line or block of read-only text in the system's type. Use it for text you place yourself in
 * a custom view; a row's text belongs to the row (`<nc-row text="…" subtitle="…">`), and a page of prose to
 * `<nc-content>`. For text the person edits, use `<nc-text-field>` or `<nc-text-view>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text` | the text (or put it inside the element) |
 * | `font` | a text style (`largeTitle`, `title1`–`title3`, `headline`, `body` (default), `callout`, `subheadline`, `footnote`, `caption1`, `caption2`), `headline.emphasized`, or a system font `system:15:semibold` |
 * | `text-color` | `label` (default), `secondaryLabel`, `tertiaryLabel`, `tint`, a colour name such as `systemRed`, or CSS |
 * | `text-alignment` | `natural` (default), `left`, `center`, `right`, `justified` |
 * | `number-of-lines` | 1 by default; 0 for as many as the text needs |
 * | `line-break-mode` | `byTruncatingTail` (default), `byTruncatingMiddle`, `byTruncatingHead`, `byWordWrapping`, `byCharWrapping`, `byClipping` |
 * | `is-enabled` | `is-enabled="false"` dims the text |
 *
 * For styled runs (bold words, links, inline symbols) set the `attributedText` property to an `NSAttributedString`.
 * No events.
 */
export default {
  title: 'NC Kit/Atoms/Label',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<nc-label text=${args.text} font=${args.font} text-color=${args.textColor} number-of-lines=${args.numberOfLines}></nc-label>`, context),
  args: { text: 'Staging Server', font: 'body', textColor: 'label', numberOfLines: 1 },
  argTypes: {
    font: { control: 'select', options: ['largeTitle', 'title1', 'title2', 'title3', 'headline', 'body', 'callout', 'subheadline', 'footnote', 'caption1', 'caption2'] },
    textColor: { control: 'select', options: ['label', 'secondaryLabel', 'tertiaryLabel', 'tint', 'systemRed'] },
  },
};

export const Default = {};

/** The text styles, largest to smallest. Use them rather than point sizes, so the text follows the system's type. */
export const TextStyles = {
  render: (args, context) => frame(html`${['largeTitle', 'title1', 'title2', 'title3', 'headline', 'body', 'callout', 'subheadline', 'footnote', 'caption1', 'caption2']
    .map((font) => html`<nc-label font=${font} text=${font}></nc-label>`)}`, context),
};

/** The label colours, for primary, secondary and tertiary text. */
export const Colours = {
  render: (args, context) => frame(html`
    <nc-label text-color="label" text="Production · label"></nc-label>
    <nc-label text-color="secondaryLabel" text="Last deployed 2 hours ago · secondaryLabel"></nc-label>
    <nc-label text-color="tertiaryLabel" text="3 containers stopped · tertiaryLabel"></nc-label>
    <nc-label text-color="tint" text="View Logs · tint"></nc-label>
    <nc-label text-color="systemRed" text="Health check failed · systemRed"></nc-label>`, context),
};

/** `number-of-lines="0"` wraps to as many lines as the text needs; `2` stops at two and truncates. */
export const Multiline = {
  render: (args, context) => frame(html`
    <nc-label number-of-lines="0" text=${NOTE}></nc-label>
    <nc-label number-of-lines="2" font="subheadline" text-color="secondaryLabel" text=${NOTE}></nc-label>`, context),
};

/** Truncation for a long single line: the tail (default), or the middle, which keeps a file name's extension. */
export const Truncation = {
  render: (args, context) => frame(html`
    <nc-label text="neocloud-backup-staging-database-2026-12-19-nightly.tar.gz"></nc-label>
    <nc-label line-break-mode="byTruncatingMiddle" text="neocloud-backup-staging-database-2026-12-19-nightly.tar.gz"></nc-label>`, context),
};

export const Alignment = {
  render: (args, context) => frame(html`
    <nc-label text-alignment="natural" text="Natural"></nc-label>
    <nc-label text-alignment="center" text="Centre"></nc-label>
    <nc-label text-alignment="right" text="Right"></nc-label>`, context),
};

export const Disabled = { args: { text: 'Sync Paused' }, render: (args, context) => frame(html`<nc-label is-enabled="false" text=${args.text}></nc-label>`, context) };
