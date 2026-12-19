/**
 * NCMenu / NCMenuAction / NCMenuElement (NCMenu.h, NCMenuAction.h, NCMenuElement.h).
 * Plain data — presented by <nc-menu> (see components/organisms/menu.ts).
 */
import type { NCImage } from './image.js';
export type NCMenuElementState = 'off' | 'on' | 'mixed';
export type NCMenuElementAttribute = 'disabled' | 'destructive' | 'hidden' | 'keepsMenuPresented';
export type NCMenuElementSize = 'small' | 'medium' | 'large' | 'automatic';
export type NCMenuOption = 'displayInline' | 'destructive' | 'singleSelection' | 'displayAsPalette';

export interface NCActionInit {
  /** Defaults to "", as NCMenuAction(handler:) does. */
  title?: string;
  subtitle?: string;
  /** An SF Symbol name or a NCImage. */
  image?: string | NCImage | null;
  identifier?: string;
  discoverabilityTitle?: string;
  attributes?: NCMenuElementAttribute[];
  state?: NCMenuElementState;
  handler?: (action: NCMenuAction) => void;
}

export class NCMenuAction {
  readonly kind = 'action' as const;
  title: string;
  subtitle: string | null;
  image: string | NCImage | null;
  identifier: string;
  attributes: NCMenuElementAttribute[];
  state: NCMenuElementState;
  handler: ((action: NCMenuAction) => void) | null;
  constructor(init: NCActionInit) {
    this.title = init.title ?? '';
    this.subtitle = init.subtitle ?? null;
    this.image = init.image ?? null;
    this.identifier = init.identifier ?? `action-${Math.random().toString(36).slice(2)}`;
    this.attributes = init.attributes ?? [];
    this.state = init.state ?? 'off';
    this.handler = init.handler ?? null;
  }
  get isDestructive() { return this.attributes.includes('destructive'); }
  get isDisabled() { return this.attributes.includes('disabled'); }
  get isHidden() { return this.attributes.includes('hidden'); }
  /**
   * performWithSender(_:target:) — runs the action's handler, as choosing it does (a bar button item's primaryAction,
   * a segment's action). `item.primaryAction?.performWithSender(null, { target: null })`
   */
  performWithSender(_sender: unknown, _options: { target?: unknown } = {}) { this.handler?.(this); }
}

export interface NCMenuInit {
  title?: string;
  subtitle?: string;
  /** An SF Symbol name or a NCImage. */
  image?: string | NCImage | null;
  identifier?: string;
  options?: NCMenuOption[];
  preferredElementSize?: NCMenuElementSize;
  children: NCMenuElement[];
}

export class NCMenu {
  readonly kind = 'menu' as const;
  title: string;
  subtitle: string | null;
  image: string | NCImage | null;
  identifier: string;
  options: NCMenuOption[];
  preferredElementSize: NCMenuElementSize;
  children: NCMenuElement[];
  constructor(init: NCMenuInit) {
    this.title = init.title ?? '';
    this.subtitle = init.subtitle ?? null;
    this.image = init.image ?? null;
    this.identifier = init.identifier ?? `menu-${Math.random().toString(36).slice(2)}`;
    this.options = init.options ?? [];
    this.preferredElementSize = init.preferredElementSize ?? 'large';
    this.children = init.children;
  }
  get displaysInline() { return this.options.includes('displayInline'); }
  get isSingleSelection() { return this.options.includes('singleSelection'); }
  /** replacingChildren(_:) — a copy of the menu (title, image, identifier, options) with other children. */
  replacingChildren(children: NCMenuElement[]): NCMenu {
    return new NCMenu({ title: this.title, subtitle: this.subtitle ?? undefined, image: this.image, identifier: this.identifier,
      options: [...this.options], preferredElementSize: this.preferredElementSize, children });
  }
  /** NCMenu.selectedElements */
  get selectedElements(): NCMenuAction[] {
    return this.children.flatMap((c) => (c.kind === 'action' ? (c.state === 'on' ? [c] : []) : c.kind === 'menu' && c.displaysInline ? c.selectedElements : []));
  }
}

/**
 * NCDeferredMenuElement: children supplied when the menu opens. `new NCDeferredMenuElement(provider)` loads once and
 * caches; `NCDeferredMenuElement.uncached(provider)` asks every time (e.g. an Assignee menu that tracks People).
 */
export class NCDeferredMenuElement {
  readonly kind = 'deferred' as const;
  #cache: NCMenuElement[] | null = null;
  constructor(readonly provider: (completion: (elements: NCMenuElement[]) => void) => void, readonly isCached = true) {}
  static uncached(provider: (completion: (elements: NCMenuElement[]) => void) => void) { return new NCDeferredMenuElement(provider, false); }

  /** @internal The elements now (null while an asynchronous provider is pending; `onLoad` fires when it completes). */
  load(onLoad: () => void): NCMenuElement[] | null {
    if (this.isCached && this.#cache) return this.#cache;
    let now: NCMenuElement[] | null = null;
    let sync = true;
    this.provider((elements) => {
      if (this.isCached) this.#cache = elements;
      if (sync) now = elements; else { pending.set(this, elements); onLoad(); }
    });
    sync = false;
    return now ?? pending.get(this) ?? null;
  }
}
const pending = new WeakMap<NCDeferredMenuElement, NCMenuElement[]>();

export type NCMenuElement = NCMenu | NCMenuAction | NCDeferredMenuElement;

/** A copy of `menu` with deferred elements replaced by what they load ("Loading…" while pending). */
export function resolveDeferredElements(menu: NCMenu, onLoad: () => void): NCMenu {
  const children = menu.children.flatMap((c): NCMenuElement[] => {
    if (c.kind === 'deferred') return c.load(onLoad) ?? [new NCMenuAction({ title: 'Loading…', attributes: ['disabled'] })];
    if (c.kind === 'menu') return [resolveDeferredElements(c, onLoad)];
    return [c];
  });
  const copy = new NCMenu({ title: menu.title, subtitle: menu.subtitle ?? undefined, image: menu.image, identifier: menu.identifier,
    options: menu.options, preferredElementSize: menu.preferredElementSize, children });
  return copy;
}


/** Convenience constructors matching Swift spelling: NCMenuAction(title:image:handler:), NCMenu(title:children:) */
export const action = (init: NCActionInit) => new NCMenuAction(init);
export const menu = (init: NCMenuInit) => new NCMenu(init);

/** Presentation hook, installed by components/organisms/menu.ts (avoids an import cycle). */
export interface MenuPresentationOptions {
  preferredEdge?: 'top' | 'bottom' | 'auto';
  /** false: no full-window tap catcher (a context menu's backdrop handles outside taps). */
  dismissesOnOutsideTap?: boolean;
  /** false: the source isn't drawn at 50% while the menu shows (a context menu's preview stays opaque). */
  dimsSource?: boolean;
  /** Space between the source and the menu, in points (0.5 for a pull-down menu; a context menu's preview leaves 16). */
  spacing?: number;
  /** The menu's edge that lines up with the source's (a context menu's preview); without it, a pull-down menu's rule. */
  alignment?: 'leading' | 'center' | 'trailing';
  /** An exact panel frame in the presenting window's coordinates (a regular-width context menu), overriding the source-relative placement. */
  frame?: { left: number; top: number; width: number };
}
type MenuPresenter = (menu: NCMenu, source: HTMLElement, options?: MenuPresentationOptions) => HTMLElement | void;
let presenter: MenuPresenter | null = null;
export function setMenuPresenter(fn: MenuPresenter) { presenter = fn; }
/** Presents `menu` anchored to `source`; returns the menu element (it dispatches didDismiss when it closes). */
export function presentMenu(menu: NCMenu, source: HTMLElement, options?: MenuPresentationOptions): HTMLElement | void {
  if (!presenter) { console.warn('[nc-kit] import components/organisms/menu to present menus'); return; }
  return presenter(menu, source, options);
}

/** NCContextMenuConfiguration (NCContextMenuConfiguration.h) */
export class NCContextMenuConfiguration {
  identifier: string;
  /** Builds the preview: a view controller (or any element) shown above the menu. Without one, the menu attaches to the source. */
  previewProvider: (() => HTMLElement | null) | null;
  /** Builds the menu; `suggestedActions` is empty here (no system-suggested actions). */
  actionProvider: ((suggestedActions: NCMenuElement[]) => NCMenu | null) | null;
  constructor(init: { identifier?: string; previewProvider?: (() => HTMLElement | null) | null; actionProvider?: ((suggestedActions: NCMenuElement[]) => NCMenu | null) | null } = {}) {
    this.identifier = init.identifier ?? `menu-${Math.random().toString(36).slice(2)}`;
    this.previewProvider = init.previewProvider ?? null;
    this.actionProvider = init.actionProvider ?? null;
  }
}

/** UIContextMenuInteractionCommitAnimating: passed to willPerformPreviewActionForMenuWith when the preview is tapped. */
export class NCContextMenuInteractionCommitAnimator {
  preferredCommitStyle: 'pop' | 'dismiss' = 'pop';
  #completions: (() => void)[] = [];
  constructor(readonly previewViewController: HTMLElement | null) {}
  addCompletion(completion: () => void) { this.#completions.push(completion); }
  /** @internal Runs once the menu has gone. */
  runCompletions() { for (const c of this.#completions.splice(0)) c(); }
}
