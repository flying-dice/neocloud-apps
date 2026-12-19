/**
 * <ui-navigation-controller> — UINavigationController (UINavigationController.h)
 *
 * Child <ui-view-controller>s form the stack (last = topViewController).
 * prefers-large-titles (navigationBar.prefersLargeTitles), navigation-bar-hidden, toolbar-hidden.
 * pushViewController(vc, animated) / popViewController(animated) / popToRootViewController(animated)
 * / setViewControllers(vcs, animated). Back button and left-edge swipe pop.
 * Push/pop use UIKit's parallax: incoming content slides from the trailing edge, outgoing
 * moves 30% and dims, bars cross-fade (timing: systemTransitions.navigationPush).
 *
 * The children can also be changed directly, as a framework renders them from state (Svelte's {#if}). The stack then
 * follows them as SwiftUI's NavigationStack(path:) follows its path: a controller appended on top slides in, the top
 * one removed slides out (it stays on screen until it has), and any other change shows the new top at once.
 */
import type { CGSize } from '../../foundation/geometry.js';
import { html, css, type PropertyValues } from 'lit';
import { UIView, define, uikitKind, type UIKitKind } from '../../foundation/view.js';
import { springEasing, systemTransitions } from '../../foundation/timing.js';
import { UIViewController, deferRemoval } from './view-controller.js';
import { UISheetPresentationController, UIPopoverPresentationController, presentController, dismissController, presentedController, presentingController, presentationControllerFor, syncModality, type UIPresentationController, type UIPresentable, type UIPresentableController, type UIViewControllerPresentationStyle } from './presentation-controller.js';

export class UINavigationController extends UIView {
  static [uikitKind]: UIKitKind = 'navigationController';
  static override properties = {
    ...UIView.properties,
    prefersLargeTitles: { type: Boolean, attribute: 'prefers-large-titles' },
    standardAppearance: { attribute: 'standard-appearance' },
    scrollEdgeAppearance: { attribute: 'scroll-edge-appearance' },
    isNavigationBarHidden: { type: Boolean, attribute: 'navigation-bar-hidden' },
    keepsPopped: { type: Boolean, attribute: 'keeps-popped' },
    isToolbarHidden: { type: Boolean, attribute: 'toolbar-hidden', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    showsDisplayModeButton: { attribute: false },
  };
  prefersLargeTitles = false;
  /**
   * navigationBar.standardAppearance and scrollEdgeAppearance: every controller's bar in the stack, unless its own
   * navigationItem says otherwise. 'default' at both is iOS 12's bar: the material, whether or not content is under it.
   */
  standardAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  scrollEdgeAppearance: 'default' | 'opaque' | 'transparent' | null = null;
  isNavigationBarHidden = false;
  isToolbarHidden = true;
  showsDisplayModeButton = false;
  private transitioning = false;
  private mo?: MutationObserver;
  /** The stack as it was last laid out: what a change to the children is compared with. */
  #shown: UIViewController[] = [];
  /** Removed controllers kept on screen until they have slid out. */
  #leaving = new Set<UIViewController>();
  /** @internal Set while presented: the presentation calls the appearance methods. */
  appearanceDrivenByPresentation = false;
  /** The controller that has received viewDidAppear (UIKit's appearance bookkeeping). */
  private appeared: UIViewController | null = null;

  get viewControllers(): UIViewController[] {
    return Array.from(this.children).filter((c): c is UIViewController => c instanceof UIViewController && !this.#leaving.has(c) && !this.#popped.has(c));
  }
  /**
   * `keeps-popped`: for a stack whose screens a framework owns (React, Vue, Svelte rendering them from its state). A
   * controller the stack pops by itself (the back button, an edge swipe) slides out and stays in the DOM, hidden and off
   * the stack, until its owner takes it away in answer to `didShow`. A framework finds the old node where it left it
   * (Vue looks up its parent to put its placeholder there). Without it, the stack removes what it pops, as UIKit does.
   */
  keepsPopped = false;
  #popped = new Set<UIViewController>();
  /** UINavigationController.viewControllers: assigning replaces the stack without animation (setViewControllers). */
  set viewControllers(vcs: UIViewController[]) { this.setViewControllers(vcs, false); }
  get topViewController(): UIViewController | null { return this.viewControllers.at(-1) ?? null; }

  /** UINavigationController(rootViewController:) */
  constructor(rootViewController?: UIViewController) {
    super();
    if (rootViewController) this.append(rootViewController);
  }

  /**
   * UINavigationController.navigationBar: the bar's settings shared by the stack (prefersLargeTitles). Each
   * controller draws its own bar from them.
   */
  readonly navigationBar = ((nav: UINavigationController) => ({
    get prefersLargeTitles() { return nav.prefersLargeTitles; },
    set prefersLargeTitles(v: boolean) { nav.prefersLargeTitles = v; },
  }))(this);

  #didLoadView = false;
  /** -[UIViewController viewDidLoad]: called once, the first time the navigation controller is connected. */
  viewDidLoad(): void {}

  // ── Presentation (UIViewController.h) ──
  /** UIViewController.modalPresentationStyle */
  modalPresentationStyle: UIViewControllerPresentationStyle = 'automatic';
  /** UIViewController.sheetPresentationController: configure detents before presenting. */
  readonly sheetPresentationController = new UISheetPresentationController();
  /** UIViewController.popoverPresentationController: set sourceView before presenting with .popover. */
  readonly popoverPresentationController = new UIPopoverPresentationController();
  /** UIViewController.preferredContentSize: the size a popover shows this stack at (0 = the default for that side). */
  preferredContentSize: CGSize = { width: 0, height: 0 };
  #modalInPresentation = false;
  /** UIViewController.isModalInPresentation: blocks interactive dismissal (the sheet reports didAttemptToDismiss). */
  get isModalInPresentation() { return this.#modalInPresentation; }
  set isModalInPresentation(v: boolean) { this.#modalInPresentation = v; syncModality(this); }
  /** -[UIViewController presentViewController:animated:completion:] */
  present(vc: UIPresentableController, animated = true): Promise<void> { return presentController(this, vc, animated); }
  /** -[UIViewController dismissViewControllerAnimated:completion:] */
  dismiss(animated = true): Promise<void> { return dismissController(this, animated); }
  /** UIViewController.presentedViewController */
  get presentedViewController(): UIPresentable | null { return presentedController(this); }
  /** UIViewController.presentingViewController */
  get presentingViewController(): UIView | null { return presentingController(this); }
  /** UIViewController.presentationController: the presentation's controller (its delegate hears dismiss attempts). */
  get presentationController(): UIPresentationController { return presentationControllerFor(this); }


  static override styles = [UIView.baseStyles, css`
    :host { display: block; position: relative; overflow: clip; height: 100%; }
    /* A covered controller stays laid out, as UIKit keeps the views under the top one: shown again by a pop, it is
       already drawn (its rows' insets, icons and bar) and still scrolled where it was. It is invisible, so it takes no
       taps, focus or accessibility; inherit rather than visible, so a stack inside a covered screen stays hidden. */
    ::slotted([view-controller]:not([data-visible])) { visibility: hidden; }
  `];

  override connectedCallback() {
    this.toggleAttribute('navigation-controller', true);
    super.connectedCallback();
    if (!this.#didLoadView) { this.#didLoadView = true; this.viewDidLoad(); }
    this.mo = new MutationObserver(() => this.#reconcile());
    this.mo.observe(this, { childList: true });
    this.addEventListener('backButtonTapped', this.onBack);
    this.addEventListener('pointerdown', this.onEdgeSwipe);
  }
  override disconnectedCallback() { super.disconnectedCallback(); this.mo?.disconnect(); }

  private onBack = (e: Event) => { e.stopPropagation(); this.popViewController(true); };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.#reconcile();
    // First appearance of the root controller, once the stack is on screen (a stack in an unselected tab appears
    // when its tab is selected: the tab bar controller forwards the appearance calls below; a presented stack appears
    // when its presentation transition ends, and the presentation calls them).
    const top = this.topViewController;
    if (!this.appeared && top && this.checkVisibility() && !this.appearanceDrivenByPresentation) { top.viewWillAppear(false); top.viewDidAppear(false); this.appeared = top; }
  }

  // Appearance forwarded from a container (a tab bar controller switching tabs), as UINavigationController forwards
  // its own appearance to its top view controller.
  viewWillAppear(animated: boolean) { const top = this.topViewController; if (top && top !== this.appeared) top.viewWillAppear(animated); }
  viewDidAppear(animated: boolean) { const top = this.topViewController; if (top && top !== this.appeared) { top.viewDidAppear(animated); this.appeared = top; } }
  viewWillDisappear(animated: boolean) { this.appeared?.viewWillDisappear(animated); }
  viewDidDisappear(animated: boolean) { const a = this.appeared; this.appeared = null; a?.viewDidDisappear(animated); }

  private configureChildren() {
    const vcs = this.viewControllers;
    vcs.forEach((vc, i) => {
      vc.inNavigationController = true;
      vc.prefersLargeTitles = this.prefersLargeTitles;
      vc.inheritedStandardAppearance = this.standardAppearance;
      vc.inheritedScrollEdgeAppearance = this.scrollEdgeAppearance;
      vc.isNavigationBarHidden = this.isNavigationBarHidden;
      vc.isToolbarHidden = this.isToolbarHidden;
      const prev = vcs[i - 1];
      vc.resolvedBackTitle = prev ? (prev.backButtonTitle ?? (prev.title || 'Back')) : null;
      vc.showsDisplayModeButton = i === 0 && this.showsDisplayModeButton;
      if (!this.transitioning) vc.toggleAttribute('data-visible', i === vcs.length - 1);
    });
    if (!this.transitioning) {
      const changed = vcs.at(-1) !== this.#shown.at(-1);
      this.#shown = vcs;
      // The screen on top changed: the window follows it for the colour behind the status bar.
      if (changed) this.dispatchEvent(new CustomEvent('navigationDidChange', { bubbles: true, composed: true }));
    }
  }

  /** Whether a change can be animated: the stack is on screen. */
  #canAnimate() { return this.isConnected && this.checkVisibility(); }

  /**
   * Brings the screen in line with the children after they were changed directly: a controller appended on top is
   * pushed, the top one removed is popped, and anything else (the first layout, the stack replaced, a change while the
   * stack is hidden) shows the new top without animation. A change made during a transition waits for its end.
   */
  #reconcile() {
    if (this.transitioning) return;
    const before = this.#shown;
    const now = this.viewControllers;
    const from = before.at(-1);
    const to = now.at(-1);
    let common = 0;
    while (common < before.length && common < now.length && before[common] === now[common]) common++;
    if (from && to && from !== to && this.#canAnimate()) {
      if (common === before.length) { void this.#push(from, to, true); return; }
      if (common === now.length && this.#leaving.has(from)) { void this.#pop(from, to, true).then(() => this.#reconcile()); return; }
    }
    for (const vc of this.#leaving) { vc.remove(); this.#leaving.delete(vc); }
    const appeared = this.appeared;
    if (appeared && to !== appeared) {
      appeared.viewWillDisappear(false); to?.viewWillAppear(false);
      this.configureChildren();
      appeared.viewDidDisappear(false); to?.viewDidAppear(false); this.appeared = to ?? null;
    } else this.configureChildren();
  }

  /**
   * Called when a child controller is removed. The top one stays (out of viewControllers) until it has slid out over
   * the one that is now on top; #reconcile, run once the framework has made all of its changes, decides.
   */
  [deferRemoval](vc: UIViewController): boolean {
    if (this.#popped.delete(vc)) return false;
    if (this.transitioning || this.#leaving.has(vc) || vc !== this.#shown.at(-1) || this.#shown.length < 2 || !this.#canAnimate()) return false;
    this.#leaving.add(vc);
    queueMicrotask(() => this.#reconcile());
    return true;
  }

  /**
   * Frameworks take a child away with removeChild (React, Vue) rather than remove() (Svelte, the view controller's own
   * override): the top one slides out first here too. A child the stack has already taken off itself (a back tap or
   * an edge swipe, which the app then mirrors in its state) is no longer here: the framework's removal is then a no-op,
   * where the DOM would throw.
   */
  override removeChild<T extends Node>(child: T): T {
    if (child.parentNode !== this) return child;
    if (child instanceof UIViewController && this.#popped.delete(child)) return super.removeChild(child);
    if (child instanceof UIViewController && this[deferRemoval](child)) return child;
    return super.removeChild(child);
  }
  /** As removeChild: a framework placing a screen before one the stack has taken off puts it at the end instead. */
  override insertBefore<T extends Node>(node: T, child: Node | null): T {
    return super.insertBefore(node, child && child.parentNode === this ? child : null);
  }

  /** The transitions' animations, held at their last frame until the stack has updated (#release). */
  #held: Animation[] = [];

  private animateTransition(el: HTMLElement, from: string, to: string, opts: { content?: boolean; dim?: [number, number]; upper?: boolean } = {}) {
    const { easing, duration } = springEasing(systemTransitions.navigationPush);
    const target = (opts.content ? el.shadowRoot?.querySelector('.scroller') : el) as HTMLElement | null;
    if (!target) return Promise.resolve();
    // 'forwards': a finished slide stays where it ended until #release, after the controller has been hidden or
    // removed, so it never shows back in place for a frame.
    const a = target.animate([{ transform: from }, { transform: to }], { duration, easing, fill: 'forwards' });
    this.#held.push(a);
    if (opts.content) { el.toggleAttribute('data-sliding', true); this.#sliding.add(el); }
    if (opts.dim) this.#fadeBars(el, opts.dim, !!opts.upper, { duration: duration * 0.6, easing: 'ease-out', fill: 'forwards' });
    return a.finished.catch(() => undefined);
  }

  /**
   * Fades a controller's bars from opacity `a` to `b` (held until #release). The bars cross-fade their items (titles,
   * buttons, search), never a whole layer: a layer below full opacity is a backdrop root, so the material inside it
   * would stop blurring the page and show it plain for the whole slide. Of the backgrounds only the upper screen's
   * fades, over the lower one's, which stays: two matching bars stay one colour throughout, where two half-faded ones
   * would let the page show through.
   */
  #fadeBars(el: HTMLElement, [a, b]: [number, number], upper: boolean, timing: KeyframeAnimationOptions) {
    el.shadowRoot?.querySelectorAll('.bar-layer').forEach((layer) => {
      for (const part of layer.shadowRoot?.children ?? []) {
        if (!(part instanceof HTMLElement)) continue;
        if (!upper && (part.classList.contains('bg') || part.classList.contains('shadow'))) continue;
        // Scaled by the part's own opacity: the hairline is at 0 at the scroll edge, a collapsing large title part way.
        const own = Number(getComputedStyle(part).opacity);
        if (own === 0) continue;
        this.#held.push(part.animate([{ opacity: a * own }, { opacity: b * own }], timing));
      }
    });
  }

  /** Lets go of the held animations: called in the same task as the change that hides what they moved. */
  #release() {
    this.#held.splice(0).forEach((a) => a.cancel());
    this.#sliding.forEach((el) => el.removeAttribute('data-sliding'));
    this.#sliding.clear();
  }
  /** The controllers whose content is moving, and with it their background. */
  #sliding = new Set<HTMLElement>();

  /** -[UINavigationController pushViewController:animated:] */
  async pushViewController(vc: UIViewController, animated = true) {
    const from = this.topViewController;
    this.transitioning = true;
    this.appendChild(vc);
    this.transitioning = false;
    await this.#push(from, vc, animated && !!from && this.#canAnimate());
  }

  /** Shows `vc`, appended on top of `from`: it slides in from the trailing edge while `from` moves 30% and dims. */
  async #push(from: UIViewController | null | undefined, vc: UIViewController, animated: boolean) {
    this.transitioning = true;
    this.configureChildren();
    // The new controller draws its bar (back title, large title) before it moves.
    await vc.updateComplete;
    from?.viewWillDisappear(animated);
    vc.viewWillAppear(animated);
    vc.toggleAttribute('data-visible', true);
    if (animated && from) {
      from.toggleAttribute('data-visible', true);
      vc.style.zIndex = '2';
      const rtl = this.traitCollection.isRTL ? -1 : 1;
      await Promise.all([
        this.animateTransition(vc, `translateX(${100 * rtl}%)`, 'translateX(0)', { content: true, dim: [0, 1], upper: true }),
        this.animateTransition(from, 'translateX(0)', `translateX(${-30 * rtl}%)`, { content: true, dim: [1, 0] }),
      ]);
    }
    this.transitioning = false;
    this.configureChildren();
    vc.style.zIndex = '';
    this.#release();
    from?.viewDidDisappear(animated);
    vc.viewDidAppear(animated);
    this.appeared = vc;
    this.#reconcile();
  }

  /** -[UINavigationController popViewControllerAnimated:] */
  async popViewController(animated = true): Promise<UIViewController | null> {
    const vcs = this.viewControllers;
    if (vcs.length < 2 || this.transitioning) return null;
    const top = vcs[vcs.length - 1];
    const below = vcs[vcs.length - 2];
    await this.#pop(top, below, animated && this.#canAnimate());
    this.dispatchEvent(new CustomEvent('didShow', { bubbles: true, composed: true, detail: { viewController: below } }));
    this.#reconcile();
    return top;
  }

  /** Takes `top` off the stack: it slides to the trailing edge, uncovering `below`, then leaves the DOM. */
  async #pop(top: UIViewController, below: UIViewController, animated: boolean) {
    this.transitioning = true;
    below.toggleAttribute('data-visible', true);
    top.viewWillDisappear(animated);
    below.viewWillAppear(animated);
    if (animated) {
      top.style.zIndex = '2';
      const rtl = this.traitCollection.isRTL ? -1 : 1;
      await Promise.all([
        this.animateTransition(top, 'translateX(0)', `translateX(${100 * rtl}%)`, { content: true, dim: [1, 0], upper: true }),
        this.animateTransition(below, `translateX(${-30 * rtl}%)`, 'translateX(0)', { content: true, dim: [0, 1] }),
      ]);
    }
    if (this.keepsPopped && !this.#leaving.has(top)) { this.#popped.add(top); top.toggleAttribute('data-visible', false); }
    else top.remove();
    top.style.zIndex = '';
    this.#leaving.delete(top);
    this.transitioning = false;
    this.configureChildren();
    this.#release();
    top.viewDidDisappear(animated);
    below.viewDidAppear(animated);
    this.appeared = below;
  }

  /**
   * popToViewController(_:animated:) — pops the controllers above `viewController` (the top one animates out) and
   * returns them, or null when it isn't in the stack.
   */
  async popToViewController(viewController: UIViewController, animated = true): Promise<UIViewController[] | null> {
    const vcs = this.viewControllers;
    const index = vcs.indexOf(viewController);
    if (index < 0) return null;
    const popped = vcs.slice(index + 1);
    for (const vc of popped.slice(0, -1)) vc.remove();
    if (popped.length) await this.popViewController(animated);
    return popped;
  }

  /** -[UINavigationController popToRootViewControllerAnimated:] */
  async popToRootViewController(animated = true) {
    const vcs = this.viewControllers;
    for (const vc of vcs.slice(1, -1)) vc.remove();
    if (this.viewControllers.length > 1) await this.popViewController(animated);
  }

  /** setToolbarHidden(_:animated:) */
  setToolbarHidden(hidden: boolean, _animated = true) { this.isToolbarHidden = hidden; this.configureChildren(); }
  /** setNavigationBarHidden(_:animated:) */
  setNavigationBarHidden(hidden: boolean, _animated = true) { this.isNavigationBarHidden = hidden; this.configureChildren(); }

  /** -[UINavigationController setViewControllers:animated:] */
  setViewControllers(vcs: UIViewController[], _animated = false) {
    const old = this.topViewController;
    const next = vcs.at(-1) ?? null;
    if (old && old !== next) old.viewWillDisappear(false);
    this.transitioning = true;
    this.viewControllers.forEach((v) => v.remove());
    vcs.forEach((v) => this.appendChild(v));
    this.transitioning = false;
    this.configureChildren();
    if (old && old !== next) old.viewDidDisappear(false);
    if (next && next !== old) { next.viewWillAppear(false); next.viewDidAppear(false); }
    this.appeared = next;
  }

  /** UINavigationController.interactivePopGestureRecognizer: the left-edge swipe that pops (disable it while editing). */
  readonly interactivePopGestureRecognizer = { isEnabled: true };

  private onEdgeSwipe = (e: PointerEvent) => {
    if (!this.interactivePopGestureRecognizer.isEnabled) return;
    const r = this.getBoundingClientRect();
    const rtl = this.traitCollection.isRTL;
    const edge = rtl ? r.right - e.clientX : e.clientX - r.left;
    if (edge > 20 || this.viewControllers.length < 2 || this.transitioning) return;
    const top = this.viewControllers.at(-1)!;
    const below = this.viewControllers.at(-2)!;
    const topContent = top.shadowRoot?.querySelector('.scroller') as HTMLElement | null;
    const belowContent = below.shadowRoot?.querySelector('.scroller') as HTMLElement | null;
    if (!topContent || !belowContent) return;
    const sign = rtl ? -1 : 1;
    let p = 0;
    let dragging = false;
    const move = (ev: PointerEvent) => {
      const dx = Math.max(0, (ev.clientX - e.clientX) * sign);
      if (!dragging) {
        if (dx < 4) return;
        // Only a drag starts the gesture, so a tap at the edge (the back button) still reaches its target.
        dragging = true;
        this.transitioning = true;
        below.toggleAttribute('data-visible', true);
        top.style.zIndex = '2';
        for (const vc of [top, below]) { vc.toggleAttribute('data-sliding', true); this.#sliding.add(vc); }
      }
      p = Math.min(1, dx / r.width);
      topContent.style.transform = `translateX(${p * 100 * sign}%)`;
      belowContent.style.transform = `translateX(${(-30 + 30 * p) * sign}%)`;
    };
    const up = async () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!dragging) return;
      // The slide finishes from where the finger left it: on to the pop past half way, back again before it.
      const done = p > 0.5;
      const { duration } = springEasing(systemTransitions.navigationPush);
      const timing = { duration: Math.max(150, duration * (done ? 1 - p : p)), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
      const held = { ...timing, fill: 'forwards' as const };
      const settle = (el: HTMLElement, to: string) => { const a = el.animate([{ transform: el.style.transform }, { transform: to }], held); this.#held.push(a); return a.finished.catch(() => undefined); };
      if (done) this.#fadeBars(top, [1, 0], true, held);
      await Promise.all([
        settle(topContent, `translateX(${done ? 100 * sign : 0}%)`),
        settle(belowContent, `translateX(${done ? 0 : -30 * sign}%)`),
      ]);
      // In the same frame: the top leaves before its content returns to its place.
      topContent.style.transform = ''; belowContent.style.transform = '';
      top.style.zIndex = '';
      this.transitioning = false;
      if (done) await this.popViewController(false);
      else { below.toggleAttribute('data-visible', false); this.#release(); this.#reconcile(); }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  protected override render() { return html`<slot></slot>`; }
}
define('ui-navigation-controller', UINavigationController);
declare global { interface HTMLElementTagNameMap { 'ui-navigation-controller': UINavigationController } }
