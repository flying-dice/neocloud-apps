/**
 * NCBarButtonItemGroup (NCBarButtonItem.h): a set of bar button items the bar lays out together. As centre items on an
 * editor-style navigation bar a group is either fixed (always shown), optional (may collapse) or movable (the user
 * rearranges it). A group that does not fit shows its representativeItem instead. The layout is pure arithmetic:
 * `layoutBarItems` places items and fixedSpace / flexibleSpace over an available width.
 */
export interface NCBarItemLike { width?: number; isSpace?: 'fixed' | 'flexible' | boolean }

export type NCBarButtonItemGroupKind = 'fixed' | 'optional' | 'movable';

export class NCBarButtonItemGroup<Item extends NCBarItemLike = NCBarItemLike> {
  barButtonItems: Item[];
  representativeItem: Item | null;
  readonly kind: NCBarButtonItemGroupKind;
  /** True while the bar shows `representativeItem` in place of `barButtonItems` (NCBarButtonItemGroup.isDisplayingRepresentativeItem). */
  isDisplayingRepresentativeItem = false;

  constructor(init: { barButtonItems: Item[]; representativeItem?: Item | null; kind?: NCBarButtonItemGroupKind }) {
    this.barButtonItems = init.barButtonItems;
    this.representativeItem = init.representativeItem ?? null;
    this.kind = init.kind ?? 'fixed';
  }

  /** NCBarButtonItemGroup.fixedGroup(items:) */
  static fixedGroup<I extends NCBarItemLike>(items: I[]) { return new NCBarButtonItemGroup<I>({ barButtonItems: items, kind: 'fixed' }); }
  /** NCBarButtonItemGroup.optionalGroup(customizationIdentifier:isInDefaultCustomization:items:) */
  static optionalGroup<I extends NCBarItemLike>(customizationIdentifier: string, items: I[], isInDefaultCustomization = true, representativeItem: I | null = null) {
    const g = new NCBarButtonItemGroup<I>({ barButtonItems: items, representativeItem, kind: 'optional' });
    g.customizationIdentifier = customizationIdentifier; g.isInDefaultCustomization = isInDefaultCustomization; return g;
  }
  /** NCBarButtonItemGroup.movableGroup(customizationIdentifier:representativeItem:items:) */
  static movableGroup<I extends NCBarItemLike>(customizationIdentifier: string, representativeItem: I, items: I[]) {
    const g = new NCBarButtonItemGroup<I>({ barButtonItems: items, representativeItem, kind: 'movable' });
    g.customizationIdentifier = customizationIdentifier; return g;
  }
  customizationIdentifier: string | null = null;
  isInDefaultCustomization = true;

  /** Width of the group laid out as items; spaces count their width (fixed) or zero (flexible). */
  get naturalWidth() { return this.barButtonItems.reduce((w, i) => w + (i.isSpace === 'flexible' ? 0 : (i.width ?? 0)), 0); }

  /** Collapse to the representative item when the group does not fit `available`. Fixed groups never collapse. */
  fit(available: number): Item[] {
    const fits = this.naturalWidth <= available;
    this.isDisplayingRepresentativeItem = !fits && this.kind !== 'fixed' && this.representativeItem !== null;
    return this.isDisplayingRepresentativeItem ? [this.representativeItem!] : this.barButtonItems;
  }
}

export interface PlacedBarItem<Item> { item: Item; x: number; width: number }

/** Lay items left to right: fixed widths are honoured, flexibleSpaces share what is left equally (NCToolbar / NCNavigationBar rule). */
export function layoutBarItems<Item extends NCBarItemLike>(items: Item[], available: number): PlacedBarItem<Item>[] {
  const fixed = items.reduce((w, i) => w + (i.isSpace === 'flexible' ? 0 : (i.width ?? 0)), 0);
  const flex = items.filter((i) => i.isSpace === 'flexible').length;
  const share = flex ? Math.max(0, available - fixed) / flex : 0;
  let x = 0;
  return items.map((item) => {
    const width = item.isSpace === 'flexible' ? share : (item.width ?? 0);
    const placed = { item, x, width }; x += width; return placed;
  });
}

/** Centre-item groups of an editor navigation bar, in order, collapsing non-fixed groups from the end until all fit. */
export function layoutCenterGroups<Item extends NCBarItemLike>(groups: NCBarButtonItemGroup<Item>[], available: number): Item[] {
  for (const g of groups) g.isDisplayingRepresentativeItem = false;
  const width = () => groups.reduce((w, g) => w + (g.isDisplayingRepresentativeItem ? (g.representativeItem?.width ?? 0) : g.naturalWidth), 0);
  for (let i = groups.length - 1; i >= 0 && width() > available; i--) {
    const g = groups[i];
    if (g.kind !== 'fixed' && g.representativeItem) g.isDisplayingRepresentativeItem = true;
  }
  return groups.flatMap((g) => (g.isDisplayingRepresentativeItem ? [g.representativeItem!] : g.barButtonItems));
}
