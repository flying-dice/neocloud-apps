import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-collection-reusable-view>`: UICollectionReusableView, the base of every view a collection view recycles: its
 * cells (`<ui-collection-view-cell>`, `<ui-collection-view-list-cell>`), its section headers and footers, and its
 * decoration views. On its own it is a plain view: its children are its content, and it draws nothing else.
 *
 * **In an app you rarely write it.** For rows use `<nc-row>` in an `<nc-section>` (whose `header` and `footer` are
 * its supplementary views); for a custom card use `<ui-collection-view-cell>`. Subclass this element in code when a
 * compositional layout needs a decoration view (a section's backdrop, registered with
 * `layout.register(_:forDecorationViewOfKind:)`) or a custom supplementary view, and override `prepareForReuse()` to
 * clear what the last use left behind.
 *
 * | Attribute | |
 * | --- | --- |
 * | `background-color` | a system colour name (secondarySystemGroupedBackground, systemFill…) or a CSS colour |
 * | `corner-radius` | in points |
 * | `hidden` | takes no space |
 *
 * Method: `prepareForReuse()`, called before the view is used again. No events of its own.
 */
export default {
  title: 'UI Kit/Molecules/CollectionReusableView',
  tags: ['autodocs'],
};

/** A section's backdrop as a decoration view draws it: a rounded panel behind the section's items. */
export const Decoration = {
  render: (args, context) => panel(html`
    <ui-collection-reusable-view background-color="secondarySystemGroupedBackground" corner-radius="12"
      style="display:block;width:370px;box-sizing:border-box;padding:12px 16px">
      <ui-label font="headline" text="Pinned"></ui-label>
      <ui-label font="subheadline" text-color="secondaryLabel" text="3 notes kept at the top of every list"></ui-label>
    </ui-collection-reusable-view>`, { appearance: appearanceOf(context) }),
};

/** A custom supplementary view: a section header with a count, on the grouped ground. */
export const SectionHeader = {
  render: (args, context) => panel(html`
    <ui-collection-reusable-view style="display:flex;justify-content:space-between;align-items:baseline;width:370px;padding-inline:4px;box-sizing:border-box">
      <ui-label font="title3.emphasized" text="Servers"></ui-label>
      <ui-label font="subheadline" text-color="secondaryLabel" text="4 running"></ui-label>
    </ui-collection-reusable-view>`, { appearance: appearanceOf(context) }),
};
