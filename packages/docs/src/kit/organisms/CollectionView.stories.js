import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { NCCollectionView, NCCollectionViewDiffableDataSource, NSDiffableDataSourceSnapshot, NCCellAccessory, NCListContentConfiguration } from '@neocloud/kit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-collection-view>`: NCCollectionView with a list layout (NCCollectionLayoutListConfiguration): the scrolling list
 * every screen of places, settings or items is built on. Its children are sections (`<nc-list-section>`, or
 * `<nc-collection-layout-section>` for grids and carousels), each holding cells (`<nc-collection-view-list-cell>`).
 *
 * **In an app, use the shell:** `<nc-list>` is this element, flowing with its `<nc-screen>` (which scrolls), and
 * `<nc-section>` / `<nc-row>` are its sections and cells in the house look. Reach for `nc-collection-view` itself when a
 * screen needs what the shell doesn't give: a diffable data source for long or changing lists, swipe actions, a
 * compositional layout. Swipe actions need the data source: a cell written as markup has no index path to ask the
 * layout's providers with (Patterns/Swipe actions and context menus). Its cells can still be the shell's rows: give
 * the cell registration `'nc-row'` or `'nc-message-row'`. Multiple selection in editing works in `<nc-list editing>` too,
 * with your state marking the chosen rows `current` (Patterns/Edit mode and selection). Write it either way:
 *
 * - **Markup**: sections and cells as children, the framework keeping them in step with the app's state.
 * - **Data source** (UIKit's way, for long or often-changing lists): a `NCCollectionViewDiffableDataSource` with a cell
 *   registration, given snapshots of item identifiers; unchanged items keep their cells.
 *
 * ```js
 * const registration = new NCCollectionView.CellRegistration((cell, indexPath, id) => {
 *   const content = cell.defaultContentConfiguration();
 *   content.text = servers.get(id).name;
 *   cell.contentConfiguration = content;
 *   cell.accessories = [NCCellAccessory.disclosureIndicator()];
 * });
 * const dataSource = new NCCollectionViewDiffableDataSource(collectionView,
 *   (view, indexPath, id) => view.dequeueConfiguredReusableCell(registration, indexPath, id));
 * const snapshot = new NSDiffableDataSourceSnapshot();
 * snapshot.appendSections(['servers']);
 * snapshot.appendItems([...servers.keys()]);
 * dataSource.apply(snapshot);
 * ```
 *
 * | Attribute | |
 * | --- | --- |
 * | `list-appearance` | `insetGrouped` (the default), `grouped`, `plain`, `sidebar` or `sidebarPlain` |
 * | `shows-separators` | `false` hides the separators between rows |
 * | `list-background-color` | the list's background, in place of the appearance's ground |
 * | `scrolls` | `false` lets it grow with its rows inside a container that scrolls (as `nc-list` does) |
 * | `editing` | editing mode: rows show their editing accessories (multiselect, delete, reorder) |
 * | `allows-selection` | `false`: taps don't select (the delegate's primary action still runs) |
 * | `allows-multiple-selection` | selecting a row keeps the others selected |
 * | `allows-multiple-selection-during-editing` | the selection circles of a list in editing mode |
 *
 * Properties: `delegate` (didSelectItemAt, performPrimaryActionForItemAt, contextMenuConfigurationForItemsAt, …),
 * `collectionViewLayout`, `dataSource`, `indexPathsForSelectedItems`; methods `selectItem`, `deselectItem`,
 * `scrollToItem`. Its cells fire `didSelectItem` and `didDeselectItem` (bubbling, `detail.cell`).
 */
export default {
  title: 'NC Kit/Organisms/Collection View',
  tags: ['autodocs'],
};

const frame = (content, context, ground = 'grouped') => panel(content, { appearance: appearanceOf(context), padding: 0, ground, align: 'stretch' });

/** A list written as markup: inset-grouped sections of cells, here the settings of a server. */
export const List = {
  render: (args, context) => frame(html`
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section header="vos-dev">
        <nc-collection-view-list-cell text="Containers" image="square.stack.3d.up" accessories="label:12 disclosureIndicator"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell text="Services" image="server.rack" accessories="label:5 disclosureIndicator"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell text="DNS Records" image="globe" accessories="label:31 disclosureIndicator"></nc-collection-view-list-cell>
      </nc-list-section>
      <nc-list-section>
        <nc-collection-view-list-cell text="Keychain" image="key" accessories="disclosureIndicator"></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>`, context),
};

/** A plain list: edge to edge on white, without separators between the rows. */
export const PlainWithoutSeparators = {
  render: (args, context) => frame(html`
    <nc-collection-view list-appearance="plain" shows-separators="false" scrolls="false">
      <nc-list-section>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Migration plan" secondary-text="09:41  Move the DNS zone before the mail records"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Backup schedule" secondary-text="08:12  Nightly at 02:00, kept for 30 days"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Certificates to renew" secondary-text="07:55  api, mail and the status page"></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>`, context, 'plain'),
};

/** Editing with multiple selection: the selection circles lead each row, and chosen rows are ticked. */
export const EditingWithMultipleSelection = {
  render: (args, context) => frame(html`
    <nc-collection-view list-appearance="insetGrouped" editing allows-multiple-selection-during-editing scrolls="false">
      <nc-list-section header="Today">
        <nc-collection-view-list-cell configuration="subtitleCell" text="Migration plan" secondary-text="09:41  Move the DNS zone first" accessories="multiselect" selected></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Backup schedule" secondary-text="08:12  Nightly at 02:00" accessories="multiselect"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Certificates to renew" secondary-text="07:55  api, mail and the status page" accessories="multiselect" selected></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>`, context),
};

const servers = new Map([
  ['vos-dev', { name: 'vos-dev', detail: 'Frankfurt' }],
  ['vos-eu', { name: 'vos-eu', detail: 'Amsterdam' }],
  ['vos-us', { name: 'vos-us', detail: 'Virginia' }],
]);

/** Set up once its element exists: a diffable data source fills the list from a snapshot of server ids. */
const withDataSource = (collectionView) => {
  if (!collectionView || collectionView.dataSource) return;
  const registration = new NCCollectionView.CellRegistration((cell, indexPath, id) => {
    const content = NCListContentConfiguration.valueCell();
    content.text = servers.get(id).name;
    content.secondaryText = servers.get(id).detail;
    content.image = 'server.rack';
    cell.contentConfiguration = content;
    cell.accessories = [NCCellAccessory.disclosureIndicator()];
  });
  const dataSource = new NCCollectionViewDiffableDataSource(collectionView,
    (view, indexPath, id) => view.dequeueConfiguredReusableCell(registration, indexPath, id));
  const snapshot = new NSDiffableDataSourceSnapshot();
  snapshot.appendSections(['servers']);
  snapshot.appendItems([...servers.keys()]);
  dataSource.apply(snapshot);
};

/** The same kind of list from a diffable data source and a cell registration (see the code above). */
export const WithDataSource = {
  render: (args, context) => frame(html`
    <nc-collection-view list-appearance="insetGrouped" scrolls="false" ${ref(withDataSource)}></nc-collection-view>`, context),
};
