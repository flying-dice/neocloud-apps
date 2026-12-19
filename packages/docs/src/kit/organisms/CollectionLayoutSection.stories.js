import { html } from 'lit';
import {
  NSCollectionLayoutSection, NSCollectionLayoutGroup, NSCollectionLayoutItem, NSCollectionLayoutSize, NSCollectionLayoutDimension,
  UIBackgroundConfiguration,
} from '@neocloud/uikit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-collection-layout-section>`: one section of a compositional layout that isn't a list: a grid of tiles, a column,
 * or a row that scrolls sideways (a carousel), laid out from an `NSCollectionLayoutSection` (`layoutSection`). Its
 * children are its cells, usually `<ui-collection-view-cell>`s with your own content.
 *
 * Use it in a `<ui-collection-view>` for the parts of a screen that are tiles rather than rows: a dashboard's server
 * cards, a gallery of notes, recent items above a list. For rows, use a list section (`<nc-section>` in the shell).
 *
 * An app normally doesn't write this element: it gives the collection view a layout with a section provider, and the
 * diffable data source makes a layout section for each section whose layout isn't a list.
 *
 * ```js
 * collectionView.collectionViewLayout = new UICollectionViewCompositionalLayout((sectionIndex, environment) => {
 *   const item = new NSCollectionLayoutItem(NSCollectionLayoutSize.of(
 *     NSCollectionLayoutDimension.fractionalWidth(1 / 2), NSCollectionLayoutDimension.absolute(96)));
 *   const group = NSCollectionLayoutGroup.horizontal(NSCollectionLayoutSize.of(
 *     NSCollectionLayoutDimension.fractionalWidth(1), NSCollectionLayoutDimension.absolute(96)), [item]);
 *   group.interItemSpacing = 12;
 *   const section = new NSCollectionLayoutSection(group);
 *   section.interGroupSpacing = 12;
 *   section.contentInsets = { top: 0, leading: 20, bottom: 0, trailing: 20 };
 *   return section;
 * });
 * ```
 *
 * | `NSCollectionLayoutSection` | |
 * | --- | --- |
 * | `group` | a horizontal group (a row of items, repeated down the section as a grid) or a vertical one (a column) |
 * | `interGroupSpacing` | the space between groups (rows of a grid, cards of a carousel) |
 * | `contentInsets` | { top, leading, bottom, trailing } around the section's content |
 * | `orthogonalScrollingBehavior` | `none`, or `continuous`, `paging`, `groupPaging`, `groupPagingCentered`: a row that scrolls sideways |
 * | `decorationItems` | `[NSCollectionLayoutDecorationItem.background(kind)]`: a rounded grouped background behind the section |
 * | `visibleItemsInvalidationHandler` | called as a carousel scrolls with its visible items (set their `alpha` or `transform`) |
 *
 * Sizes are `NSCollectionLayoutDimension.fractionalWidth`, `fractionalHeight`, `absolute` or `estimated`; an item's
 * `contentInsets` inset it inside its slot.
 */
export default {
  title: 'UI Kit/Organisms/Collection Layout Section',
  tags: ['autodocs'],
};

const size = (width, height) => NSCollectionLayoutSize.of(width, height);
const { fractionalWidth, absolute, estimated } = NSCollectionLayoutDimension;

/** A two-column grid, inset to line up with inset-grouped lists. */
const gridSection = () => {
  const item = new NSCollectionLayoutItem(size(fractionalWidth(1 / 2), absolute(96)));
  const group = NSCollectionLayoutGroup.horizontal(size(fractionalWidth(1), absolute(96)), [item]);
  group.interItemSpacing = 12;
  const section = new NSCollectionLayoutSection(group);
  section.interGroupSpacing = 12;
  section.contentInsets = { top: 20, leading: 20, bottom: 0, trailing: 20 };
  return section;
};

/** A carousel: cards 80% of the width and as tall as their content, scrolling sideways a card at a time, the next one peeking in. */
const carouselSection = () => {
  const item = new NSCollectionLayoutItem(size(fractionalWidth(1), estimated(96)));
  const group = NSCollectionLayoutGroup.horizontal(size(fractionalWidth(0.8), estimated(96)), [item]);
  const section = new NSCollectionLayoutSection(group);
  section.interGroupSpacing = 12;
  section.contentInsets = { top: 20, leading: 20, bottom: 0, trailing: 20 };
  section.orthogonalScrollingBehavior = 'groupPaging';
  return section;
};

const card = (() => { const c = UIBackgroundConfiguration.listCell(); c.cornerRadius = 12; return c; })();

const tile = ({ symbol, title, detail, tint = 'tintColor' }) => html`
  <ui-collection-view-cell .backgroundConfiguration=${card}>
    <div style="padding:12px 14px;display:grid;gap:4px;align-content:start;justify-items:start">
      <ui-image-view image=${symbol} point-size="22" tint-color=${tint}></ui-image-view>
      <ui-label text=${title} font="headline"></ui-label>
      <ui-label text=${detail} font="subheadline" text-color="secondaryLabel"></ui-label>
    </div>
  </ui-collection-view-cell>`;

const folders = [
  { symbol: 'folder.fill', title: 'Server Notes', detail: '4 notes' },
  { symbol: 'folder.fill', title: 'Runbooks', detail: '12 notes' },
  { symbol: 'person.2.fill', title: 'Shared', detail: '7 notes' },
  { symbol: 'trash', title: 'Recently Deleted', detail: '2 notes', tint: 'secondaryLabel' },
];

const servers = [
  { symbol: 'server.rack', title: 'vos-dev', detail: 'Frankfurt · 12 containers running', tint: 'systemGreen' },
  { symbol: 'server.rack', title: 'vos-eu', detail: 'Amsterdam · 9 containers running', tint: 'systemGreen' },
  { symbol: 'exclamationmark.triangle.fill', title: 'vos-us', detail: 'Virginia · certificate expires in 3 days', tint: 'systemOrange' },
];

/** A grid of folder tiles: a horizontal group of two half-width items, repeated down the section. */
export const Grid = {
  render: (args, context) => panel(html`
    <ui-collection-view scrolls="false">
      <ui-collection-layout-section .layoutSection=${gridSection()}>${folders.map(tile)}</ui-collection-layout-section>
    </ui-collection-view>`, { appearance: appearanceOf(context), padding: 0, align: 'stretch' }),
};

/** A carousel of server cards that pages sideways (`orthogonalScrollingBehavior = 'groupPaging'`). */
export const Carousel = {
  render: (args, context) => panel(html`
    <ui-collection-view scrolls="false">
      <ui-collection-layout-section .layoutSection=${carouselSection()}>${servers.map(tile)}</ui-collection-layout-section>
    </ui-collection-view>`, { appearance: appearanceOf(context), padding: 0, align: 'stretch' }),
};

/** Tiles above a list in one collection view: a grid section, then an inset-grouped list section. */
export const AboveAList = {
  render: (args, context) => panel(html`
    <ui-collection-view list-appearance="insetGrouped" scrolls="false">
      <ui-collection-layout-section .layoutSection=${gridSection()}>${folders.slice(0, 2).map(tile)}</ui-collection-layout-section>
      <ui-list-section header="Recent">
        <ui-collection-view-list-cell configuration="subtitleCell" text="Migration plan" secondary-text="09:41  Move the DNS zone first" accessories="disclosureIndicator"></ui-collection-view-list-cell>
        <ui-collection-view-list-cell configuration="subtitleCell" text="Backup schedule" secondary-text="08:12  Nightly at 02:00" accessories="disclosureIndicator"></ui-collection-view-list-cell>
      </ui-list-section>
    </ui-collection-view>`, { appearance: appearanceOf(context), padding: 0, align: 'stretch' }),
};
