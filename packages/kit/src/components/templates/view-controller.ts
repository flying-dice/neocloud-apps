/**
 * <nc-view-controller> — NCViewController + its NCNavigationItem + toolbarItems.
 *
 * navigationItem: title, prompt, large-title-display-mode, back-button-title,
 *   back-button-display-mode, hides-back-button, item-style (navigator | browser | editor)
 * Light-DOM slots forwarded into the bars:
 *   slot="leading-items"  → navigationItem.leftBarButtonItems
 *   slot="trailing-items" → navigationItem.rightBarButtonItems
 *   slot="title-view"     → navigationItem.titleView
 *   slot="center-items"   → navigationItem.centerItemGroups
 *   slot="search"         → navigationItem.searchController's search bar (stacked)
 *   slot="toolbar-items"  → toolbarItems
 * Content scrolls under translucent bars with automatic content insets
 * (NCScrollView.contentInsetAdjustmentBehavior = .automatic) and drives the large-title
 * collapse and scroll-edge appearance, like UIKit.
 */
import type { CGSize, NSDirectionalEdgeInsets } from '../../foundation/geometry.js';
import { html, css, nothing, type PropertyValues } from 'lit';
import { NCView, define, closestKind, ncKitKind, type NCKitKind } from '../../foundation/view.js';
import type { NCTraitCollection } from '../../foundation/trait-collection.js';
import { cssColor, type NCColor } from '../../foundation/color.js';
import type { NCNavigationItemLargeTitleDisplayMode, NCNavigationItemBackButtonDisplayMode, NCNavigationItemStyle } from '../organisms/navigation-bar.js';
import type { NCNavigationController } from './navigation-controller.js';
import { NCSheetPresentationController, NCPopoverPresentationController, presentController, dismissController, presentedController, presentingController, presentationControllerFor, syncModality, type NCPresentationController, type NCPresentable, type NCPresentableController, type NCViewControllerPresentationStyle } from './presentation-controller.js';
import type { NCSplitViewController } from './split-view-controller.js';
import type { NCTabBarController } from './tab-bar-controller.js';
import '../organisms/navigation-bar.js';
import '../organisms/toolbar.js';
import { NCBarButtonItem } from '../molecules/bar-button-item.js';
import '../molecules/content-unavailable-view.js';
import type { NCContentUnavailableConfiguration } from '../molecules/content-unavailable-configuration.js';
import { NCNavigationItem } from './navigation-item.js';
import type { NCSearchController } from './search-controller.js';

/**
 * @internal A container that animates a child controller out before it leaves implements this: given the child being
 * removed, it returns true when it has taken over the removal (a navigation stack's pop).
 */
export const deferRemoval = Symbol('deferRemoval');

/** NCContentUnavailableConfigurationState */
export interface NCContentUnavailableConfigurationState { traitCollection: NCTraitCollection; searchText: string | null }

export class NCViewController extends NCView {
  static [ncKitKind]: NCKitKind = 'viewController';
  static override properties = {
    ...NCView.properties,
    title: {},
    prompt: {},
    largeTitleDisplayMode: { attribute: 'large-title-display-mode' },
    backButtonTitle: { attribute: 'back-button-title' },
    backButtonDisplayMode: { attribute: 'back-button-display-mode' },
    scrollEdgeAppearance: { attribute: 'scroll-edge-appearance' },
    hidesBackButton: { type: Boolean, attribute: 'hides-back-button' },
    leftItemsSupplementBackButton: { type: Boolean, attribute: 'left-items-supplement-back-button' },
    hidesSearchBarWhenScrolling: { type: Boolean, attribute: 'hides-search-bar-when-scrolling', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    preferredSearchBarPlacement: { attribute: 'preferred-search-bar-placement' },
    itemStyle: { attribute: 'item-style' },
    titleMenuProvider: { attribute: false },
    renamingText: { attribute: false },
    itemGroups: { attribute: false },
    viewBackgroundColor: { attribute: 'view-background-color' },
    // Reflected, so `view.scrolls = false` set in code applies the same styles as the attribute.
    scrolls: { type: Boolean, reflect: true, converter: { fromAttribute: (v: string | null) => v !== 'false', toAttribute: (v: boolean) => (v ? null : 'false') } },
    // Set by containers (navigationController / splitViewController / tabBarController):
    inNavigationController: { type: Boolean, attribute: 'in-navigation-controller' },
    resolvedBackTitle: { attribute: false },
    prefersLargeTitles: { attribute: false },
    standardAppearance: { attribute: 'standard-appearance' },
    inheritedStandardAppearance: { attribute: false },
    inheritedScrollEdgeAppearance: { attribute: false },
    isNavigationBarHidden: { attribute: false },
    isToolbarHidden: { attribute: false },
    showsDisplayModeButton: { attribute: false },
    contentOffsetY: { state: true },
    toolbarAtEdge: { state: true },
    contentUnavailable: { state: true },
  };
  override title = '';
  prompt: string | null = null;
  largeTitleDisplayMode: NCNavigationItemLargeTitleDisplayMode = 'automatic';
  backButtonTitle: string | null = null;
  backButtonDisplayMode: NCNavigationItemBackButtonDisplayMode = 'default';
  /** navigationItem.scrollEdgeAppearance: the bar's look at the scroll edge (transparent when unset, as iOS 15+); 'default' keeps the material and hairline (Messages' conversation). */
  scrollEdgeAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  /** navigationItem.standardAppearance: the bar's look once content scrolls under it (the material when unset). */
  standardAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  /** @internal The navigation controller's navigationBar.standardAppearance and scrollEdgeAppearance, which this
   *  controller's own (navigationItem) appearances override, as in UIKit. */
  inheritedStandardAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  /** @internal */ inheritedScrollEdgeAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  hidesBackButton = false;
  /** NCNavigationItem.leftItemsSupplementBackButton: false (default) lets left bar items replace the back button. */
  leftItemsSupplementBackButton = false;
  /** NCNavigationItem.hidesSearchBarWhenScrolling (false pins the search bar under the navigation bar). */
  hidesSearchBarWhenScrolling = true;
  /** NCNavigationItem.preferredSearchBarPlacement (stacked under the bar; the integrated placements fall back to stacked). */
  preferredSearchBarPlacement: 'automatic' | 'inline' | 'stacked' | 'integrated' | 'integratedButton' | 'integratedCentered' = 'automatic';
  #searchController: NCSearchController | null = null;
  /**
   * @internal The storage behind NCNavigationItem.searchController (set it through `navigationItem`, as in UIKit): its
   * search bar goes under the navigation bar; its results controller over the content. Not named `searchController`,
   * so a subclass can keep its own `searchController` property, as Swift view controllers do.
   */
  get navigationSearchController(): NCSearchController | null { return this.#searchController; }
  set navigationSearchController(sc: NCSearchController | null) {
    const old = this.#searchController;
    if (old === sc) return;
    if (old) { old.searchBar.remove(); old.searchResultsController?.remove(); old.owner = null; }
    this.#searchController = sc;
    if (sc) {
      sc.owner = this;
      this.append(sc.searchBar);
      if (sc.searchResultsController) { sc.searchResultsController.slot = 'search-results'; this.append(sc.searchResultsController); }
    }
    this.requestUpdate();
  }
  itemStyle: NCNavigationItemStyle = 'navigator';
  /** @internal Set through `navigationItem` (titleMenuProvider, renameDelegate, item groups); the bar reads them. */
  titleMenuProvider: (() => import('../../foundation/menu.js').NCMenu | null) | null = null;
  /** @internal */ renamingText: string | null = null;
  /** @internal */ itemGroups: import('../organisms/navigation-bar.js').NCNavigationBarItemGroups | null = null;
  viewBackgroundColor: string | NCColor | null = null;
  scrolls = true;
  inNavigationController = false;
  resolvedBackTitle: string | null = null;
  prefersLargeTitles = false;
  isNavigationBarHidden = false;
  isToolbarHidden = true;
  showsDisplayModeButton = false;
  /** contentScrollView.contentOffset.y */
  contentOffsetY = 0;
  /** The content ends above the toolbar, none scrolls under it: UIKit draws the toolbar with its scroll-edge (transparent) appearance. */
  toolbarAtEdge = true;
  private reportedEdge: boolean | null = null;

  static override styles = [NCView.baseStyles, css`
    /* clip, not hidden: a box with overflow hidden can still be scrolled from code, and scrollIntoView inside a screen
       sliding in (a transcript showing its last message) would scroll the screen sideways and undo the slide. The
       containers above it (navigation, split view, tab bar) clip for the same reason. */
    :host { display: block; position: absolute; inset: 0; overflow: clip; }
    /* While a navigation push or pop moves the content, its background moves with it, as UIKit slides the whole view,
       so the screen it covers or uncovers shows beside it. */
    :host([data-sliding]) { background: transparent !important; }
    :host([data-sliding]) .scroller { background: var(--_vc-bg); }
    /* A view controller that becomes first responder (for key commands and undo) shows no focus ring. */
    :host(:focus) { outline: none; }
    /* No overscroll: the content stops at its ends instead of rubber-banding past them (which shows whatever is behind). */
    .scroller { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: none; -webkit-overflow-scrolling: touch; }
    :host([scrolls=false]) .scroller { overflow: hidden; }
    /* A non-scrolling controller gives its content a definite height (a full-screen board or editor sizes to it). */
    :host([scrolls=false]) .inset { height: 100%; }
    .inset { min-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; }
    /* In a navigation item the search field lines up with the large title (the layout margin), not NCSearchBar's own 8 pt. */
    .search { --nc-m-search-bar-field-inset-h: var(--nc-m-layout-margin-horizontal, 16px); }
    /* A search bar stacked in a popover's navigation bar (XCUIElement frames): the 36 pt field 1 pt under the title row, 15 pt above the content, 16 pt in. */
    .search.in-popover ::slotted(*) { padding: 1px 16px 15px; }
    /* ...and the inset-grouped list starts at the bar bottom: its 35 pt first-section spacing is absorbed by the bar. */
    .search.in-popover { margin-bottom: -35px; }
    .search.pinned { position: sticky; z-index: 3; background: var(--_vc-bg, var(--nc-color-system-background)); }
    .body { position: relative; flex: 1 0 auto; display: flex; flex-direction: column; }
    .search-dim { position: absolute; inset: 0; z-index: 2; background: rgba(0, 0, 0, 0.2); }
    ::slotted(:not([slot])) { flex: none; }
    /* The content scroll view (a collection view added to view) fills the content area, as UIKit's fills the view. */
    /* It grows with its content inside .scroller, which scrolls; a finger (or wheel) that starts on it must reach
       .scroller, so its own overscroll-behavior (right for a collection view that scrolls itself) is lifted. */
    ::slotted(nc-collection-view:not([slot])) { flex: 1 0 auto; overscroll-behavior: auto; }
    /* probe: the bar's origin is navigationBarTop (56.33 on iPhone 16 Pro — not the 62 pt safe-area inset); its background extends up behind the status bar */
    /* A bar that starts above the page (a phone's installed web app: see nc-window) is moved up, not padded less. */
    nc-navigation-bar { position: absolute; top: min(0px, var(--nc-m-navigation-bar-top, var(--nc-safe-area-top, 0px))); left: 0; right: 0;
      padding-top: max(0px, var(--nc-m-navigation-bar-top, var(--nc-safe-area-top, 0px))); --nc-safe-area-top-bar: max(0px, var(--nc-m-navigation-bar-top)); }
    nc-toolbar { position: absolute; left: 0; right: 0; bottom: 0; }
    .bar-layer { transition: opacity 0.25s; }
    .unavailable { position: absolute; left: 0; right: 0; }
  `];

  private didLoadView = false;

  /**
   * Called once, the first time the controller is connected (-[NCViewController viewDidLoad]). Subclasses build their
   * content here, e.g. with lit's `render(html`…`, this)` into the light DOM.
   */
  viewDidLoad(): void {}

  /**
   * @internal The safe area Auto Layout uses for this controller's view: its navigation bar (and large title), toolbar
   * and the window's insets, as UIKit's safeAreaInsets include the bars. A scroll view constrained under them gets
   * them as its adjusted content inset.
   */
  override autoLayoutSafeArea(): NSDirectionalEdgeInsets {
    const inset = this.renderRoot?.querySelector('.inset') as HTMLElement | null;
    if (!inset) return super.autoLayoutSafeArea();
    const style = getComputedStyle(inset);
    return { top: parseFloat(style.paddingTop) || 0, leading: 0, bottom: parseFloat(style.paddingBottom) || 0, trailing: 0 };
  }

  /**
   * @internal The layout margins Auto Layout uses for this controller's view: UIKit's systemMinimumLayoutMargins (16 pt
   * on iPhone, 20 pt on iPad, leading and trailing) inset from the safe area (insetsLayoutMarginsFromSafeArea), so
   * layoutMarginsGuide and readableContentGuide line up with the system's content edges.
   */
  override autoLayoutMargins(): NSDirectionalEdgeInsets {
    const own = (this as { directionalLayoutMargins?: NSDirectionalEdgeInsets | null }).directionalLayoutMargins;
    if (own) return own;
    const side = parseFloat(getComputedStyle(this).getPropertyValue('--nc-m-layout-margin-horizontal')) || 16;
    const safe = this.autoLayoutSafeArea();
    return { top: safe.top, leading: side, bottom: safe.bottom, trailing: side };
  }

  override connectedCallback() {
    // The role attribute the containers' slot rules match (a subclass has its own tag name).
    this.toggleAttribute('view-controller', true);
    super.connectedCallback();
    this.addEventListener('scroll', this.onContentScroll, true);
    this.loadViewIfNeeded();
  }
  /**
   * Element.remove(). A navigation stack keeps its top controller on screen until it has slid out, so a framework
   * that removes a screen when its state changes (Svelte's {#if}) gets UIKit's pop rather than a cut.
   */
  override remove() {
    const parent = this.parentElement as (HTMLElement & { [deferRemoval]?: (vc: NCViewController) => boolean }) | null;
    if (parent?.[deferRemoval]?.(this)) return;
    super.remove();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('scroll', this.onContentScroll, true);
    this.edgeObserver?.disconnect(); this.edgeObserver = undefined; this.edgeObserved.clear();
  }
  private edgeObserver?: ResizeObserver;
  private edgeObserved = new Set<Element>();
  /** Whether the content ends above the bottom bars (toolbar, tab bar), which then draw their scroll-edge appearance; reported to the tab bar controller. */
  private syncScrollEdge() {
    const sv = this.contentScrollView;
    if (sv) { const edge = sv.scrollTop + sv.clientHeight >= sv.scrollHeight - 1; if (edge !== this.toolbarAtEdge) this.toolbarAtEdge = edge; }
    // A tab bar below this controller draws its scroll-edge (transparent) appearance when the content ends above it, as the toolbar does.
    if (this.toolbarAtEdge !== this.reportedEdge) { this.reportedEdge = this.toolbarAtEdge; this.dispatchEvent(new CustomEvent('scrollEdgeChange', { bubbles: true, composed: true, detail: { atEdge: this.toolbarAtEdge } })); }
    // The navigation bar turns transparent at the top edge and takes its material below it; the window follows the
    // change for the colour behind the status bar.
    const top = this.contentOffsetY <= 0;
    if (top !== this.#reportedTop) { this.#reportedTop = top; this.dispatchEvent(new CustomEvent('topEdgeChange', { bubbles: true, composed: true, detail: { atEdge: top } })); }
  }
  #reportedTop: boolean | null = null;

  /** loadViewIfNeeded(): runs viewDidLoad now if it hasn't run (it runs on first connect otherwise). */
  loadViewIfNeeded() {
    if (this.didLoadView) return;
    this.didLoadView = true;
    this.viewDidLoad();
    this.setNeedsUpdateContentUnavailableConfiguration();
  }
  /** NCViewController.isViewLoaded */
  get isViewLoaded(): boolean { return this.didLoadView; }

  /** -[NCViewController viewWillAppear:]: called by containers before the controller becomes visible. */
  viewWillAppear(_animated: boolean): void {}
  /** -[NCViewController viewDidAppear:]: called once the transition that showed the controller has finished. */
  viewDidAppear(_animated: boolean): void {}
  /** -[NCViewController viewWillDisappear:] */
  viewWillDisappear(_animated: boolean): void {}
  /** -[NCViewController viewDidDisappear:] */
  viewDidDisappear(_animated: boolean): void {}

  /** NCViewController.navigationItem: title, bar button items and back-button state as one object. */
  readonly navigationItem = new NCNavigationItem(this);

  /** NCViewController.toolbarItems: shown in the navigation controller's toolbar (isToolbarHidden = false). */
  get toolbarItems(): HTMLElement[] { return [...this.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.slot === 'toolbar-items'); }
  set toolbarItems(items: HTMLElement[]) { this.setToolbarItems(items, false); }
  /** -[NCViewController setToolbarItems:animated:] */
  setToolbarItems(items: HTMLElement[], _animated: boolean) {
    for (const old of this.toolbarItems) if (!items.includes(old)) old.remove();
    for (const item of items) { item.slot = 'toolbar-items'; this.append(item); }
  }

  // ── Editing ──
  #editing = false;
  #editButtonItem: NCBarButtonItem | null = null;
  /** NCViewController.isEditing */
  get isEditing() { return this.#editing; }
  set isEditing(v: boolean) { this.setEditing(v, false); }
  /** -[NCViewController setEditing:animated:]: override to propagate (e.g. collectionView.isEditing = editing), calling super. */
  setEditing(editing: boolean, _animated: boolean) {
    this.#editing = editing;
    if (this.#editButtonItem) { this.#editButtonItem.systemItem = editing ? 'done' : 'edit'; }
  }
  /** NCViewController.editButtonItem: Edit ⇄ Done, toggling setEditing(_:animated:). */
  get editButtonItem(): NCBarButtonItem {
    if (!this.#editButtonItem) {
      const item = new NCBarButtonItem({ systemItem: this.#editing ? 'done' : 'edit' });
      item.addEventListener('primaryActionTriggered', () => this.setEditing(!this.#editing, true));
      this.#editButtonItem = item;
    }
    return this.#editButtonItem;
  }

  // ── Empty states ──
  contentUnavailable: NCContentUnavailableConfiguration | null = null;
  /** NCViewController.contentUnavailableConfiguration: an empty state over the content; null hides it. */
  get contentUnavailableConfiguration() { return this.contentUnavailable; }
  set contentUnavailableConfiguration(c: NCContentUnavailableConfiguration | null) { this.contentUnavailable = c; }
  #contentUnavailableUpdatePending = false;
  /**
   * updateContentUnavailableConfiguration(using:) (iOS 17): override to set contentUnavailableConfiguration from the
   * current state. UIKit calls it when the view first lays out, when traits change, and after
   * setNeedsUpdateContentUnavailableConfiguration().
   */
  updateContentUnavailableConfiguration(_state: NCContentUnavailableConfigurationState): void {}
  /** setNeedsUpdateContentUnavailableConfiguration(): asks for an update before the next frame (coalesced). */
  setNeedsUpdateContentUnavailableConfiguration() {
    if (this.#contentUnavailableUpdatePending) return;
    this.#contentUnavailableUpdatePending = true;
    queueMicrotask(() => {
      this.#contentUnavailableUpdatePending = false;
      this.updateContentUnavailableConfiguration(this.contentUnavailableConfigurationState);
    });
  }
  /** contentUnavailableConfigurationState: the traits (and search text) the configuration is updated for. */
  get contentUnavailableConfigurationState(): NCContentUnavailableConfigurationState {
    return { traitCollection: this.traitCollection, searchText: this.navigationItem.searchController?.searchBar.text ?? null };
  }
  protected override traitCollectionDidChange(previous: NCTraitCollection) {
    super.traitCollectionDidChange(previous);
    if (this.didLoadView) this.setNeedsUpdateContentUnavailableConfiguration();
  }

  // ── Presentation (NCViewController.h) ──
  /** NCViewController.modalPresentationStyle */
  modalPresentationStyle: NCViewControllerPresentationStyle = 'automatic';
  /** NCViewController.sheetPresentationController: configure detents before presenting. */
  readonly sheetPresentationController = new NCSheetPresentationController();
  /** NCViewController.popoverPresentationController: set sourceView before presenting with .popover. */
  readonly popoverPresentationController = new NCPopoverPresentationController();
  /** NCViewController.preferredContentSize: the size a popover shows this controller at (0 = the default for that side). */
  preferredContentSize: CGSize = { width: 0, height: 0 };
  #modalInPresentation = false;
  /** NCViewController.isModalInPresentation: blocks interactive dismissal (the sheet reports didAttemptToDismiss). */
  get isModalInPresentation() { return this.#modalInPresentation; }
  set isModalInPresentation(v: boolean) { this.#modalInPresentation = v; syncModality(this); }
  /** -[NCViewController presentViewController:animated:completion:] */
  present(vc: NCPresentableController, animated = true): Promise<void> { return presentController(this, vc, animated); }
  /** -[NCViewController dismissViewControllerAnimated:completion:] */
  dismiss(animated = true): Promise<void> { return dismissController(this, animated); }
  /** NCViewController.presentedViewController */
  get presentedViewController(): NCPresentable | null { return presentedController(this); }
  /** NCViewController.presentingViewController */
  get presentingViewController(): NCView | null { return presentingController(this); }
  /** NCViewController.presentationController: the presentation's controller (its delegate hears dismiss attempts). */
  get presentationController(): NCPresentationController { return presentationControllerFor(this); }


  // MARK: Child view-controller containment

  #parent: NCViewController | null = null;
  #children: NCViewController[] = [];
  /** NCViewController.children */
  get childViewControllers(): readonly NCViewController[] { return this.#children; }
  /** NCViewController.parent */
  get parentViewController(): NCViewController | null { return this.#parent; }
  /** addChild(_:) — records the relationship (calls willMove(toParent:)); add the child's view yourself, then call didMove(toParent:). */
  addChild(child: NCViewController) {
    if (child.#parent === this) return;
    child.removeFromParent();
    child.willMove(this);
    child.#parent = this;
    this.#children.push(child);
    child.setAttribute('child-view-controller', '');
  }
  /** removeFromParent() — call willMove(toParent: nil) and remove the child's view first, as in UIKit. */
  removeFromParent() {
    const p = this.#parent;
    if (!p) return;
    p.#children = p.#children.filter((c) => c !== this);
    this.#parent = null;
    this.removeAttribute('child-view-controller');
    this.didMove(null);
  }
  /** willMove(toParent:) override point. */
  willMove(_parent: NCViewController | null) {}
  /** didMove(toParent:) override point. */
  didMove(_parent: NCViewController | null) {}

  /**
   * transition(from:to:duration:options:animations:completion:) — swaps two children of this controller: `to`
   * takes `from`'s place in the view hierarchy, with a cross-dissolve when `options` includes it. Appearance
   * callbacks run on both.
   */
  async transition(from: NCViewController, to: NCViewController, duration: number, options: ('transitionCrossDissolve' | 'curveEaseInOut')[] = [], animations?: () => void, completion?: (finished: boolean) => void) {
    if (from.#parent !== this || to.#parent !== this) throw new Error('transition(from:to:) requires both view controllers to be children of the receiver');
    from.viewWillDisappear(true);
    to.viewWillAppear(true);
    from.after(to);
    animations?.();
    if (options.includes('transitionCrossDissolve') && duration > 0) {
      const opts = { duration: duration * 1000, easing: 'ease-in-out' };
      to.style.position = 'absolute'; to.style.inset = '0';
      await Promise.all([to.animate([{ opacity: 0 }, { opacity: 1 }], opts).finished, from.animate([{ opacity: 1 }, { opacity: 0 }], opts).finished]);
      to.style.position = ''; to.style.inset = '';
    }
    from.remove();
    from.viewDidDisappear(true);
    to.viewDidAppear(true);
    completion?.(true);
  }

  /**
   * NCViewController.view. A controller is a custom element and is its own root view, so view calls read as in
   * UIKit: `view.addSubview(collectionView)`, `view.backgroundColor`, `view.window`, `view.traitCollection`.
   */
  get view(): this { return this; }

  /** The nearest ancestor navigation controller (NCViewController.navigationController). */
  get navigationController(): NCNavigationController | null { return closestKind(this, 'navigationController'); }
  /** The nearest ancestor split view controller (NCViewController.splitViewController). */
  get splitViewController(): NCSplitViewController | null { return closestKind(this, 'splitViewController'); }
  /** The nearest ancestor tab bar controller (NCViewController.tabBarController). */
  get tabBarController(): NCTabBarController | null { return closestKind(this, 'tabBarController'); }

  get showsLargeTitle() {
    const m = this.largeTitleDisplayMode;
    return this.inNavigationController && !this.isNavigationBarHidden && (m === 'always' || (m === 'automatic' && this.prefersLargeTitles));
  }

  /**
   * A collection view that scrolls itself (Auto Layout bounded it, e.g. above the keyboard) is the controller's content
   * scroll view: the navigation bar's large title collapses with its offset, as UIKit's does.
   */
  private onContentScroll = (e: Event) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLElement && t.tagName === 'NC-COLLECTION-VIEW' && t.closest('[view-controller]') === this) { this.contentOffsetY = t.scrollTop; this.toolbarAtEdge = t.scrollTop + t.clientHeight >= t.scrollHeight - 1; }
  };
  private onScroll = (e: Event) => { const t = e.target as HTMLElement; this.contentOffsetY = t.scrollTop; this.toolbarAtEdge = t.scrollTop + t.clientHeight >= t.scrollHeight - 1; };

  /** The scroll container (NCViewController.contentScrollView). */
  /** The display-mode button's name, as iPadOS gives it: it hides the sidebar from the sidebar, else shows it. */
  #displayModeButtonLabel(): string {
    return (this.navigationController?.slot ?? this.slot) === 'primary' ? 'Hide Sidebar' : 'Show Sidebar';
  }

  get contentScrollView(): HTMLElement | null { return this.renderRoot.querySelector('.scroller'); }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.syncScrollEdge();
    // Content arrives and resizes after the first update (a diffable data source applies later): look again when it does.
    const sv = this.contentScrollView;
    this.edgeObserver ??= new ResizeObserver(() => requestAnimationFrame(() => this.syncScrollEdge()));
    for (const el of [sv, ...this.children]) if (el && !this.edgeObserved.has(el)) { this.edgeObserved.add(el); this.edgeObserver.observe(el); }
    // view.backgroundColor, else the content scroll view's background (it runs under the bars, as a UIKit scroll
    // view filling the view does), else systemBackground.
    const bg = cssColor(this.backgroundColor ?? this.viewBackgroundColor, 'var(--nc-content-scroll-view-background, var(--nc-color-system-background))');
    this.style.background = bg;
    this.style.setProperty('--_vc-bg', bg);
    // A pinned search bar (and its scope bar) is part of the safe area the empty state centres in, as in UIKit, where it
    // sits in the navigation bar.
    const search = this.renderRoot.querySelector('.search.pinned') as HTMLElement | null;
    if (search && !this.#searchObserver && typeof ResizeObserver !== 'undefined') {
      this.#searchObserver = new ResizeObserver(() => this.style.setProperty('--_vc-search-height', `${search.isConnected ? search.offsetHeight + (search.classList.contains('in-popover') ? 50 /* the empty state centres below the 52 pt search row (XCUIElement frames: list top 604 = popover top + 102) */ : parseFloat(getComputedStyle(search).marginBottom) || 0) : 0}px`));
    }
    if (search !== this.#observedSearch) {
      if (this.#observedSearch) this.#searchObserver?.unobserve(this.#observedSearch);
      if (search) this.#searchObserver?.observe(search);
      this.#observedSearch = search;
      if (!search) this.style.removeProperty('--_vc-search-height');
    }
  }
  #searchObserver: ResizeObserver | null = null;
  #observedSearch: HTMLElement | null = null;

  protected override render() {
    const sc = this.#searchController;
    // NCSearchController.hidesNavigationBarDuringPresentation: on iPhone the bar slides away and the search bar moves up.
    const compactWidth = this.traitCollection.horizontalSizeClass === 'compact';
    // In regular width (iPad) the navigation bar is replaced, at its own position, by a bar holding the centred search
    // field, the Cancel button and the scope bar (no title).
    // A popover keeps its own navigation bar (UIKit does not replace it while searching), so only full-screen content integrates.
    let inPopover = false;
    for (let n: Node | null = this; n && !inPopover; n = n.parentNode ?? (n.getRootNode() instanceof ShadowRoot ? (n.getRootNode() as ShadowRoot).host : null)) inPopover = (n as Element).localName === 'nc-popover';
    // At compact width the search field sits 9 pt closer under the bar (1 pt below the bar's title row), as UIKit's
    // drawer does under a sheet's bar, a large title and a small title alike. Measured on iOS 18 in the Chats and
    // Assistants prototypes (.searchable under an inline title: y 101, not 110). `--nc-search-lift` changes it (0px:
    // the field sits clear of the bar, on the page's ground, as @neocloud/shell's screens have it), and
    // `--nc-search-after` the space taken back under the field (the first section's own header inset follows).
    const searchLift = compactWidth;
    const searchIntegrated = !!sc?.isActive && !compactWidth && !inPopover && this.inNavigationController && !this.isNavigationBarHidden;
    sc?.searchBar.toggleAttribute('integrated', searchIntegrated);
    const searchPresented = searchIntegrated || (!!sc?.isActive && sc.hidesNavigationBarDuringPresentation && compactWidth);
    const hasBar = this.inNavigationController && !this.isNavigationBarHidden;
    const showBar = hasBar && !searchPresented;
    const showToolbar = this.inNavigationController && !this.isToolbarHidden;
    const large = this.showsLargeTitle;
    const largeH = 52;
    const progress = large ? Math.min(1, Math.max(0, this.contentOffsetY / largeH)) : 0;
    const hasSearch = !!this.querySelector(':scope > [slot=search]');
    // A child view controller's safe area includes its parent's bars (UIKit propagates safeAreaInsets to children).
    const child = this.hasAttribute('child-view-controller');
    // Under the iPad floating tab bar a pushed screen's title takes its own row (the bar draws it; see nc-navigation-bar).
    const backShown = this.resolvedBackTitle !== null;
    // Compact search presentation (measured from UIKit): the search bar's top edge sits 5.67 pt above the status bar's bottom, its field 8 pt in; the
    // search bar's 10 pt field inset is 2 pt over that, hence 7.67 pt in all.
    const top = searchIntegrated ? 'var(--nc-m-navigation-bar-top, var(--nc-safe-area-top, 0px))' : searchPresented ? 'calc(var(--nc-safe-area-top, 0px) - 7.67px)' : showBar
      ? `calc(var(--nc-m-navigation-bar-top, var(--nc-safe-area-top, 0px)) + var(--nc-m-navigation-bar-height) + ${large ? `(var(--nc-m-navigation-bar-large-title-height)${backShown ? '' : ' + var(--nc-nav-large-extra, 0px)'})` : '0px'}${this.prompt ? ' + 34px' : ''}${backShown ? ' + var(--nc-nav-title-row, 0px)' : ''})`
      : child ? 'var(--_parent-content-top, var(--nc-safe-area-top, 0px))' : 'var(--nc-safe-area-top, 0px)';
    // The keyboard (reserved by the window while a text input is first responder) covers the bottom bars: the scroll view
    // insets its content by the keyboard's frame, as NCScrollView does when the keyboard appears.
    const barBottom = showToolbar ? 'calc(var(--nc-m-toolbar-height) + var(--nc-safe-area-bottom, 0px))'
      : child ? 'var(--_parent-content-bottom, var(--nc-safe-area-bottom, 0px))' : 'var(--nc-safe-area-bottom, 0px)';
    const bottom = child ? barBottom : `max(${barBottom}, var(--nc-keyboard-height, 0px))`;
    return html`
      <div class="scroller" part="content" @scroll=${this.onScroll}>
        <div class="inset" style="padding-top:${top};padding-bottom:${bottom}${child ? '' : `;--_parent-content-top:${top};--_parent-content-bottom:${bottom}`}">
          ${hasSearch && hasBar ? html`<div class="search ${inPopover ? 'in-popover ' : ''}${!this.hidesSearchBarWhenScrolling || searchPresented ? 'pinned' : ''}" style="top:${top}${searchLift ? ';transform:translateY(var(--nc-search-lift, -9px));margin-bottom:var(--nc-search-after, calc(var(--nc-search-lift, -9px) * 4 / 9))' : ''}"><slot name="search"></slot></div>` : nothing}
          ${sc ? html`<div class="body">
              <slot></slot>
              ${sc.isObscuringBackground ? html`<div class="search-dim" part="search-dimming" @click=${() => { sc.isActive = false; }}></div>` : nothing}
              ${sc.isShowingResults ? html`<slot name="search-results"></slot>` : nothing}
            </div>` : html`<slot></slot>`}
        </div>
      </div>
      ${showBar ? html`<nc-navigation-bar class="bar-layer" part="navigation-bar" .pushed=${backShown} .title=${this.title} .prompt=${this.prompt}
          .backButtonTitle=${this.hidesBackButton || (!this.leftItemsSupplementBackButton && !!this.querySelector(':scope > [slot=leading-items]')) ? null : this.resolvedBackTitle} .backButtonDisplayMode=${this.backButtonDisplayMode} .scrollEdgeAppearance=${this.scrollEdgeAppearance ?? this.inheritedScrollEdgeAppearance} .appearance=${this.standardAppearance ?? this.inheritedStandardAppearance ?? 'default'}
          .largeTitleDisplayMode=${this.largeTitleDisplayMode} .prefersLargeTitles=${this.prefersLargeTitles} item-style=${this.itemStyle}
          .titleMenuProvider=${this.titleMenuProvider} .renamingText=${this.renamingText} .itemGroups=${this.itemGroups}
          @renameCommit=${(e: CustomEvent<{ text: string }>) => { this.navigationItem.titleState.commitRenaming(e.detail.text); }} @renameCancel=${() => this.navigationItem.titleState.cancelRenaming()}
          .collapseProgress=${progress} ?at-scroll-edge=${this.contentOffsetY <= 0} extends-into-safe-area>
          ${this.showsDisplayModeButton ? html`<nc-bar-button-item slot="leading" image="sidebar.leading" accessibility-label=${this.#displayModeButtonLabel()}
              @primaryActionTriggered=${() => this.dispatchEvent(new CustomEvent('displayModeButtonTapped', { bubbles: true, composed: true }))}></nc-bar-button-item>` : nothing}
          <slot name="leading-items" slot="leading"></slot>
          <slot name="trailing-items" slot="trailing"></slot>
          <slot name="title-view" slot="title-view"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${this.title}</span></slot>
          <slot name="center-items" slot="center"></slot>
        </nc-navigation-bar>` : nothing}
      ${showToolbar ? html`<nc-toolbar class="bar-layer" part="toolbar" bar-position="bottom" ?at-scroll-edge=${this.toolbarAtEdge}><slot name="toolbar-items"></slot></nc-toolbar>` : nothing}
      ${this.renderContentUnavailable(hasSearch && hasBar && (!this.hidesSearchBarWhenScrolling || searchPresented) ? `calc(${top} + var(--_vc-search-height, 0px))` : top, bottom)}`;
  }

  private renderContentUnavailable(top: string, bottom: string) {
    const c = this.contentUnavailable;
    if (!c) return nothing;
    return html`<nc-content-unavailable-view class="unavailable" part="content-unavailable" style="top:${top};bottom:${bottom}" .configuration=${c}></nc-content-unavailable-view>`;
  }
}
define('nc-view-controller', NCViewController);
declare global { interface HTMLElementTagNameMap { 'nc-view-controller': NCViewController } }
