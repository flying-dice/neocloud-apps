/**
 * <nc-window> — NCWindow + NCWindowScene + NCDeviceScreen.
 *
 * The root of a trait hierarchy. Derives traits the way UIKit does for the device:
 *   device="iPad Pro 13-inch (M4)" | "iPhone 16 Pro" | … (see tokens/metrics.ts `devices`)
 *   orientation="portrait|landscape"
 *   user-interface-style and layout-direction override the system values.
 * Without `device` it fills its container and uses user-interface-idiom + its own size. A window without `device` that is
 * a child of <body> is the page's own window, as an app's NCWindow fills its screen: it takes the whole viewport, its
 * safe areas are the page's (`env(safe-area-inset-*)`), and the system draws the status bar, home indicator and keyboard,
 * not the kit (no keyboard height is reserved). That is how an app that is a web page (not a device frame in the simulator) shows its root view controller.
 *
 * Exposes safe-area insets as --nc-safe-area-{top,bottom,left,right}, renders the status
 * bar and home indicator, and is the containing block for presentations.
 */
import { html, css, nothing, type PropertyValues } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import type { NCTraitValues, NCUserInterfaceIdiom, NCUserInterfaceSizeClass } from '../../foundation/trait-collection.js';
import { devices, type DeviceName } from '../../tokens/metrics.js';
import { sysFont } from '../shared.js';
import '../atoms/image-view.js';
import { UndoManager } from '../../foundation/undo-manager.js';
import { NCKeyCommand } from '../../foundation/key-command.js';
import { registerFirstResponderLookup } from '../../foundation/application.js';
import { materialCSS } from '../../tokens/materials.js';
import { NotificationCenter, NCResponder } from '../../foundation/notification-center.js';
import { invalidateKeyboardGuides } from '../../foundation/auto-layout.js';
import type { CGRect } from '../../foundation/geometry.js';

/** A text system shortcut: ⌘Z, ⇧⌘Z, ⌘X, ⌘C, ⌘V or ⌘A with no other modifiers. */
function isTextEditingShortcut(cmd: NCKeyCommand): boolean {
  const flags = cmd.modifierFlags.filter((f) => f !== 'command');
  const key = cmd.input.toLowerCase();
  if (flags.length === 0) return ['z', 'x', 'c', 'v', 'a'].includes(key);
  return key === 'z' && flags.length === 1 && flags[0] === 'shift';
}

/**
 * The height the window reserves for the software keyboard (the keyboardLayoutGuide's frame while a text input is first
 * responder). 336 pt on iPhone 16 Pro portrait and 405.5 pt on iPad Pro 13" portrait are measured on UIKit (card 119: the keyboard's
 * top edge in the UIKit parity shots, harness/behaviour-keyboard.json); landscape reserves nothing here (estimate: not measured).
 */
export const keyboardHeights = { phone: 336, pad: 405.5 } as const;
export function keyboardReservedHeight(typing: boolean, orientation: 'portrait' | 'landscape' | string, idiom: string): number {
  if (!typing || orientation !== 'portrait') return 0;
  return idiom === 'phone' ? keyboardHeights.phone : idiom === 'pad' ? keyboardHeights.pad : 0;
}
/** NCResponder.keyboardFrameEndUserInfoKey: the keyboard docked to the screen's bottom edge. */
export function keyboardFrame(screen: { width: number; height: number }, height: number) {
  return { x: 0, y: screen.height - height, width: screen.width, height };
}

export class NCWindow extends NCView {
  static override properties = {
    ...NCView.properties,
    device: {},
    orientation: {},
    userInterfaceIdiom: { attribute: 'user-interface-idiom' },
    userInterfaceStyle: { attribute: 'user-interface-style' },
    layoutDirection: { attribute: 'layout-direction' },
    showsStatusBar: { type: Boolean, attribute: 'shows-status-bar', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    showsHomeIndicator: { type: Boolean, attribute: 'shows-home-indicator', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    bezel: { type: Boolean },
    statusBarStyle: { attribute: 'status-bar-style' },
    drawsSystemChrome: { type: Boolean, attribute: 'draws-system-chrome', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    recededByPresentation: { state: true },
    measured: { state: true },
    hudCommands: { state: true },
  };
  device: DeviceName | null = null;
  orientation: 'portrait' | 'landscape' = 'portrait';
  userInterfaceIdiom: NCUserInterfaceIdiom = 'pad';
  userInterfaceStyle: 'light' | 'dark' | 'unspecified' = 'unspecified';
  layoutDirection: 'leftToRight' | 'rightToLeft' = 'leftToRight';
  showsStatusBar = true;
  showsHomeIndicator = true;
  /** Draw a device bezel around the screen. */
  bezel = false;
  /** UIStatusBarStyle */
  statusBarStyle: 'default' | 'lightContent' | 'darkContent' = 'default';
  /** Draw the status bar and home indicator (system UI outside the app's window in UIKit). Safe areas apply either way. */
  drawsSystemChrome = true;
  /** @internal A large sheet on a phone has scaled the content back over the bare window: the status bar is light. */
  recededByPresentation = false;
  measured = { width: 0, height: 0 };
  private ro?: ResizeObserver;

  /** The window's undo manager (NCResponder.undoManager resolves to it). */
  readonly windowUndoManager = new UndoManager();
  /** NCApplication's key window: the window that last took a pointer or focus event receives key commands. */
  static keyWindow: NCWindow | null = null;
  /** Commands listed in the shortcuts HUD while ⌘ is held. */
  hudCommands: NCKeyCommand[] | null = null;
  private hudTimer = 0;

  private makeKey = () => { NCWindow.keyWindow = this; };

  /** The deepest focused element inside this window, following shadow roots. */
  private focusedElement(): Element | null {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el && this.contains(el.getRootNode() instanceof ShadowRoot ? this.composedHost(el) : el) ? el : null;
  }
  private composedHost(el: Element): Element {
    let n: Node = el;
    while (n.getRootNode() instanceof ShadowRoot && !this.contains(n)) n = (n.getRootNode() as ShadowRoot).host;
    return n as Element;
  }

  /** Key commands of the responder chain: from the focused element outward, else the visible view controllers. */
  private responderChainCommands(): NCKeyCommand[] {
    const out: NCKeyCommand[] = [];
    const seen = new Set<Element>();
    const collect = (el: Element | null) => {
      for (let n: Node | null = el; n && n !== this; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
        if (n instanceof Element && !seen.has(n) && 'keyCommands' in n) {
          seen.add(n);
          out.push(...((n as unknown as { keyCommands: NCKeyCommand[] }).keyCommands ?? []));
        }
      }
    };
    const focused = this.focusedElement();
    if (focused) collect(focused);
    // Visible view controllers, innermost first (the content the user is looking at).
    const vcs = [...this.querySelectorAll<HTMLElement>('*')].filter((e) => 'viewDidLoad' in e && e.checkVisibility?.() !== false).reverse();
    for (const vc of vcs) collect(vc);
    return out.filter((c) => c.isEnabled);
  }

  /** The first responder, from the focused element outward (else the visible view controllers), that can perform an action. */
  responderFor(action: string): Element | null {
    const can = (n: Element) => typeof (n as unknown as { canPerformAction?: (a: string, s: unknown) => boolean }).canPerformAction === 'function'
      && (n as unknown as { canPerformAction: (a: string, s: unknown) => boolean }).canPerformAction(action, this)
      && typeof (n as unknown as Record<string, unknown>)[action] === 'function';
    const walk = (el: Element | null): Element | null => {
      for (let n: Node | null = el; n && n !== this; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
        if (n instanceof Element && can(n)) return n;
      }
      return null;
    };
    const focused = this.focusedElement();
    if (focused) { const r = walk(focused); if (r) return r; }
    const vcs = [...this.querySelectorAll<HTMLElement>('*')].filter((e) => 'viewDidLoad' in e && e.checkVisibility?.() !== false).reverse();
    for (const vc of vcs) { const r = walk(vc); if (r) return r; }
    return null;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (NCWindow.keyWindow !== this || e.defaultPrevented) return;
    if (e.key === 'Meta') {
      clearTimeout(this.hudTimer);
      this.hudTimer = window.setTimeout(() => {
        const cmds = this.responderChainCommands().filter((c) => c.discoverabilityTitle && c.modifierFlags.includes('command'));
        if (cmds.length) this.hudCommands = cmds;
      }, 700);
      return;
    }
    clearTimeout(this.hudTimer);
    this.hudCommands = null;
    const focused = this.focusedElement();
    const typing = !!focused && (focused.tagName === 'INPUT' || focused.tagName === 'TEXTAREA' || (focused as HTMLElement).isContentEditable);
    for (const cmd of this.responderChainCommands()) {
      if (!cmd.matches(e)) continue;
      // While typing, the text input keeps plain keys and the standard editing shortcuts (⌘Z ⇧⌘Z ⌘X ⌘C ⌘V ⌘A): the
      // system's text behaviour comes first unless a command wants priority over it, as in UIKit.
      if (typing && !cmd.wantsPriorityOverSystemBehavior && (!cmd.modifierFlags.includes('command') || isTextEditingShortcut(cmd))) continue;
      e.preventDefault();
      cmd.action(cmd);
      return;
    }
    // Standard Undo / Redo (text inputs keep their own undo): the first responder in the chain that can perform
    // undo: / redo: (NCResponder actions), else the window's undo manager.
    if (!typing && e.metaKey && !e.altKey && !e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      const action = e.shiftKey ? 'redo' : 'undo';
      const responder = this.responderFor(action);
      if (responder) (responder as unknown as Record<string, (sender: unknown) => void>)[action](this);
      else if (e.shiftKey) this.windowUndoManager.redo(); else this.windowUndoManager.undo();
    }
  };
  private onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Meta') { clearTimeout(this.hudTimer); this.hudCommands = null; }
  };

  constructor() { super(); this.isTraitRoot = true; }

  get screenSize(): { width: number; height: number } {
    if (this.device) {
      const d = devices[this.device];
      return this.orientation === 'landscape' ? { width: d.height, height: d.width } : { width: d.width, height: d.height };
    }
    return this.measured;
  }

  get idiom(): NCUserInterfaceIdiom { return this.device ? devices[this.device].idiom : this.userInterfaceIdiom; }

  /** Size classes per UIKit's rules for full-screen windows. */
  get sizeClasses(): { h: NCUserInterfaceSizeClass; v: NCUserInterfaceSizeClass } {
    const { width, height } = this.screenSize;
    if (this.idiom === 'pad') return { h: width >= 678 ? 'regular' : 'compact', v: height >= 500 ? 'regular' : 'compact' };
    const landscape = width > height;
    return { h: landscape && width >= 896 ? 'regular' : 'compact', v: landscape ? 'compact' : 'regular' };
  }

  /** The page's own window: no device, a child of <body> (see the header). */
  /**
   * Whether this is the page's own window (an app's screen) rather than a device frame or a window in a document: no
   * `device`, and either directly in <body> or marked `page`, as an app built with a framework that mounts into a
   * container (React's root, Vue's #app) marks it. The page's window is fixed to the viewport either way.
   */
  get isScreenWindow(): boolean {
    return !this.device && typeof document !== 'undefined' && (this.parentElement === document.body || this.hasAttribute('page'));
  }

  get safeAreaInsets(): { top: number; bottom: number; left: number; right: number } {
    // The page's own window: the browser's safe areas apply through env() in CSS, and there are none to lay out here.
    if (this.isScreenWindow) return { top: 0, bottom: 0, left: 0, right: 0 };
    const { width, height } = this.screenSize;
    const landscape = width > height;
    if (this.device) {
      const d = devices[this.device];
      if (d.idiom === 'phone' && landscape) return { top: 0, bottom: d.safeBottom ? 21 : 0, left: d.safeBottom ? 62 : 0, right: d.safeBottom ? 62 : 0 };
      return { top: this.showsStatusBar ? d.safeTop : 0, bottom: d.safeBottom, left: 0, right: 0 };
    }
    return { top: this.showsStatusBar ? (this.idiom === 'phone' ? 54 : 24) : 0, bottom: this.idiom === 'phone' ? 34 : 20, left: 0, right: 0 };
  }

  protected override ownTraitOverrides(): Partial<NCTraitValues> {
    const { h, v } = this.sizeClasses;
    const scale = this.device ? devices[this.device].scale : (typeof devicePixelRatio !== 'undefined' ? Math.max(1, Math.round(devicePixelRatio)) : 2);
    const prefersDark = typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
    return {
      ...super.ownTraitOverrides(),
      userInterfaceIdiom: this.idiom,
      userInterfaceStyle: this.userInterfaceStyle === 'unspecified' ? (this.overrideUserInterfaceStyle !== 'unspecified' ? this.overrideUserInterfaceStyle : prefersDark ? 'dark' : 'light') : this.userInterfaceStyle,
      horizontalSizeClass: h,
      verticalSizeClass: v,
      layoutDirection: this.layoutDirection,
      displayScale: scale,
      userInterfaceLevel: 'base',
    };
  }

  override connectedCallback() {
    super.connectedCallback();
    this.ro = new ResizeObserver((e) => {
      const b = e[0].contentRect;
      if (!this.device && (Math.abs(b.width - this.measured.width) > 0.5 || Math.abs(b.height - this.measured.height) > 0.5)) this.measured = { width: b.width, height: b.height };
    });
    this.ro.observe(this);
    this.addEventListener('pointerdown', this.makeKey, true);
    this.addEventListener('focusin', this.makeKey);
    this.addEventListener('mousedown', this.keepFirstResponder);
    this.addEventListener('focusin', this.syncKeyboard);
    this.addEventListener('focusout', this.syncKeyboard);
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    NCWindow.keyWindow ??= this;
    // Marks the element as a window whatever its tag (nc-app is one), so the kit's lookups of "the window" find it.
    this.toggleAttribute('nc-window', true);
    this.toggleAttribute('screen', this.isScreenWindow);
    // The page's own window is an app's screen, not a document: iOS must not inflate its text ("text autosizing", which
    // Safari applies inside an iframe and on rotation). UIKit text is the size its font says; Dynamic Type is not this.
    if (this.isScreenWindow) {
      document.documentElement.style.setProperty('-webkit-text-size-adjust', '100%');
      document.documentElement.style.setProperty('text-size-adjust', '100%');
      // An app's screen doesn't zoom: no pinch or double-tap zoom (touch-action), and Safari's pinch gestures, which a
      // browser tab can still start despite the viewport's user-scalable=no, are cancelled.
      document.documentElement.style.setProperty('touch-action', 'pan-x pan-y');
      // Nor does it overscroll: a pull past the end of a screen's content would chain up and bounce the whole page,
      // showing what is behind the window (black) between the bar and the content.
      document.documentElement.style.setProperty('overscroll-behavior', 'none');
      document.body.style.setProperty('overscroll-behavior', 'none');
      document.addEventListener('gesturestart', NCWindow.#noZoom, { passive: false });
      document.addEventListener('gesturechange', NCWindow.#noZoom, { passive: false });
    }
    // The system's light or dark, followed as it changes (Settings, Control Center, sunset), not only at load: the
    // window resolves its appearance from it unless one is set.
    this.#scheme = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null;
    this.#scheme?.addEventListener?.('change', this.#schemeChanged);
    // The status bar clock follows the device time.
    this.#clockTimer = setInterval(() => this.requestUpdate(), 15_000);
    if (this.isScreenWindow) { this.#followVisualViewport(); this.#followStatusBar(); }
  }

  /**
   * The colours iOS paints around the page: behind the status bar, and in Safari behind its floating tab bar. UIKit draws
   * the screen's own background (or its navigation bar's) up behind the status bar, so these follow the screen on top:
   * the colour drawn at the window's top edge (and, for Safari's bottom bar, its bottom edge), from the backgrounds
   * stacked there, mixed down to an opaque colour. They look again when the top screen changes, when its content reaches
   * or leaves the top, when the window resizes and when the appearance changes. iOS reads them from different places:
   *
   * - An installed web app on iOS 18 paints the strip in the page's theme-color, live as it changes (and picks dark or
   *   light status bar text to suit). The window keeps a theme-color of its own, ahead of the page's two (which colour
   *   the strip until the app has loaded).
   * - Safari 26 on iPhone ignores theme-color. It takes the background of a fixed element covering the middle of each
   *   edge (4 px in), else the body's, else the page's (WebKit's fixed container edges), and reads a fixed element again
   *   only when one is added or removed, not when its colour changes. The window is such an element and would freeze the
   *   bars in its own colour from load, so a thin strip lies over each edge, under Safari's bars, in the edge's colour,
   *   and is replaced by a new one when the colour changes. Only in a Safari tab on a touch screen, not in an installed
   *   app (which starts below the status bar), a desktop browser or the launcher's windows, where they would show.
   * - The page's own background is set to the top colour too: it is what Safari falls back to, and what shows below a
   *   window that iOS left short.
   *
   * `system-bars="manual"` hands all of this over (apps/pwadebug's edge colour tool): the window removes its strips and
   * leaves theme-color and the page background as they are until the attribute goes.
   */
  #statusBarCleanup: (() => void) | undefined;
  #followStatusBar() {
    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-nc-window]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.setAttribute('data-nc-window', '');
      document.head.prepend(meta);
    }
    const owned = meta;
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // Only Safari on a phone or tablet puts its bars over the edges, and so over the strips; a desktop browser or an app
    // embedded in the launcher's window would show them.
    const coarse = !!window.matchMedia?.('(pointer: coarse)').matches;
    const tintsBars = !standalone && window.top === window && coarse;
    // An installed app on a phone or tablet (not inside the launcher's window): iOS paints the strip above the page from
    // the fixed element covering the top edge, which is this window, so the strip would take the window's background,
    // not the bar's (apps/pwadebug's README). A strip in the bar's colour over the edge gives iOS the bar's colour. iOS
    // 27.2 ignores one with a single point on screen, so 10 of it are on screen, over the bar's top; its colour is
    // unpainted there (clipped to an empty box), so it never covers the bar.
    const tintsStatusBar = standalone && window.top === window && coarse;
    const strips: Record<'top' | 'bottom', HTMLElement | null> = { top: null, bottom: null };
    const paintStrip = (edge: 'top' | 'bottom', colour: string, onScreen = edge === 'top' ? 5 : 4, unpainted = false) => {
      const old = strips[edge];
      if (old?.isConnected && old.dataset.colour === colour) return;
      // A new element, not a new colour on the old one: Safari reads the edges again only when a fixed element comes
      // or goes. 12 px tall (Safari pixel-samples anything under 10 px), all but 4-5 px of it off screen, under its bars
      // (an installed app's: 10 on screen, over the top of the bar, unpainted).
      const strip = document.createElement('div');
      strip.setAttribute('aria-hidden', 'true');
      strip.setAttribute('data-nc-window-edge', edge);
      strip.dataset.colour = colour;
      // Unpainted: the colour is the element's (what iOS reads), but clipped to an empty content box, so nothing of it
      // covers the bar it sits over.
      const paint = unpainted ? `background-color: ${colour}; background-clip: content-box; padding-top: 12px; box-sizing: border-box;` : `background: ${colour};`;
      strip.style.cssText = `position: fixed; left: 0; width: 100%; height: 12px; ${edge}: ${onScreen - 12}px; ${paint} pointer-events: none; z-index: 2147483647;`;
      if (old?.isConnected) old.replaceWith(strip); else document.body.append(strip);
      strips[edge] = strip;
    };
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      // Two frames: the change (a bar turning transparent, a pushed screen showing) has been drawn.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
        if (this.getAttribute('system-bars') === 'manual') {
          strips.top?.remove(); strips.bottom?.remove();
          strips.top = strips.bottom = null;
          return;
        }
        const top = this.#colourAt('top');
        if (!top) return;
        if (owned.content !== top) owned.content = top;
        document.documentElement.style.backgroundColor = top;
        if (tintsBars) {
          paintStrip('top', top);
          paintStrip('bottom', this.#colourAt('bottom') ?? top);
        } else if (tintsStatusBar) {
          paintStrip('top', top, 10, true);
        }
      }); });
    };
    const scheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    // The kit restyles for the new appearance over the next frames: look once more when it has.
    let later: ReturnType<typeof setTimeout> | undefined;
    const schemeChanged = () => { sync(); clearTimeout(later); later = setTimeout(sync, 300); };
    const events = ['navigationDidChange', 'topEdgeChange', 'didShow'];
    events.forEach((e) => this.addEventListener(e, sync));
    window.addEventListener('resize', sync);
    scheme?.addEventListener?.('change', schemeChanged);
    const handover = new MutationObserver(sync);
    handover.observe(this, { attributes: true, attributeFilter: ['system-bars'] });
    sync();
    this.#statusBarCleanup = () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
      events.forEach((e) => this.removeEventListener(e, sync));
      window.removeEventListener('resize', sync);
      scheme?.removeEventListener?.('change', schemeChanged);
      handover.disconnect();
      owned.remove();
      strips.top?.remove(); strips.bottom?.remove();
      document.documentElement.style.removeProperty('background-color');
    };
  }

  /**
   * The opaque colour drawn at the middle of the window's top or bottom edge, from the backgrounds stacked there. The
   * edge strips take no pointer events, so hit testing passes through them.
   */
  #colourAt(edge: 'top' | 'bottom'): string | null {
    const r = this.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = edge === 'top' ? r.top + 1 : r.bottom - 1;
    // Every element painted at the point, topmost first, through the shadow roots that the kit's views draw in.
    const stack: Element[] = [];
    const seen = new Set<Element>();
    const collect = (root: Document | ShadowRoot) => {
      const host = root instanceof ShadowRoot ? root.host : null;
      for (const el of root.elementsFromPoint(x, y)) {
        if (seen.has(el)) continue;
        // A shadow root also lists what lies outside it (its host's ancestors): those come in at their own level.
        if (host && el.getRootNode() !== root && !host.contains(el)) continue;
        seen.add(el);
        if (el.shadowRoot) collect(el.shadowRoot);
        stack.push(el);
      }
    };
    collect(document);
    // Drawn as the browser draws it, from the bottom up: each element's backdrop filter acts on what is behind it (a
    // bar material is little more than one: in light, contrast, brightness and saturate turn what is under it near
    // white), then its background layers go over, its colour first and each gradient by its first colour (a material's
    // tint layers, a contact card's header).
    let colour: [number, number, number] = [1, 1, 1];
    for (const el of [...stack].reverse()) {
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.opacity === '0') continue;
      const backdrop = style.backdropFilter || (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter || '';
      if (backdrop && backdrop !== 'none') colour = applyFilters(colour, backdrop);
      const layers = [parseColour(style.backgroundColor),
        ...[...style.backgroundImage.matchAll(/gradient\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].map((m) => parseColour(m[1])).reverse()];
      for (const fill of layers) {
        if (!fill || fill[3] === 0) continue;
        const a = fill[3];
        colour = colour.map((v, i) => v * (1 - a) + (fill[i] / 255) * a) as [number, number, number];
      }
    }
    const channel = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
    return `#${channel(colour[0])}${channel(colour[1])}${channel(colour[2])}`;
  }

  /**
   * The page's own window stays on the part of the page the person can see. When the browser's keyboard opens, iOS
   * shrinks the visual viewport and scrolls the layout viewport under it, which would carry a fixed window (its bars and
   * a conversation's composer) off the screen. Like UIKit's keyboard layout guide, the window instead sits on the visible
   * area: its top and height follow visualViewport, --nc-window-height says how tall it is, and the bottom safe area is
   * dropped while the keyboard covers it.
   */
  static #noZoom = (event: Event) => event.preventDefault();
  #safeAreaProbe: HTMLElement | undefined;
  /**
   * How far the page's reported height falls short of the screen in an installed web app that draws under the status
   * bar. Newer iOS draws such an app from the top of the screen, under the status bar (safe-area-inset-top 62 pt on an
   * iPhone 16 or 17 Pro), yet still reports a page height that leaves the status bar out (812 of 874 pt), so a fixed
   * inset: 0 window stops that far above the bottom and the bare page shows below it. Only that exact shortfall counts:
   * Safari in a tab, iOS 18's installed apps (which start below the status bar) and iPad windows keep the page's height.
   */
  #statusBarShortfall(): number {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone || typeof screen === 'undefined') return 0;
    if (!this.#safeAreaProbe) {
      this.#safeAreaProbe = document.createElement('div');
      this.#safeAreaProbe.style.cssText = 'position: fixed; top: 0; left: 0; width: 0; height: env(safe-area-inset-top, 0px); visibility: hidden; pointer-events: none;';
      this.#safeAreaProbe.setAttribute('aria-hidden', 'true');
      document.body.append(this.#safeAreaProbe);
    }
    const top = this.#safeAreaProbe.getBoundingClientRect().height;
    const landscape = window.innerWidth > window.innerHeight;
    const screenHeight = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
    const short = screenHeight - window.innerHeight;
    return top > 0 && Math.abs(short - top) <= 1 ? short : 0;
  }
  #viewportCleanup: (() => void) | undefined;
  #followVisualViewport() {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () => {
      // Only a keyboard shortens the window (it takes far more than any bar the browser adds); otherwise the window is
      // the whole page, as its fixed inset: 0 draws it. Safari in a tab keeps innerHeight when the keyboard opens, but an
      // installed web app's innerHeight shrinks with the visual viewport (812 to 432 pt on iPhone 16 Pro) while the
      // document keeps its height, so the keyboard is measured against the taller of the two.
      const full = Math.max(window.innerHeight, document.documentElement.clientHeight);
      const keyboard = full - viewport.height > 150;
      if (keyboard) {
        this.style.top = `${viewport.offsetTop}px`;
        this.style.height = `${viewport.height}px`;
        this.style.bottom = 'auto';
        this.style.setProperty('--nc-window-height', `${viewport.height}px`);
      } else if (this.#statusBarShortfall()) {
        const height = window.innerHeight + this.#statusBarShortfall();
        this.style.removeProperty('top');
        this.style.height = `${height}px`;
        this.style.bottom = 'auto';
        this.style.setProperty('--nc-window-height', `${height}px`);
      } else {
        this.style.removeProperty('top');
        this.style.removeProperty('height');
        this.style.removeProperty('bottom');
        this.style.setProperty('--nc-window-height', '100dvh');
      }
      this.toggleAttribute('keyboard-visible', keyboard);
      this.style.setProperty('--nc-safe-area-bottom', keyboard ? '0px' : 'env(safe-area-inset-bottom, 0px)');
    };
    // The page itself never scrolls: only the window's own scroll views do.
    const pin = () => { if (window.scrollY || window.scrollX) window.scrollTo(0, 0); fit(); };
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    window.addEventListener('scroll', pin);
    fit();
    this.#viewportCleanup = () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      window.removeEventListener('scroll', pin);
      this.#safeAreaProbe?.remove(); this.#safeAreaProbe = undefined;
    };
  }
  /**
   * The on-screen keyboard's height while a text input is first responder. The space is reserved, never drawn: it drives
   * keyboardLayoutGuide (--nc-keyboard-height) and where alerts centre. iPhone 16 Pro portrait measures 336 pt (keys plus
   * the home indicator's safe area); iPad Pro 13" portrait 405.5 pt; landscape reserves nothing yet.
   */
  keyboardHeight = 0;
  /** A tap on a button or empty space never resigns UIKit's first responder; the browser would blur the field, so it is kept. */
  private keepFirstResponder = (e: MouseEvent) => {
    if (!this.keyboardHeight) return;
    const t = e.composedPath()[0];
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
    e.preventDefault();
  };
  private syncKeyboard = () => queueMicrotask(() => {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    // The field may sit in nested shadow roots (a search bar's text field): is it inside this window in the composed tree?
    let inside = false;
    // UIKit shows no keyboard for a field in an iPad popover (measured from the labels picker), so it reserves nothing.
    let inPopover = false;
    for (let n: Node | null = el; n && !inside; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) { inside = n === this; if ((n as Element).localName === 'nc-popover') inPopover = true; }
    const typing = !!el && inside && !inPopover
      && (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'range', 'color', 'file', 'submit'].includes(el.type)));
    // Tapping a button never resigns the first responder in UIKit: browser focus moving to a non-text control keeps the keyboard.
    if (!typing && inside && this.keyboardHeight && el instanceof HTMLElement && el.tagName !== 'BODY' && !(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) return;
    // The page's own window reserves nothing: the browser's keyboard (if any) resizes the page itself.
    const h = this.isScreenWindow ? 0 : keyboardReservedHeight(typing, this.orientation, this.idiom);
    if (h === this.keyboardHeight) return;
    const was = this.keyboardHeight;
    this.keyboardHeight = h;
    this.style.setProperty('--nc-keyboard-height', `${h}px`);
    invalidateKeyboardGuides();
    const frame = keyboardFrame(this.screenSize, h || was);
    const userInfo = { [NCResponder.keyboardFrameEndUserInfoKey]: frame };
    const center = NotificationCenter.default;
    const [will, did] = h ? [NCResponder.keyboardWillShowNotification, NCResponder.keyboardDidShowNotification] : [NCResponder.keyboardWillHideNotification, NCResponder.keyboardDidHideNotification];
    center.post({ name: will, object: null, userInfo });
    // Layout runs before the next frame; "did" follows it, as UIKit's does after the keyboard settles.
    requestAnimationFrame(() => requestAnimationFrame(() => center.post({ name: did, object: null, userInfo })));
  });
  #clockTimer: ReturnType<typeof setInterval> | undefined;
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#viewportCleanup?.();
    this.#statusBarCleanup?.();
    this.ro?.disconnect();
    this.removeEventListener('pointerdown', this.makeKey, true);
    this.removeEventListener('focusin', this.makeKey);
    this.removeEventListener('mousedown', this.keepFirstResponder);
    this.removeEventListener('focusin', this.syncKeyboard);
    this.removeEventListener('focusout', this.syncKeyboard);
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    if (NCWindow.keyWindow === this) NCWindow.keyWindow = null;
    clearInterval(this.#clockTimer);
    this.#scheme?.removeEventListener?.('change', this.#schemeChanged);
  }
  #scheme: MediaQueryList | null = null;
  #schemeChanged = () => this.recomputeTraits();

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    const keys = ['device', 'orientation', 'userInterfaceIdiom', 'userInterfaceStyle', 'layoutDirection', 'measured', 'showsStatusBar'];
    if (keys.some((k) => changed.has(k))) this.recomputeTraits();
  }

  static override styles = [NCView.baseStyles, css`
    :host { display: block; position: relative; overflow: hidden; contain: layout; background: var(--nc-color-system-background); }
    /* The page's own window fills the viewport, as a NCWindow fills its screen. */
    :host([screen]) { position: fixed; inset: 0; }
    :host([bezel]) { box-shadow: 0 0 0 10px #1a1a1c, 0 0 0 11px #3a3a3c, 0 20px 60px rgba(0,0,0,0.35); }
    .content { position: absolute; inset: 0; }
    /* System UI: the status bar and home indicator stay sharp above presentations, their dimming and context-menu blur. */
    .status { position: absolute; top: 0; left: 0; right: 0; z-index: 1060; display: flex; align-items: center; justify-content: space-between; pointer-events: none;
      padding: 0 var(--_sb-pad-r, var(--_sb-pad)) 0 var(--_sb-pad); ${sysFont(15, 'semibold')}; }
    :host([idiom=pad]) .status { ${sysFont(13, 'semibold')}; }
    /* iPhone 16 Pro status bar, measured on the UIKit shots (pt): clock glyphs x 52.3-94.7, y 26.3-38.7 (17 pt semibold), cellular 288-307, wifi 315-332, battery 339-366. */
    :host([idiom=phone]) .status { ${sysFont(17, 'semibold')}; padding-top: 11px; box-sizing: border-box; }
    /* iPhone indicator: x 387-818 px (144 pt) on the 3x UIKit shots; the probe's 134 pt is the iPad-style token. */
    :host([idiom=phone]) .home { width: 144px; }
    :host([idiom=phone]) .status .right { gap: 3.8px; }
    .status .right { display: flex; gap: 5px; align-items: center; }
    .island { position: absolute; left: 50%; top: 11px; transform: translateX(-50%); width: 126px; height: 37px; border-radius: 20px; background: #000; }
    .hud { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 1100; min-width: 320px; max-width: 80%; padding: 14px 18px;
      border-radius: 18px; box-shadow: 0 10px 40px rgba(0,0,0,0.25); display: grid; gap: 8px; ${sysFont(15)}; color: var(--nc-color-label); pointer-events: none; }
    .hud-row { display: flex; justify-content: space-between; gap: 32px; }
    .hud-key { color: var(--nc-color-secondary-label); font-variant-numeric: tabular-nums; }
    .home { position: absolute; bottom: var(--nc-m-home-indicator-bottom); left: 50%; transform: translateX(-50%); width: var(--nc-m-home-indicator-width);
      height: var(--nc-m-home-indicator-height); border-radius: 100px; z-index: 1060; pointer-events: none; }
  `];

  protected override render() {
    const { width, height } = this.screenSize;
    const s = this.safeAreaInsets;
    if (this.device) { this.style.width = `${width}px`; this.style.height = `${height}px`; }
    // The display's rounded corners belong to the device frame; a window drawn without system chrome (the harness, like
    // UIKit's drawHierarchy snapshots) is square.
    this.style.borderRadius = this.device && this.drawsSystemChrome ? `${devices[this.device].cornerRadius}px` : '';
    const screen = this.isScreenWindow;
    for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
      // The page's bottom inset is owned by #followVisualViewport (dropped while the keyboard covers it).
      if (screen && edge === 'bottom' && window.visualViewport) continue;
      this.style.setProperty(`--nc-safe-area-${edge}`, screen ? `env(safe-area-inset-${edge}, 0px)` : `${s[edge]}px`);
    }
    // The page's own window has a real status bar above it (an installed web app draws beneath it; a browser tab or a
    // frame starts below it), so its bars start at the real top inset, not the simulated device's navigationBarTop.
    // On a phone the bar starts 5.67 pt above the safe area (the status bar's foot: 56.33 on a 62 pt inset, measured on
    // iOS 18), so the title and content sit where UIKit puts them; in an installed web app, whose page starts at the
    // inset, the bar's top few points fall above the page, where it has nothing to draw.
    if (screen) this.style.setProperty('--nc-m-navigation-bar-top', this.idiom === 'phone' ? 'calc(env(safe-area-inset-top, 0px) - 5.67px)' : 'env(safe-area-inset-top, 0px)');
    else this.style.removeProperty('--nc-m-navigation-bar-top');
    this.setAttribute('idiom', this.idiom);
    const dark = this.traitCollection.isDark;
    const sbColor = this.statusBarStyle === 'lightContent' || this.recededByPresentation ? '#fff' : this.statusBarStyle === 'darkContent' ? '#000' : (dark ? '#fff' : '#000');
    const phone = this.idiom === 'phone';
    const hasIsland = phone && this.device && devices[this.device].safeTop >= 59 && this.orientation === 'portrait';
    const sbH = this.device ? devices[this.device].statusBar : s.top;
    const status = this.drawsSystemChrome && this.showsStatusBar && s.top > 0 ? html`<div class="status" part="status-bar" style="height:${sbH}px;color:${sbColor};--_sb-pad:${phone ? '51px' : '20px'};--_sb-pad-r:${phone ? '33px' : '20px'}">
        <span>${phone ? statusBarTime(new Date()) : html`${statusBarTime(new Date())}&nbsp;&nbsp;${statusBarDate(new Date())}`}</span>
        ${hasIsland ? html`<span class="island"></span>` : nothing}
        <span class="right">${phone ? html`<nc-image-view image="cellularbars" point-size="14.7" tint-color=${sbColor}></nc-image-view>` : nothing}
          <nc-image-view image="wifi" point-size="15" tint-color=${sbColor}></nc-image-view>
          ${phone ? nothing : html`<span>100%</span>`}
          <nc-image-view image="battery.100" point-size="${phone ? 19 : 17}" tint-color=${sbColor}></nc-image-view></span></div>` : nothing;
    const home = this.drawsSystemChrome && this.showsHomeIndicator && s.bottom > 0
      // UIKit's indicator is a translucent grey that darkens its backdrop: measured at the pill's centre on the full-screen shots, 99 on white and 94 on grouped (light), 47 on black (dark).
      ? html`<div class="home" part="home-indicator" style="-webkit-mask-image:linear-gradient(90deg,#000 88%,rgba(0,0,0,.4) 100%);mask-image:linear-gradient(90deg,#000 88%,rgba(0,0,0,.4) 100%);background:${dark ? 'linear-gradient(rgba(255,255,255,.13),rgba(255,255,255,.10))' : 'linear-gradient(rgba(0,0,0,.69),rgba(0,0,0,.52))'}"></div>` : nothing;
    const m = materialCSS('systemThickMaterial', dark);
    const hud = this.hudCommands ? html`<div class="hud" part="shortcuts-hud" role="dialog" aria-label="Keyboard Shortcuts"
        style="background:${m.background};-webkit-backdrop-filter:${m.backdrop};backdrop-filter:${m.backdrop}">
        ${this.hudCommands.map((c) => html`<div class="hud-row"><span>${c.discoverabilityTitle}</span><span class="hud-key">${c.shortcutDisplay}</span></div>`)}</div>` : nothing;
    return html`<div class="content" part="content"><slot></slot></div>${status}${home}${hud}`;
  }
}
/**
 * The status bar clock: the device time in the locale's hour cycle with no AM/PM ("09:41" in en-GB, "9:41" in en-US),
 * as iOS draws it.
 */
export function statusBarTime(date: Date, locale?: string): string {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  const twentyFour = cycle === 'h23' || cycle === 'h24';
  return new Intl.DateTimeFormat(locale, { hour: twentyFour ? '2-digit' : 'numeric', minute: '2-digit' })
    .formatToParts(date).filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim();
}
/** The iPad status bar date: short weekday, day and month in the locale's order ("Sun 29 Nov" in en-GB). */
export function statusBarDate(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(date).replace(/,/g, '');
}

define('nc-window', NCWindow);
// NCApplication.sendAction(_:to:from:for:) with no target goes up the key window's responder chain.
registerFirstResponderLookup((action) => {
  const win = NCWindow.keyWindow?.isConnected ? NCWindow.keyWindow : (typeof document !== 'undefined' ? document.querySelector<NCWindow>('nc-window, [nc-window]') : null);
  return win?.responderFor(action) ?? null;
});

/**
 * NCDevice (NCDevice.h): the device the app runs on. On the web that's the window's device: the key window's, else
 * the first <nc-window> in the page (the simulator's device frame).
 *
 *   const device = NCDevice.current.userInterfaceIdiom === 'pad' ? 'iPad' : 'iPhone';
 */
export class NCDevice {
  /** NCDevice.current */
  static readonly current = new NCDevice();
  private get window(): NCWindow | null {
    return NCWindow.keyWindow?.isConnected ? NCWindow.keyWindow : (typeof document !== 'undefined' && typeof document.querySelector === 'function' ? document.querySelector<NCWindow>('nc-window, [nc-window]') : null);
  }
  /** NCDevice.userInterfaceIdiom ('phone' when there is no window). */
  get userInterfaceIdiom(): NCUserInterfaceIdiom { return this.window?.idiom ?? 'phone'; }
  /** NCDevice.model: "iPhone" or "iPad". */
  get model(): string { return this.userInterfaceIdiom === 'pad' ? 'iPad' : 'iPhone'; }
  /** NCDevice.name: the device's name, e.g. "iPad Pro 13-inch (M4)". */
  get name(): string { return this.window?.device ?? this.model; }
  /** NCDevice.systemName */
  readonly systemName = 'iOS';
  /** NCDevice.systemVersion (the SDK the kit ports). */
  readonly systemVersion = '18.6';
}
/**
 * NCDeviceScreen (NCDeviceScreen.h): the device's screen. On the web that's the window's device screen: the key window's, else the
 * first <nc-window> in the page (the simulator's device frame).
 *
 *   const width = this.view.window?.bounds.size.width ?? NCDeviceScreen.main.bounds.size.width;
 */
export class NCDeviceScreen {
  /** NCDeviceScreen.main */
  static readonly main = new NCDeviceScreen();
  private get window(): NCWindow | null {
    return NCWindow.keyWindow?.isConnected ? NCWindow.keyWindow : (typeof document !== 'undefined' && typeof document.querySelector === 'function' ? document.querySelector<NCWindow>('nc-window, [nc-window]') : null);
  }
  /** NCDeviceScreen.bounds: the screen's size in points, in the current orientation (zero when there is no window). */
  get bounds(): CGRect {
    const size = this.window?.screenSize ?? { width: 0, height: 0 };
    return { origin: { x: 0, y: 0 }, size: { width: size.width, height: size.height } };
  }
  /** NCDeviceScreen.scale: points to pixels (the device's, else the display's). */
  get scale(): number {
    const device = this.window?.device;
    return device ? devices[device].scale : (typeof devicePixelRatio !== 'undefined' ? Math.max(1, Math.round(devicePixelRatio)) : 2);
  }
}
declare global { interface HTMLElementTagNameMap { 'nc-window': NCWindow } }

/** [r, g, b, a] from a computed rgb()/rgba() colour (or the first one in a list), else null. */
function parseColour(value: string): [number, number, number, number] | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/.exec(value);
  if (!m) return null;
  const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), a];
}

/**
 * A colour (channels 0 to 1) through a CSS filter list's colour functions: contrast, brightness and saturate, as a
 * backdrop filter applies them (blur leaves a flat colour as it is; others are left out).
 */
function applyFilters(colour: [number, number, number], filters: string): [number, number, number] {
  let [r, g, b] = colour;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (const [, name, raw] of filters.matchAll(/(contrast|brightness|saturate)\(([\d.]+%?)\)/g)) {
    const k = raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw);
    if (name === 'contrast') [r, g, b] = [r, g, b].map((v) => clamp((v - 0.5) * k + 0.5));
    else if (name === 'brightness') [r, g, b] = [r, g, b].map((v) => clamp(v * k));
    else {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      [r, g, b] = [r, g, b].map((v) => clamp(l + (v - l) * k));
    }
  }
  return [r, g, b];
}
