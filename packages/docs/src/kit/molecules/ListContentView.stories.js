import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-list-content-view>`: UIListContentView, the content of a list row or header: an image, the text and the
 * secondary text, in the fonts, colours and spacing of a UIListContentConfiguration style. Every
 * `<ui-collection-view-list-cell>` draws its text with one.
 *
 * **In an app, use `<nc-row>`** (and `<nc-section header>` for headers): the row picks the right style for you. Use
 * the raw element inside a cell whose content you build yourself (a row with a progress bar beside its text), or to
 * show a header style outside a list.
 *
 * | Attribute | |
 * | --- | --- |
 * | `configuration` | cell (default), subtitleCell, valueCell, sidebarCell, sidebarSubtitleCell, accompaniedSidebarCell, accompaniedSidebarSubtitleCell, plainHeader, plainFooter, groupedHeader, groupedFooter, prominentInsetGroupedHeader, extraProminentInsetGroupedHeader, sidebarHeader, header, footer |
 * | `text`, `secondary-text` | the text and its second line (or trailing value) |
 * | `image` | an SF Symbol name or image URL |
 * | `image-tint-color`, `text-color`, `secondary-text-color` | colour names |
 * | `text-font`, `secondary-text-font` | text styles (body, subheadline, headline.emphasized…) |
 * | `text-transform` | none, uppercase, lowercase, capitalized |
 * | `number-of-lines` | 0 for as many as the text needs |
 * | `text-alignment`, `secondary-text-alignment` | natural, center, justified |
 * | `text-line-break-mode` | how the text truncates |
 * | `prefers-side-by-side-text-and-secondary-text` | the secondary text beside the text, not under it |
 * | `image-corner-radius`, `image-maximum-size`, `image-reserved-width` | in points |
 * | `image-to-text-padding`, `text-to-secondary-text-horizontal-padding`, `text-to-secondary-text-vertical-padding` | in points |
 *
 * Property: `configuration` also takes a UIListContentConfiguration (`UIListContentConfiguration.subtitleCell()`).
 * No events: the cell around it handles taps.
 */
export default {
  title: 'UI Kit/Molecules/ListContentView',
  tags: ['autodocs'],
};

/** A white strip the width of an inset row, so the content sits as it does in a list. */
const row = (content) => html`<div style="width:370px;border-radius:10px;background:var(--ui-color-secondary-system-grouped-background);padding-inline:16px;box-sizing:border-box">${content}</div>`;
const frame = (content, context) => panel(content, { appearance: appearanceOf(context) });

/** `cell`: a symbol and a name. */
export const Cell = {
  render: (args, context) => frame(row(html`<ui-list-content-view image="folder" text="Meeting Notes"></ui-list-content-view>`), context),
};

/** `subtitleCell`: the title over a second line. */
export const SubtitleCell = {
  render: (args, context) => frame(row(html`<ui-list-content-view configuration="subtitleCell" text="Release checklist"
    secondary-text="Yesterday  Tag the build and write the notes" secondary-text-color="secondaryLabel"></ui-list-content-view>`), context),
};

/** `valueCell`: the text and its value side by side. */
export const ValueCell = {
  render: (args, context) => frame(row(html`<ui-list-content-view configuration="valueCell" image="key" text="Keychain items" secondary-text="18"></ui-list-content-view>`), context),
};

/** Header styles, as a grouped list's sections use them. */
export const Headers = {
  render: (args, context) => frame(html`
    <div style="width:370px;display:grid;gap:8px">
      <ui-list-content-view configuration="groupedHeader" text="iCloud"></ui-list-content-view>
      <ui-list-content-view configuration="prominentInsetGroupedHeader" text="Pinned"></ui-list-content-view>
      <ui-list-content-view configuration="extraProminentInsetGroupedHeader" text="Servers"></ui-list-content-view>
      <ui-list-content-view configuration="groupedFooter" text="Notes in Recently Deleted are removed after 30 days."></ui-list-content-view>
    </div>`, context),
};
