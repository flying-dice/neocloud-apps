import { html, nothing } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-collection-view-list-cell>`: NCCollectionViewListCell, a row of a list (`<nc-collection-view>` with
 * `<nc-list-section>`s): its text, secondary text and image laid out by a `<nc-list-content-view>`, its accessories
 * (chevron, checkmark, count, editing controls), the list's background for its appearance, and a separator that
 * starts under the text. Children replace the default content.
 *
 * **In an app, use `<nc-row>`** in an `<nc-section>`: it is this element with the house's row vocabulary (`symbol`,
 * `value` for a grey count, `subtitle`, `accessory="chevron|checkmark|detail|switch"`, `current`) and a plain `select`
 * event, and its section hides the last row's separator for you. Use the raw cell when a row needs something
 * `nc-row` doesn't name: several accessories at once, editing controls (delete, reorder, multiselect), indentation,
 * outline disclosure, or your own content in place of the text.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text`, `secondary-text` | the row's text and its second line (or trailing value) |
 * | `configuration` | cell (default), subtitleCell, valueCell, sidebarCell, sidebarSubtitleCell, accompaniedSidebarCell… |
 * | `image` | an SF Symbol name or image URL |
 * | `image-tint-color`, `text-color`, `secondary-text-color` | colour names (tintColor, systemRed, secondaryLabel…) |
 * | `image-corner-radius`, `image-maximum-size`, `image-reserved-width` | in points |
 * | `accessories` | space-separated: disclosureIndicator, checkmark, detail, outlineDisclosure, popUpMenu, delete, insert, reorder, multiselect, `label:Text` |
 * | `selected`, `highlighted` | drawn selected or pressed |
 * | `selectable` | `selectable="false"`: a tap does nothing (a row that only shows a value) |
 * | `editing` | shows the editing accessories (delete, reorder, multiselect), as the list's `editing` does for every row |
 * | `expanded` | an outline row's open state |
 * | `indentation-level`, `indentation-width` | indents the content (10 pt a level by default) |
 * | `separator-hidden` | no separator under the row: set it on a section's last row (`<nc-section>` does this for you) |
 * | `cell-background-color` | replaces the list's cell background |
 *
 * Properties: `accessories` as NCCellAccessory objects (`NCCellAccessory.label('3')`, `.popUpMenu(menu)`,
 * `.customView(view)`), `contentConfiguration` (a NCListContentConfiguration), `backgroundConfiguration`.
 *
 * Events: `didHighlightItem`, `didSelectItem` ({ cell }), `didDeselectItem` ({ cell }), `didExpandItem`,
 * `didCollapseItem`.
 */
export default {
  title: 'NC Kit/Molecules/CollectionViewListCell',
  tags: ['autodocs'],
};

/** A list on the grey ground holding the rows, as a screen shows them. */
const list = (rows, { appearance = 'insetGrouped', editing = false, header = '' } = {}) => html`
  <nc-collection-view list-appearance=${appearance} scrolls="false" ?editing=${editing} style="width:402px">
    <nc-list-section header=${header || nothing}>${rows}</nc-list-section>
  </nc-collection-view>`;

const frame = (content, context, ground = 'grouped') => panel(content, { appearance: appearanceOf(context), padding: 0, ground });

/** Places, as Notes lists its folders: a symbol in the tint, the name, a count and a chevron. */
export const Default = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Notes" image="folder" accessories="label:24 disclosureIndicator"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8 disclosureIndicator"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Recently Deleted" image="trash" accessories="label:3 disclosureIndicator"></nc-collection-view-list-cell>`, { header: 'iCloud' }), context),
};

/** `configuration="subtitleCell"`: an item's title over a grey second line. */
export const Subtitle = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell configuration="subtitleCell" text="Release checklist" secondary-text="Yesterday  Tag the build and write the notes" secondary-text-color="secondaryLabel" accessories="disclosureIndicator"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden configuration="subtitleCell" text="DNS migration" secondary-text="Monday  Move the zones to the native module" secondary-text-color="secondaryLabel" accessories="disclosureIndicator"></nc-collection-view-list-cell>`), context),
};

/** `configuration="valueCell"`: a setting and its value side by side. */
export const Value = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell configuration="valueCell" text="Default Assistant" secondary-text="Claude" accessories="disclosureIndicator"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden configuration="valueCell" text="Version" secondary-text="1.4.2" selectable="false"></nc-collection-view-list-cell>`, { header: 'Assistants' }), context),
};

/** A choice: the chosen row carries a checkmark. */
export const Checkmark = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Date Edited" accessories="checkmark"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell text="Date Created"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Title"></nc-collection-view-list-cell>`, { header: 'Sort By' }), context),
};

/** Action rows: the title in the tint, or in red for a destructive one. */
export const Actions = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Add Server" text-color="tintColor"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Remove Server" text-color="systemRed"></nc-collection-view-list-cell>`), context),
};

/** `editing`: the delete control leading and the reorder handle trailing, shown only while editing. */
export const Editing = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Notes" image="folder" accessories="delete reorder"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="delete reorder"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Recipes" image="folder" accessories="delete reorder"></nc-collection-view-list-cell>`, { editing: true, header: 'iCloud' }), context),
};

/** Multiple selection while editing: a circle that fills when the row is selected. */
export const Multiselect = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Standup, 12 December" accessories="multiselect" selected></nc-collection-view-list-cell>
    <nc-collection-view-list-cell text="Standup, 11 December" accessories="multiselect"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Standup, 10 December" accessories="multiselect" selected></nc-collection-view-list-cell>`, { editing: true }), context),
};

/** An outline: a parent row with an outline chevron (tap it to open or close) and its children indented. */
export const Outline = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell text="Projects" image="folder" accessories="outlineDisclosure" expanded></nc-collection-view-list-cell>
    <nc-collection-view-list-cell text="NeoCloud" image="folder" indentation-level="2"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden text="Website" image="folder" indentation-level="2"></nc-collection-view-list-cell>`), context),
};

/** A plain list, edge to edge on white: Mail's messages, a list of notes. */
export const Plain = {
  render: (args, context) => frame(list(html`
    <nc-collection-view-list-cell configuration="subtitleCell" text="Release checklist" secondary-text="Yesterday" secondary-text-color="secondaryLabel"></nc-collection-view-list-cell>
    <nc-collection-view-list-cell separator-hidden configuration="subtitleCell" text="DNS migration" secondary-text="Monday" secondary-text-color="secondaryLabel"></nc-collection-view-list-cell>`, { appearance: 'plain' }), context, 'plain'),
};
