/**
 * NCView → LitElement base.
 *
 * Mirrors the parts of NCView every component relies on:
 *  - trait inheritance (traitCollection / traitOverrides / overrideUserInterfaceStyle)
 *  - tintColor inheritance + tintAdjustmentMode
 *  - backgroundColor, alpha, isHidden (the `hidden` attribute), layer.cornerRadius + cornerCurve
 *  - traitCollectionDidChange(previous) / layoutSubviews() hooks
 */
import { LitElement, css, html, type PropertyValues, type CSSResultGroup } from 'lit';
import { ContextConsumer, ContextProvider, ContextRoot } from '@lit/context';
import {
  NCTraitCollection, traitEnvironmentContext, rootTraitEnvironment,
  type TraitEnvironment, type NCTraitValues, type NCUserInterfaceStyle,
} from './trait-collection.js';
import { applyTraitVariables, traitVariables } from './trait-variables.js';
import { cssColor, type NCColor } from './color.js';
import { ContinuousCorners } from './continuous-corners.js';
import type { UndoManager } from './undo-manager.js';
import type { NCKeyCommand } from './key-command.js';
import { applyAccessibility, type NCAccessibilityTrait, type NCAccessibilityCustomAction } from './accessibility.js';
import {
  anchorFor, systemGuide, invalidateView, setNeedsLayout as autoLayoutSetNeedsLayout, layoutIfNeeded as autoLayoutLayoutIfNeeded,
  setContentHuggingPriority, setContentCompressionResistancePriority, contentHuggingPriority, contentCompressionResistancePriority,
  type NCLayoutGuide, type NCLayoutConstraintAxis,
} from './auto-layout.js';
import type { CGRect, CGSize, NSDirectionalEdgeInsets } from './geometry.js';
import { presentMenu, NCMenu, NCMenuAction } from './menu.js';
// The kit's open fallback fonts register when it loads (a side effect a production bundle must keep).
import './system-fonts.js';

export type NCViewTintAdjustmentMode = 'automatic' | 'normal' | 'dimmed';
export type CALayerCornerCurve = 'circular' | 'continuous';
/** CALayer: the backing-layer properties a view exposes through `layer`. */
export interface CALayer { cornerRadius: number; cornerCurve: CALayerCornerCurve; masksToBounds: boolean }

let rootInstalled = false;
/**
 * Declares default trait variables on :root (light, and dark under prefers-color-scheme)
 * so components work without a <nc-window> ancestor.
 */
export function installRootTraitStylesheet(defaults: Partial<NCTraitValues> = {}) {
  if (typeof document === 'undefined' || rootInstalled) return;
  rootInstalled = true;
  // Replays context requests made before their provider upgraded (custom elements upgrade in
  // definition order, so a cell can connect before its collection view / window is defined).
  new ContextRoot().attach(document.documentElement);
  const light = new NCTraitCollection({ ...defaults, userInterfaceStyle: 'light' });
  const dark = new NCTraitCollection({ ...defaults, userInterfaceStyle: 'dark' });
  const decl = (tc: NCTraitCollection) =>
    Object.entries(traitVariables(tc)).map(([k, v]) => `${k}: ${v};`).join('');
  const style = document.createElement('style');
  style.dataset.uikitLit = 'root-traits';
  style.textContent = `:root{${decl(light)}--nc-tint: var(--nc-color-system-blue);}`
    + `@media (prefers-color-scheme: dark){:root{${decl(dark)}--nc-tint: var(--nc-color-system-blue);}}`;
  document.head.prepend(style);
}

function systemPrefersDark() {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
}

/** NCInteraction: an object a view hosts (NCEditMenuInteraction, …); addInteraction(_:) calls didMove(to:). */
export interface NCInteraction { readonly view: HTMLElement | null; didMove?(view: HTMLElement | null): void }

/** NCView.AutoresizingMask */
export type NCViewAutoresizing = 'flexibleLeftMargin' | 'flexibleWidth' | 'flexibleRightMargin' | 'flexibleTopMargin' | 'flexibleHeight' | 'flexibleBottomMargin';

export class NCView extends LitElement {
  static override properties = {
    backgroundColor: { attribute: 'background-color' },
    tintColor: { attribute: 'tint-color' },
    tintAdjustmentMode: { attribute: 'tint-adjustment-mode' },
    alpha: { type: Number },
    cornerRadius: { type: Number, attribute: 'corner-radius' },
    cornerCurve: { attribute: 'corner-curve' },
    clipsToBounds: { type: Boolean, attribute: 'clips-to-bounds' },
    overrideUserInterfaceStyle: { attribute: 'override-user-interface-style' },
    traitOverrides: { attribute: false },
    traitCollection: { state: true },
    isAccessibilityElement: { attribute: false },
    accessibilityLabel: { attribute: 'accessibility-label' },
    accessibilityValue: { attribute: 'accessibility-value' },
    accessibilityHint: { attribute: 'accessibility-hint' },
    accessibilityTraits: { attribute: false },
    accessibilityCustomActions: { attribute: false },
    accessibilityContainerType: { attribute: false },
  };

  backgroundColor: string | NCColor | null = null;
  tintColor: string | NCColor | null = null;
  tintAdjustmentMode: NCViewTintAdjustmentMode = 'automatic';
  alpha = 1;
  cornerRadius = 0;
  cornerCurve: CALayerCornerCurve = 'circular';
  clipsToBounds = false;
  overrideUserInterfaceStyle: NCUserInterfaceStyle = 'unspecified';
  /** NCView.traitOverrides (iOS 17) */
  traitOverrides: Partial<NCTraitValues> = {};
  traitCollection: NCTraitCollection = rootTraitEnvironment.traitCollection;

  // ── NCAccessibility ──
  /** isAccessibilityElement: true makes the view one element for assistive technology (null = the component's default). */
  isAccessibilityElement: boolean | null = null;
  accessibilityLabel: string | null = null;
  accessibilityValue: string | null = null;
  accessibilityHint: string | null = null;
  accessibilityTraits: NCAccessibilityTrait[] = [];
  /** VoiceOver's Actions rotor; on the web they open as a menu from the ContextMenu key or ⇧F10. */
  accessibilityCustomActions: NCAccessibilityCustomAction[] = [];
  /** UIAccessibilityContainerType: semanticGroup / list / landmark / dataTable map to ARIA group / list / region / table. */
  accessibilityContainerType: 'none' | 'dataTable' | 'list' | 'landmark' | 'semanticGroup' = 'none';

  private onAccessibilityKey = (e: KeyboardEvent) => {
    if (!this.accessibilityCustomActions.length || e.target !== this) return;
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    e.preventDefault();
    e.stopPropagation();
    presentMenu(new NCMenu({ title: this.accessibilityLabel ?? '', children: this.accessibilityCustomActions.map((a) =>
      new NCMenuAction({ title: a.name, image: a.image, handler: () => { a.actionHandler(a); } })) }), this);
  };

  /** NCResponder.keyCommands: shortcuts this view offers while it is in the key window's responder chain. */
  get keyCommands(): NCKeyCommand[] { return []; }
  /** NCResponder.undoManager: the window's undo manager. */
  get undoManager(): UndoManager | null {
    return (closestComposed(this, 'nc-window, [nc-window]') as (HTMLElement & { windowUndoManager?: UndoManager }) | null)?.windowUndoManager ?? null;
  }

  protected parentEnvironment: TraitEnvironment | null = null;
  private _env: TraitEnvironment = rootTraitEnvironment;
  private _provider: ContextProvider<typeof traitEnvironmentContext, this>;
  private _corners: ContinuousCorners | null = null;
  /** Elements that always declare the full variable set (NCWindow). */
  protected isTraitRoot = false;

  constructor() {
    super();
    installRootTraitStylesheet();
    this._provider = new ContextProvider(this, { context: traitEnvironmentContext, initialValue: rootTraitEnvironment });
    new ContextConsumer(this, {
      context: traitEnvironmentContext,
      subscribe: true,
      callback: (env) => { this.parentEnvironment = env; this.recomputeTraits(); },
    });
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.#frameRect) this.#applyFrame();
    if (!this.parentEnvironment) this.recomputeTraits();
  }

  private _strippingTitle = false;
  /**
   * UIKit's `title` (NCViewController, NCButton.Configuration, NCNavigationItem…) collides
   * with HTMLElement.title, which browsers show as a hover tooltip. When a component declares
   * a reactive `title`, the attribute is read once and then removed so no tooltip appears.
   */
  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (name === 'title' && this._strippingTitle) return;
    super.attributeChangedCallback(name, old, value);
    if (name === 'title' && value !== null && (this.constructor as typeof NCView).elementProperties.has('title')) {
      this._strippingTitle = true;
      this.removeAttribute('title');
      this._strippingTitle = false;
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._corners?.detach();
  }

  /** Trait overrides contributed by this view (subclasses add more, e.g. presentations → elevated). */
  protected ownTraitOverrides(): Partial<NCTraitValues> {
    const o: Partial<NCTraitValues> = { ...this.traitOverrides };
    if (this.overrideUserInterfaceStyle !== 'unspecified') o.userInterfaceStyle = this.overrideUserInterfaceStyle;
    return o;
  }

  protected recomputeTraits() {
    const parent = this.parentEnvironment ?? {
      ...rootTraitEnvironment,
      traitCollection: rootTraitEnvironment.traitCollection.modifyingTraits({ userInterfaceStyle: systemPrefersDark() ? 'dark' : 'light' }),
    };
    const tc = parent.traitCollection.modifyingTraits(this.ownTraitOverrides());
    // A tint of "tint" / var(--nc-tint) means "inherit" — declaring it would create a cyclic custom property.
    const own = this.tintColor ? cssColor(this.tintColor) : null;
    const tint = own && own !== 'var(--nc-tint)' ? own : parent.tintColor;
    const mode = this.tintAdjustmentMode === 'automatic' ? parent.tintAdjustmentMode : this.tintAdjustmentMode;
    const previous = this.traitCollection;
    const appearanceChanged = this.isTraitRoot || tc.hasDifferentResolvedAppearance(parent.traitCollection);
    if (appearanceChanged) applyTraitVariables(this, tc);
    // A dimmed tint is a neutral grey (UIKit: about 147 light, 106 dark before the dim layer), not systemGray's blue cast.
    if (appearanceChanged || (own && own !== 'var(--nc-tint)') || this.tintAdjustmentMode !== 'automatic') {
      this.style.setProperty('--nc-tint', mode === 'dimmed' ? (tc.isDark ? 'rgb(106,106,106)' : 'rgb(147,147,147)') : (tint ?? 'var(--nc-color-system-blue)'));
    } else {
      // Back to inheriting the tint (tintColor cleared or set to the tint itself): drop the value an earlier tintColor set.
      this.style.removeProperty('--nc-tint');
    }
    this._env = { traitCollection: tc, tintColor: tint, tintAdjustmentMode: mode };
    this._provider.setValue(this._env);
    if (previous !== tc) {
      this.traitCollection = tc;
      if (previous.hasDifferentResolvedAppearance(tc) || previous.layoutDirection !== tc.layoutDirection) this.traitCollectionDidChange(previous);
      for (const r of this.#traitRegistrations) {
        if (r.traits.some((t) => previous[t] !== tc[t])) r.handler(this, previous);
      }
    }
  }

  /**
   * @internal A view configured before it joins the hierarchy (a dequeued cell) takes the traits of the view it's
   * joining, as a UIKit cell already has its collection view's traits when its registration handler runs.
   */
  inheritTraitEnvironment(env: TraitEnvironment) {
    if (this.isConnected) return;
    this.parentEnvironment = env;
    this.recomputeTraits();
  }

  #traitRegistrations = new Set<NCTraitChangeRegistration>();
  /**
   * registerForTraitChanges(_:handler:) (iOS 17): call `handler(view, previousTraitCollection)` when any of the
   * named traits changes, e.g. `registerForTraitChanges(['horizontalSizeClass'], (view) => view.rebuild())`.
   */
  registerForTraitChanges<V extends NCView>(this: V, traits: (keyof NCTraitValues)[], handler: (view: V, previousTraitCollection: NCTraitCollection) => void): NCTraitChangeRegistration {
    const registration: NCTraitChangeRegistration = { traits, handler: handler as NCTraitChangeRegistration['handler'] };
    this.#traitRegistrations.add(registration);
    return registration;
  }
  /** unregisterForTraitChanges(_:) */
  unregisterForTraitChanges(registration: NCTraitChangeRegistration) { this.#traitRegistrations.delete(registration); }

  /** Override point mirroring -traitCollectionDidChange:. */
  protected traitCollectionDidChange(_previous: NCTraitCollection) {}

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has('tintColor') || changed.has('tintAdjustmentMode') || changed.has('overrideUserInterfaceStyle') || changed.has('traitOverrides')) {
      this.recomputeTraits();
    }
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // A constrained view whose content changed re-lays out its host (its intrinsic size may have changed).
    invalidateView(this);
    const a11y = ['isAccessibilityElement', 'accessibilityLabel', 'accessibilityValue', 'accessibilityHint', 'accessibilityTraits', 'accessibilityCustomActions'];
    if (changed.has('accessibilityContainerType') && this.accessibilityContainerType !== 'none') {
      this.setAttribute('role', { dataTable: 'table', list: 'list', landmark: 'region', semanticGroup: 'group' }[this.accessibilityContainerType]);
      if (this.accessibilityLabel) this.setAttribute('aria-label', this.accessibilityLabel);
    }
    if (a11y.some((k) => changed.has(k)) && (this.isAccessibilityElement !== null || this.accessibilityLabel || this.accessibilityTraits.length || this.accessibilityCustomActions.length)) {
      applyAccessibility(this, this);
      if (this.accessibilityCustomActions.length) this.addEventListener('keydown', this.onAccessibilityKey);
      else this.removeEventListener('keydown', this.onAccessibilityKey);
    }
    // Only touch inline styles this view owns: components may paint their own host background.
    if (changed.has('backgroundColor') && (this.backgroundColor || changed.get('backgroundColor'))) {
      if (this.backgroundColor) this.style.backgroundColor = cssColor(this.backgroundColor);
      else this.style.removeProperty('background-color');
    }
    if (changed.has('alpha') && (this.alpha !== 1 || changed.get('alpha') !== undefined)) {
      if (this.alpha !== 1) this.style.opacity = String(this.alpha);
      else this.style.removeProperty('opacity');
    }
    if (changed.has('cornerRadius') || changed.has('cornerCurve')) this.applyLayerCorners();
    if (changed.has('clipsToBounds')) this.style.overflow = this.clipsToBounds ? 'hidden' : '';
    this.layoutSubviews();
  }

  private applyLayerCorners() {
    if (!this.cornerRadius) { this._corners?.detach(); this._corners = null; this.style.removeProperty('clip-path'); this.style.removeProperty('border-radius'); return; }
    if (this.cornerCurve === 'circular') { this._corners?.detach(); this._corners = null; this.style.clipPath = ''; this.style.borderRadius = `${this.cornerRadius}px`; return; }
    this.style.removeProperty('border-radius');
    if (!this._corners) { this._corners = new ContinuousCorners(this, this.cornerRadius, 'continuous'); this._corners.attach(); }
    else this._corners.update(this.cornerRadius, 'continuous');
  }

  /** Override point mirroring -layoutSubviews (called after every render). */
  protected layoutSubviews() {}

  /** A plain view (NCView()) shows its subviews; kit views override render with their own content. */
  protected override render(): unknown { return html`<slot></slot>`; }

  // MARK: Responder chain (NCResponder)

  /** NCResponder.canBecomeFirstResponder (override to return true for screens that take key commands and undo). */
  get canBecomeFirstResponder(): boolean { return false; }
  /** becomeFirstResponder(): focuses the view, so its keyCommands and actions (undo, redo) are first in the chain. */
  becomeFirstResponder(): boolean {
    if (!this.canBecomeFirstResponder) return false;
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.focus({ preventScroll: true });
    return true;
  }
  /** resignFirstResponder() */
  resignFirstResponder(): boolean { if (this.isFirstResponder) this.blur(); return true; }
  /** NCResponder.isFirstResponder */
  get isFirstResponder(): boolean {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el === this;
  }
  /**
   * canPerformAction(_:withSender:) — whether this responder handles an action by name ('undo', 'redo', 'copy', …).
   * By default: whether it has a method of that name.
   */
  canPerformAction(action: string, _sender: unknown): boolean {
    return typeof (this as unknown as Record<string, unknown>)[action] === 'function';
  }

  // MARK: View hierarchy and Auto Layout (auto-layout.ts)

  /** NCView.translatesAutoresizingMaskIntoConstraints (set false on views you constrain, as in UIKit). */
  translatesAutoresizingMaskIntoConstraints = true;
  /** addSubview(_:) */
  addSubview(view: HTMLElement) { this.append(view); }
  /** insertSubview(_:at:) */
  insertSubview(view: HTMLElement, at: number) { this.insertBefore(view, this.children[at] ?? null); }
  /** removeFromSuperview() */
  removeFromSuperview() { this.remove(); }
  /** NCView.superview */
  get superview(): HTMLElement | null { return this.parentElement; }
  /** NCView.isHidden (the `hidden` attribute): a hidden view takes no space and gets no events. */
  get isHidden(): boolean { return this.hidden === true; }
  set isHidden(v: boolean) { this.hidden = v; }
  #layer: CALayer | null = null;
  /**
   * NCView.layer: the view's backing layer properties — cornerRadius, cornerCurve and masksToBounds map onto the
   * view's cornerRadius, cornerCurve and clipsToBounds.
   */
  get layer(): CALayer {
    if (!this.#layer) {
      const view = this;
      this.#layer = {
        get cornerRadius() { return view.cornerRadius; }, set cornerRadius(v: number) { view.cornerRadius = v; },
        get cornerCurve() { return view.cornerCurve; }, set cornerCurve(v: CALayerCornerCurve) { view.cornerCurve = v; },
        get masksToBounds() { return view.clipsToBounds; }, set masksToBounds(v: boolean) { view.clipsToBounds = v; },
      };
    }
    return this.#layer;
  }
  /** NCView.window: the window the view is in (across shadow roots), or null while it isn't in one. */
  get window(): NCView | null { return closestComposed<NCView>(this, 'nc-window, [nc-window]'); }
  get leadingAnchor() { return anchorFor(this, 'leading'); }
  get trailingAnchor() { return anchorFor(this, 'trailing'); }
  get leftAnchor() { return anchorFor(this, 'left'); }
  get rightAnchor() { return anchorFor(this, 'right'); }
  get topAnchor() { return anchorFor(this, 'top'); }
  get bottomAnchor() { return anchorFor(this, 'bottom'); }
  get centerXAnchor() { return anchorFor(this, 'centerX'); }
  get centerYAnchor() { return anchorFor(this, 'centerY'); }
  get widthAnchor() { return anchorFor(this, 'width'); }
  get heightAnchor() { return anchorFor(this, 'height'); }
  get firstBaselineAnchor() { return anchorFor(this, 'firstBaseline'); }
  get lastBaselineAnchor() { return anchorFor(this, 'lastBaseline'); }
  /** NCView.layoutMarginsGuide */
  get layoutMarginsGuide(): NCLayoutGuide { return systemGuide(this, 'margins'); }
  /** NCView.safeAreaLayoutGuide */
  get safeAreaLayoutGuide(): NCLayoutGuide { return systemGuide(this, 'safeArea'); }
  /** NCView.readableContentGuide: the layout margins, narrowed to a readable-width column on wide views. */
  get readableContentGuide(): NCLayoutGuide { return systemGuide(this, 'readable'); }
  /** NCView.keyboardLayoutGuide (no on-screen keyboard on the web: it sits on the safe area's bottom edge). */
  get keyboardLayoutGuide(): NCLayoutGuide { return systemGuide(this, 'keyboard'); }
  /** NCView.subviews: the views it contains, in order (its element children). */
  get subviews(): HTMLElement[] { return [...this.children].filter((c): c is HTMLElement => c instanceof HTMLElement); }
  /** NCView.bounds: the view's own coordinate space, origin zero, in points (unaffected by transforms). */
  get bounds(): CGRect { return { origin: { x: 0, y: 0 }, size: { width: this.offsetWidth, height: this.offsetHeight } }; }
  /** NCView.frame: the view's rectangle in its offset parent's coordinates, in points. */
  get frame(): CGRect { return { origin: { x: this.offsetLeft, y: this.offsetTop }, size: { width: this.offsetWidth, height: this.offsetHeight } }; }
  /**
   * Setting frame places the view absolutely in its superview at that rectangle (`child.view.frame = view.bounds`).
   * With autoresizingMask's flexibleWidth / flexibleHeight it keeps its margins instead of its size, so it follows
   * the superview as UIKit's autoresizing does.
   */
  set frame(rect: CGRect) { this.#frameRect = rect; this.#applyFrame(); }
  #frameRect: CGRect | null = null;
  #autoresizingMask: NCViewAutoresizing[] = [];
  /** NCView.autoresizingMask: with a frame set, flexibleWidth / flexibleHeight keep the margins (the size follows). */
  get autoresizingMask(): NCViewAutoresizing[] { return [...this.#autoresizingMask]; }
  set autoresizingMask(mask: NCViewAutoresizing[]) { this.#autoresizingMask = [...mask]; this.#applyFrame(); }
  #applyFrame() {
    const r = this.#frameRect;
    if (!r) return;
    const parent = this.parentElement;
    const W = parent?.clientWidth ?? 0, H = parent?.clientHeight ?? 0;
    // Before the view is in a superview (frame, then addSubview, as UIKit code goes) the flexible margins can't be known
    // yet: it keeps its size until connectedCallback applies the frame again against the superview.
    const mask = parent ? this.#autoresizingMask : [];
    const st = this.style;
    st.position = 'absolute';
    st.left = `${r.origin.x}px`;
    st.top = `${r.origin.y}px`;
    if (mask.includes('flexibleWidth')) { st.width = 'auto'; st.right = `${W - r.origin.x - r.size.width}px`; } else { st.width = `${r.size.width}px`; st.right = 'auto'; }
    if (mask.includes('flexibleHeight')) { st.height = 'auto'; st.bottom = `${H - r.origin.y - r.size.height}px`; } else { st.height = `${r.size.height}px`; st.bottom = 'auto'; }
  }

  #interactions: NCInteraction[] = [];
  /** NCView.interactions */
  get interactions(): NCInteraction[] { return [...this.#interactions]; }
  /** addInteraction(_:) — the interaction's didMove(to:) gets this view. */
  addInteraction(interaction: NCInteraction) {
    if (this.#interactions.includes(interaction)) return;
    this.#interactions.push(interaction);
    interaction.didMove?.(this);
  }
  /** removeInteraction(_:) */
  removeInteraction(interaction: NCInteraction) {
    const index = this.#interactions.indexOf(interaction);
    if (index < 0) return;
    this.#interactions.splice(index, 1);
    interaction.didMove?.(null);
  }

  /** sizeThatFits(_:): the size the view needs within `size` (the width is kept, the height fits the content). */
  sizeThatFits(size: CGSize): CGSize {
    return this.systemLayoutSizeFitting({ width: size.width, height: 0 }, { withHorizontalFittingPriority: 1000, verticalFittingPriority: 50 });
  }

  /** NCView.layoutFittingCompressedSize: the smallest size; pass its height to fit to the content's height. */
  static readonly layoutFittingCompressedSize: CGSize = { width: 0, height: 0 };
  /** NCView.layoutFittingExpandedSize: the largest size. */
  static readonly layoutFittingExpandedSize: CGSize = { width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY };

  /**
   * systemLayoutSizeFitting(_:withHorizontalFittingPriority:verticalFittingPriority:) — the size the view's content
   * needs. A side whose fitting priority is required (1000) takes the target's value; a lower priority sizes that
   * side to the content. Pending renders in the view's subtree are flushed first, so it can run in viewDidLoad as in
   * UIKit. A view that isn't in a window yet is measured offscreen in the window, as UIKit measures without one.
   *
   *   stack.systemLayoutSizeFitting({ width: 308, height: NCView.layoutFittingCompressedSize.height },
   *     { withHorizontalFittingPriority: NCLayoutPriority.required, verticalFittingPriority: NCLayoutPriority.fittingSizeLevel })
   */
  systemLayoutSizeFitting(targetSize: CGSize, o: { withHorizontalFittingPriority?: number; verticalFittingPriority?: number } = {}): CGSize {
    // Like UIKit, it works before the view is in a window: measure it offscreen in the window (for its trait styles).
    if (!this.isConnected) {
      const host = typeof document !== 'undefined' ? document.querySelector('nc-window, [nc-window]') ?? document.body : null;
      if (!host) return { width: 0, height: 0 };
      const parent = this.parentNode, next = this.nextSibling;
      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;left:-100000px;top:0;visibility:hidden;contain:layout';
      host.append(box);
      box.append(this);
      try { return this.systemLayoutSizeFitting(targetSize, o); } finally {
        if (parent) parent.insertBefore(this, next); else this.remove();
        box.remove();
      }
    }
    flushPendingRenders(this);
    const fixedWidth = (o.withHorizontalFittingPriority ?? 50) >= 1000 && Number.isFinite(targetSize.width);
    const fixedHeight = (o.verticalFittingPriority ?? 50) >= 1000 && Number.isFinite(targetSize.height);
    const st = this.style;
    const saved = [st.position, st.left, st.top, st.width, st.height, st.maxWidth, st.minWidth, st.maxHeight];
    st.position = 'absolute'; st.left = '0px'; st.top = '0px'; st.maxWidth = 'none'; st.minWidth = '0px'; st.maxHeight = 'none';
    st.width = fixedWidth ? `${targetSize.width}px` : 'max-content';
    st.height = fixedHeight ? `${targetSize.height}px` : 'auto';
    const size = { width: this.offsetWidth, height: this.offsetHeight };
    [st.position, st.left, st.top, st.width, st.height, st.maxWidth, st.minWidth, st.maxHeight] = saved;
    return size;
  }

  /** addLayoutGuide(_:) */
  addLayoutGuide(guide: NCLayoutGuide) { guide.owningView = this; }
  /** removeLayoutGuide(_:) */
  removeLayoutGuide(guide: NCLayoutGuide) { if (guide.owningView === this) guide.owningView = null; }
  setContentHuggingPriority(priority: number, axis: NCLayoutConstraintAxis) { setContentHuggingPriority(this, priority, axis); }
  contentHuggingPriority(axis: NCLayoutConstraintAxis) { return contentHuggingPriority(this, axis); }
  setContentCompressionResistancePriority(priority: number, axis: NCLayoutConstraintAxis) { setContentCompressionResistancePriority(this, priority, axis); }
  contentCompressionResistancePriority(axis: NCLayoutConstraintAxis) { return contentCompressionResistancePriority(this, axis); }
  /**
   * NCView.intrinsicContentSize for Auto Layout, in points; NCView.noIntrinsicMetric (-1) for an axis without one.
   * null (the default) measures the view's natural size in the DOM.
   */
  get intrinsicContentSize(): { width: number; height: number } | null { return null; }
  /** NCView.noIntrinsicMetric */
  static readonly noIntrinsicMetric = -1;
  /** invalidateIntrinsicContentSize(): re-lay out the constraints this view takes part in. */
  invalidateIntrinsicContentSize() { invalidateView(this); }
  /** setNeedsLayout() */
  setNeedsLayout() { autoLayoutSetNeedsLayout(this); this.requestUpdate(); }
  /** layoutIfNeeded() */
  layoutIfNeeded() { autoLayoutLayoutIfNeeded(); }
  /**
   * The insets of layoutMarginsGuide when this view hosts constraints: directionalLayoutMargins if the view has
   * them, else UIKit's default 8 pt. Cells and view controllers override this with their real margins.
   */
  autoLayoutMargins(): NSDirectionalEdgeInsets {
    return (this as { directionalLayoutMargins?: NSDirectionalEdgeInsets | null }).directionalLayoutMargins ?? { top: 8, leading: 8, bottom: 8, trailing: 8 };
  }
  /** The insets of safeAreaLayoutGuide when this view hosts constraints. */
  autoLayoutSafeArea(): NSDirectionalEdgeInsets { return { top: 0, leading: 0, bottom: 0, trailing: 0 }; }

  /** The environment this view provides to its subviews. */
  get traitEnvironment(): TraitEnvironment { return this._env; }

  static baseStyles: CSSResultGroup = css`
    :host {
      display: block;
      position: relative;
      isolation: isolate;
      box-sizing: border-box;
      -webkit-font-smoothing: antialiased;
      -webkit-tap-highlight-color: transparent;
      /* UIKit views have no browser press feedback: holding one neither selects its text nor opens the link / image
         callout. Text a view means to be selectable (an input, NCTextView with isSelectable) says so itself. */
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
      text-rendering: optimizeLegibility;
      font-synthesis: none;
      color: var(--nc-color-label);
    }
    :host([hidden]) { display: none !important; }
    *, *::before, *::after { box-sizing: border-box; }
    input, textarea, [contenteditable]:not([contenteditable="false"]) { -webkit-user-select: text; user-select: text; -webkit-touch-callout: default; }
  `;

  static override styles: CSSResultGroup = NCView.baseStyles;
}

/** Element.closest across shadow roots, so a view rendered inside a container's shadow root still finds its window. */
/** A registration returned by registerForTraitChanges (NCTraitChangeRegistration). */
export interface NCTraitChangeRegistration { traits: (keyof NCTraitValues)[]; handler: (view: NCView, previous: NCTraitCollection) => void }

export function closestComposed<E extends Element = HTMLElement>(from: Element, selector: string): E | null {
  let el: Element | null = from;
  while (el) {
    const hit = el.closest(selector);
    if (hit) return hit as E;
    const root = el.getRootNode();
    el = root instanceof ShadowRoot ? root.host : null;
  }
  return null;
}

/**
 * The kind of container a NCView class is, as a static symbol so subclasses inherit it (a subclass defined as
 * `define('projects-root-tab-bar-controller', …)` has its own tag name, so tag selectors can't find it), and so it
 * is known before the element connects.
 */
export const ncKitKind = Symbol.for('uikit-lit.kind');
export type NCKitKind = 'viewController' | 'navigationController' | 'tabBarController' | 'splitViewController' | 'collectionView' | 'listSection' | 'listCell' | 'barButtonItem';
/** Whether an element is a view controller, navigation controller, … (or a subclass of one). */
export function isKind(el: Element | null | undefined, kind: NCKitKind): boolean {
  return !!el && (el.constructor as { [ncKitKind]?: NCKitKind })[ncKitKind] === kind;
}
/** The nearest ancestor of a kind (across shadow roots), e.g. a view controller's navigation controller. */
export function closestKind<E extends Element>(from: Element, kind: NCKitKind): E | null {
  for (let el: Element | null = from.parentElement ?? ((from.getRootNode() as ShadowRoot).host ?? null); el;
    el = el.parentElement ?? (el.getRootNode() instanceof ShadowRoot ? (el.getRootNode() as ShadowRoot).host : null)) {
    if (isKind(el, kind)) return el as E;
  }
  return null;
}

export function define(name: string, ctor: CustomElementConstructor) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}

// NCView itself is <nc-view>, so `new NCView()` makes a plain view, as NCView() does in UIKit (a spacer, a container).
if (typeof customElements !== 'undefined') define('nc-view', NCView);

/**
 * Runs the pending Lit renders a view's layout depends on, so it can be measured now: its ancestors' (outermost
 * first: a controller that hasn't rendered has no slot for its subviews yet), then the view's and everything inside
 * it (light and shadow trees).
 */
function flushPendingRenders(root: Element) {
  type Reactive = Element & { isUpdatePending?: boolean; performUpdate?: () => void };
  const flush = (el: Element) => {
    const reactive = el as Reactive;
    if (reactive.isUpdatePending && typeof reactive.performUpdate === 'function') reactive.performUpdate();
  };
  const ancestors: Element[] = [];
  for (let el: Element | null = root.parentElement ?? ((root.getRootNode() as ShadowRoot).host ?? null); el;
    el = el.parentElement ?? (el.getRootNode() instanceof ShadowRoot ? (el.getRootNode() as ShadowRoot).host : null)) ancestors.push(el);
  for (const el of ancestors.reverse()) flush(el);
  const visit = (el: Element) => {
    flush(el);
    for (const child of el.children) visit(child);
    if (el.shadowRoot) for (const child of el.shadowRoot.children) visit(child);
  };
  visit(root);
}
