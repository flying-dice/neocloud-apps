/**
 * <nc-table-view> — NCTableView, drawn by the list machinery behind NCCollectionView (the same measured rows,
 * separators, section backgrounds and accessories), driven by NCTableView's dataSource / delegate API.
 *
 *   const table = new NCTableView({ style: 'insetGrouped' });
 *   table.register(NCTableViewCell, 'cell');
 *   table.dataSource = {
 *     numberOfSections: () => 1,
 *     numberOfRowsInSection: () => names.length,
 *     cellForRowAt: (tv, ip) => {
 *       const cell = tv.dequeueReusableCell('cell', ip);
 *       const c = cell.defaultContentConfiguration(); c.text = names[ip.row];
 *       cell.contentConfiguration = c; cell.accessoryType = 'disclosureIndicator';
 *       return cell;
 *     },
 *   };
 *   table.delegate = { didSelectRowAt: (tv, ip) => tv.deselectRow(ip, true) };
 *
 * NCTableView.Style plain | grouped | insetGrouped map to the list appearances of the same name. Not modelled:
 * heightForRowAt / estimatedRowHeight (rows size to their content, 44 pt minimum as UIKit's default), sticky plain
 * headers beyond what the list gives, section index titles, prefetching.
 */
import { html, css, type PropertyValues } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import type { NCColor } from '../../foundation/color.js';
import { readTableCounts, tableRowId, validSelection, type NCTableViewCellAccessoryType } from '../../foundation/table-model.js';
import type { CGPoint } from '../../foundation/geometry.js';
import { NCListContentConfiguration } from '../molecules/list-content-configuration.js';
import { NCCellAccessory } from '../molecules/cell-accessory.js';
import { NCCollectionViewListCell } from '../molecules/collection-view-list-cell.js';
import type { NCSwipeActionsConfiguration } from '../molecules/swipe-actions.js';
import { IndexPath, type NCCollectionViewDataSource } from './diffable-data-source.js';
import { NCCollectionView, NCCollectionViewCompositionalLayout, NCCollectionLayoutListConfiguration, NCListSection } from './collection-view.js';

export type NCTableViewStyle = 'plain' | 'grouped' | 'insetGrouped';
export type NCTableViewScrollPosition = 'none' | 'top' | 'middle' | 'bottom';
export type NCTableViewCellStyle = 'default' | 'subtitle' | 'value1' | 'value2';
export type NCTableViewCellSeparatorStyle = 'none' | 'singleLine';

/** NCTableViewCell (UIKit's row view): a list cell with NCTableViewCell's accessoryType and reuse hooks. */
export class NCTableViewCell extends NCCollectionViewListCell {
  /**
   * probe (table-plain / grouped / inset-grouped, light and dark): a table row's trailing accessory ends 2 pt closer to the edge than a
   * list cell's, and its value text sits 1.67 pt closer to the accessory (value1: Value 3.7 pt and the chevron 2 pt left of UIKit's before).
   * Scoped to table cells, so the collection-view list fixtures are unchanged.
   */
  static override styles = [...(NCCollectionViewListCell.styles as unknown as unknown[]), css`
    .row:not(.has-reorder):has(.trailing):not(:has([data-accessory=checkmark])) { padding-inline-end: calc(var(--nc-m-list-inset-grouped-inset) - 2px); }
    .trailing:not(:has([data-accessory=checkmark])) { margin-inline-start: 6.5px; }
    /* probe (table-accessories): the detail button sits 1.67 pt closer to the disclosure chevron than in a list, and a lone detail button 1 pt further in. */
    .trailing:has([data-accessory=detail]):has([data-accessory=disclosureIndicator]) { gap: 5.5px; }
    .row:not(.has-reorder):has([data-accessory=detail]):not(:has([data-accessory=disclosureIndicator])) { padding-inline-end: calc(var(--nc-m-list-inset-grouped-inset) - 1px); }
  `] as unknown as typeof NCCollectionViewListCell.styles;
  /** NCTableViewCell.reuseIdentifier */
  reuseIdentifier: string | null = null;
  #accessoryType: NCTableViewCellAccessoryType = 'none';
  /** NCTableViewCell.accessoryType: none | disclosureIndicator | detailDisclosureButton | checkmark | detailButton. */
  get accessoryType(): NCTableViewCellAccessoryType { return this.#accessoryType; }
  set accessoryType(type: NCTableViewCellAccessoryType) {
    this.#accessoryType = type;
    this.accessories = type === 'disclosureIndicator' ? [NCCellAccessory.disclosureIndicator()]
      : type === 'checkmark' ? [NCCellAccessory.checkmark()]
      : type === 'detailButton' ? [NCCellAccessory.detail()]
      : type === 'detailDisclosureButton' ? [NCCellAccessory.detail(), NCCellAccessory.disclosureIndicator()] : [];
  }
  /** NCTableViewCell.defaultContentConfiguration(): NCListContentConfiguration.cell(), or the style's variant. */
  override defaultContentConfiguration(): NCListContentConfiguration {
    return this.cellStyle === 'subtitle' ? NCListContentConfiguration.subtitleCell()
      : this.cellStyle === 'value1' || this.cellStyle === 'value2' ? NCListContentConfiguration.valueCell() : NCListContentConfiguration.cell();
  }
  /** NCTableViewCell(style:reuseIdentifier:)'s style, applied by defaultContentConfiguration(). */
  cellStyle: NCTableViewCellStyle = 'default';
  /** NCTableViewCell.prepareForReuse(): called when the table takes the cell back from the screen. */
  prepareForReuse(): void { this.accessoryType = 'none'; this.contentConfiguration = null; this.isSelected = false; }
}
define('nc-table-view-cell', NCTableViewCell);

export interface NCTableViewDataSource {
  numberOfSections?(tableView: NCTableView): number;
  numberOfRowsInSection(tableView: NCTableView, section: number): number;
  cellForRowAt(tableView: NCTableView, indexPath: IndexPath): NCTableViewCell;
  titleForHeaderInSection?(tableView: NCTableView, section: number): string | null;
  titleForFooterInSection?(tableView: NCTableView, section: number): string | null;
}

export interface NCTableViewDelegate {
  /** tableView(_:willSelectRowAt:): return null to refuse the selection, or another path to select that row. */
  willSelectRowAt?(tableView: NCTableView, indexPath: IndexPath): IndexPath | null;
  didSelectRowAt?(tableView: NCTableView, indexPath: IndexPath): void;
  didDeselectRowAt?(tableView: NCTableView, indexPath: IndexPath): void;
  leadingSwipeActionsConfigurationForRowAt?(tableView: NCTableView, indexPath: IndexPath): NCSwipeActionsConfiguration | null;
  trailingSwipeActionsConfigurationForRowAt?(tableView: NCTableView, indexPath: IndexPath): NCSwipeActionsConfiguration | null;
}

/** Bridges the table's rows to the collection view's data-source contract. */
class TableRows implements NCCollectionViewDataSource {
  cells = new Map<string, NCTableViewCell>();
  ids = new WeakMap<HTMLElement, string>();
  counts: number[] = [];
  itemIdentifier(ip: IndexPath) { return ip.section < this.counts.length && ip.item < this.counts[ip.section] ? tableRowId(ip.section, ip.item) : null; }
  indexPath(id: string | number | object) { const [s, r] = String(id).split('.').map(Number); return Number.isFinite(s) && Number.isFinite(r) ? new IndexPath(s, r) : null; }
  itemForCell(cell: HTMLElement) { return this.ids.get(cell) ?? null; }
  cellForItem(id: string | number | object) { return this.cells.get(String(id)) ?? null; }
}

export class NCTableView extends NCView {
  static override properties = {
    ...NCView.properties,
    style_: { attribute: 'style-type', reflect: true },
    separatorStyle: { attribute: 'separator-style' },
    isEditing: { type: Boolean, attribute: 'editing' },
    allowsSelection: { type: Boolean, attribute: 'allows-selection', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    allowsMultipleSelection: { type: Boolean, attribute: 'allows-multiple-selection' },
    scrolls: { type: Boolean, reflect: true, converter: { fromAttribute: (v: string | null) => v !== 'false', toAttribute: (v: boolean) => (v ? null : 'false') } },
  };
  /** NCTableView.style (read-only in UIKit: pass it to the initialiser). */
  style_: NCTableViewStyle = 'plain';
  get tableStyle(): NCTableViewStyle { return this.style_; }
  separatorStyle: NCTableViewCellSeparatorStyle = 'singleLine';
  isEditing = false;
  allowsSelection = true;
  allowsMultipleSelection = false;
  /** Whether the table scrolls itself (false inside a view controller, whose scroller carries the bars' insets). */
  scrolls = true;
  dataSource: NCTableViewDataSource | null = null;
  delegate: NCTableViewDelegate | null = null;
  /** NCTableView.backgroundColor */
  tableBackgroundColor: string | NCColor | null = null;

  readonly collectionView: NCCollectionView;
  #rows = new TableRows();
  #registrations = new Map<string, new () => NCTableViewCell>();
  #pool = new Map<string, NCTableViewCell[]>();

  static override styles = [NCView.baseStyles, css`
    :host { display: flex; flex-direction: column; position: relative; }
    :host([scrolls=false]) { display: block; }
    /* NCTableView.backgroundColor: systemBackground (plain) or systemGroupedBackground (grouped, insetGrouped), over the whole frame, not just the rows. */
    :host([style-type=plain]) { background: var(--nc-color-system-background); }
    :host([style-type=grouped]), :host([style-type=insetGrouped]) { background: var(--nc-color-system-grouped-background); }
    nc-collection-view { flex: 1; min-height: 0; }
    /* NCTableView's own header/footer spacing, measured against UIKit (probe: table-plain / -grouped / -inset-grouped):
       a titled first section sits lower than in a list, a footer's text starts lower, and the header after a footer
       keeps a little air. */
    /* NCTableView rows run a hair over the list's 44 pt (probe: 3 rows are 132.4 pt in UIKit, 131.7 pt as list rows). */
    nc-table-view-cell { --nc-m-list-cell-min-height: 44.33px; }
    nc-list-section::part(footer) { padding-top: var(--_tv-footer-top, 1.5px); }
    :host([style-type=plain]) nc-list-section::part(footer) { padding-top: 1.13px; }
    /* A table header's text sits 1 pt higher in its box than a list header's (the first) and about 1.2 pt higher (later ones); the box keeps its place. */
    nc-list-section:not([under-large-title])::part(header) { margin-top: -1px; padding-bottom: 1px; }
    nc-list-section:not(:first-of-type):not([under-large-title])::part(header) { margin-top: -1.17px; padding-bottom: 1.17px; }
    :host([style-type=plain]) nc-list-section:not(:first-of-type):not([under-large-title])::part(header) { margin-top: -1.33px; padding-bottom: 1px; }
    /* UIKit snaps to the pixel grid, so a later plain header is 4 px higher at 3x but only 1 px at 2x (0.5 pt). */
    @media (max-resolution: 2.5dppx) { :host([style-type=plain]) nc-list-section:not(:first-of-type):not([under-large-title])::part(header) { margin-top: -0.75px; padding-bottom: 0.75px; } }
    :host([style-type=grouped]) nc-list-section:first-of-type[has-header],
    :host([style-type=insetGrouped]) nc-list-section:first-of-type[has-header] { padding-top: var(--_tv-first-header-top, 16.7px); }
    /* Under a large title the first grouped header starts at the content top (probe: table-vc-inset-grouped, the 16.7 pt
       above is absent) and a header-less section after a footer starts 5.33 pt closer than a list's 17.67 pt gap. */
    :host([style-type=grouped]) nc-list-section:first-of-type[has-header][under-large-title],
    :host([style-type=insetGrouped]) nc-list-section:first-of-type[has-header][under-large-title] { padding-top: 0; margin-top: -0.67px; }
    :host([style-type=grouped]) nc-list-section[after-footer]:not([has-header]),
    :host([style-type=insetGrouped]) nc-list-section[after-footer]:not([has-header]) { margin-top: var(--_tv-after-footer-gap, -5.33px); }
    :host([style-type=grouped]) nc-list-section[has-header][after-footer]:not(:first-of-type),
    :host([style-type=insetGrouped]) nc-list-section[has-header][after-footer]:not(:first-of-type) { padding-top: var(--_tv-header-after-footer, 1.6px); }
    :host([style-type=plain]) nc-list-section[has-header] { padding-top: calc(var(--nc-m-list-plain-header-top-padding) + var(--_tv-plain-header-extra, 2px)); }
    :host([style-type=plain]) nc-list-section[has-header]:not(:first-of-type) { padding-top: calc(var(--nc-m-list-plain-header-top-padding) + var(--_tv-plain-header-extra-later, 3.37px)); }
  `];

  /** NCTableView(frame:style:): there is no frame; a table fills its container like a flexible-size subview. */
  constructor(init: { style?: NCTableViewStyle } = {}) {
    super();
    if (init.style) this.style_ = init.style;
    this.collectionView = new NCCollectionView();
    this.collectionView.dataSource = this.#rows;
    this.collectionView.delegate = {
      shouldSelectItemAt: (_cv, ip) => {
        const target = this.delegate?.willSelectRowAt?.(this, ip);
        return target === undefined ? true : target !== null;
      },
      didSelectItemAt: (_cv, ip) => this.delegate?.didSelectRowAt?.(this, ip),
      didDeselectItemAt: (_cv, ip) => this.delegate?.didDeselectRowAt?.(this, ip),
    };
  }

  /** register(_:forCellReuseIdentifier:) */
  register(cellClass: new () => NCTableViewCell, identifier: string) { this.#registrations.set(identifier, cellClass); }

  /** dequeueReusableCell(withIdentifier:for:): a recycled cell, or a new one of the registered class. */
  dequeueReusableCell(withIdentifier: string, _indexPath?: IndexPath): NCTableViewCell {
    const pooled = this.#pool.get(withIdentifier)?.pop();
    if (pooled) return pooled;
    const Cls = this.#registrations.get(withIdentifier);
    if (!Cls) throw new Error(`unable to dequeue a cell with identifier ${withIdentifier} - must register a class for the identifier`);
    const cell = new Cls();
    cell.reuseIdentifier = withIdentifier;
    return cell;
  }

  get numberOfSections(): number { return this.#rows.counts.length; }
  numberOfRows(inSection: number): number { return this.#rows.counts[inSection] ?? 0; }

  /** reloadData(): asks the data source for every section and row again, keeping the selection where it still exists. */
  reloadData() {
    const ds = this.dataSource;
    const selected = this.indexPathsForSelectedRows;
    const cv = this.collectionView;
    for (const cell of this.#rows.cells.values()) {
      cell.prepareForReuse();
      const id = cell.reuseIdentifier;
      if (id) (this.#pool.get(id) ?? this.#pool.set(id, []).get(id)!).push(cell);
    }
    this.#rows.cells.clear();
    cv.replaceChildren();
    if (!ds) { this.#rows.counts = []; return; }
    this.#rows.counts = readTableCounts({ numberOfSections: ds.numberOfSections ? () => ds.numberOfSections!(this) : undefined, numberOfRowsInSection: (s) => ds.numberOfRowsInSection(this, s) });
    this.#rows.counts.forEach((count, section) => {
      const el = document.createElement('nc-list-section') as NCListSection;
      el.header = ds.titleForHeaderInSection?.(this, section) ?? null;
      el.footer = ds.titleForFooterInSection?.(this, section) ?? null;
      for (let row = 0; row < count; row++) {
        const ip = new IndexPath(section, row);
        const cell = ds.cellForRowAt(this, ip);
        this.#rows.cells.set(tableRowId(section, row), cell);
        this.#rows.ids.set(cell, tableRowId(section, row));
        el.append(cell);
      }
      cv.append(el);
    });
    this.#applyLayout();
    for (const ip of validSelection(this.#rows.counts, selected)) this.selectRow(ip);
  }

  /** reloadRows(at:with:): asks the data source for these rows again, in place. */
  reloadRows(at: IndexPath[]) {
    const ds = this.dataSource;
    if (!ds) return;
    for (const ip of at) {
      const old = this.#rows.cells.get(tableRowId(ip.section, ip.row));
      if (!old) continue;
      const fresh = ds.cellForRowAt(this, ip);
      if (fresh === old) continue;
      old.replaceWith(fresh);
      this.#rows.cells.set(tableRowId(ip.section, ip.row), fresh);
      this.#rows.ids.set(fresh, tableRowId(ip.section, ip.row));
    }
  }

  /** cellForRow(at:): the row's cell, or null when that row doesn't exist. */
  cellForRow(at: IndexPath): NCTableViewCell | null { return this.#rows.cells.get(tableRowId(at.section, at.row)) ?? null; }
  /** indexPath(for:) */
  indexPath(forCell: NCTableViewCell): IndexPath | null { const id = this.#rows.ids.get(forCell); return id ? this.#rows.indexPath(id) : null; }
  /** indexPathForRow(at:): the row under a point in the table's coordinate space (content coordinates). */
  indexPathForRow(at: CGPoint): IndexPath | null { return this.collectionView.indexPathForItem(at); }
  /** rectForRow(at:) as a DOM-free frame, in content coordinates. */
  rectForRow(at: IndexPath) { return this.collectionView.layoutAttributesForItem(at)?.frame ?? null; }
  /** indexPathsForVisibleRows */
  get indexPathsForVisibleRows(): IndexPath[] { return this.collectionView.indexPathsForVisibleItems; }
  /** indexPathsForSelectedRows (null when nothing is selected, as in UIKit) */
  get indexPathsForSelectedRows(): IndexPath[] { return this.collectionView.indexPathsForSelectedItems; }
  /** indexPathForSelectedRow */
  get indexPathForSelectedRow(): IndexPath | null { return this.indexPathsForSelectedRows[0] ?? null; }
  /** selectRow(at:animated:scrollPosition:): selects without calling the delegate, as UIKit does. */
  selectRow(at: IndexPath | null, o: { animated?: boolean; scrollPosition?: NCTableViewScrollPosition } = {}) {
    this.collectionView.allowsMultipleSelection = this.allowsMultipleSelection;
    const pos = o.scrollPosition && o.scrollPosition !== 'none' ? (o.scrollPosition === 'middle' ? 'centeredVertically' : o.scrollPosition) : undefined;
    this.collectionView.selectItem(at, { animated: o.animated, scrollPosition: pos });
  }
  /** deselectRow(at:animated:) */
  deselectRow(at: IndexPath, o: { animated?: boolean } = {}) { this.collectionView.deselectItem(at, o); }
  /** scrollToRow(at:at:animated:) */
  scrollToRow(at: IndexPath, o: { at: NCTableViewScrollPosition; animated?: boolean }) {
    if (o.at === 'none') return;
    this.collectionView.scrollToItem(at, { at: o.at === 'middle' ? 'centeredVertically' : o.at, animated: o.animated });
  }

  #applyLayout() {
    const config = new NCCollectionLayoutListConfiguration(this.style_);
    config.showsSeparators = this.separatorStyle !== 'none';
    config.backgroundColor = this.tableBackgroundColor;
    config.leadingSwipeActionsConfigurationProvider = (ip) => this.delegate?.leadingSwipeActionsConfigurationForRowAt?.(this, ip) ?? null;
    config.trailingSwipeActionsConfigurationProvider = (ip) => this.delegate?.trailingSwipeActionsConfigurationForRowAt?.(this, ip) ?? null;
    this.collectionView.collectionViewLayout = NCCollectionViewCompositionalLayout.list(config);
    this.collectionView.isEditing = this.isEditing;
    this.collectionView.allowsSelection = this.allowsSelection;
    this.collectionView.allowsMultipleSelection = this.allowsMultipleSelection;
    this.collectionView.scrolls = this.scrolls;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate?.(changed);
    if (['style_', 'separatorStyle', 'isEditing', 'allowsSelection', 'allowsMultipleSelection', 'scrolls', 'tableBackgroundColor'].some((k) => changed.has(k))) this.#applyLayout();
  }
  protected override firstUpdated(changed: PropertyValues) {
    super.firstUpdated?.(changed);
    if (this.dataSource) this.reloadData();
  }

  protected override render() { return html`${this.collectionView}`; }
}
define('nc-table-view', NCTableView);
