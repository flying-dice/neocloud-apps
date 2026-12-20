/**
 * <nc-context-menu> — the presentation NCContextMenuInteraction shows: a blurred, dimmed backdrop, the preview from
 * the configuration's previewProvider (or, without one, the source stays where it is, highlighted), and the
 * actionProvider's menu attached below the preview or source. Tapping the preview commits (onCommit, then the
 * animator's completions run after dismissal). Usually created by a collection view on long-press or right-click.
 */
import { html, css, nothing } from 'lit';
import { define, closestComposed, isKind } from '../../foundation/view.js';
import { presentMenu, NCContextMenuInteractionCommitAnimator, type NCContextMenuConfiguration, type NCMenu } from '../../foundation/menu.js';
import { NCPresentedView } from './presentation.js';

/** Whether a menu has a submenu row (looking through inline groups). */
const hasSubmenu = (m: NCMenu): boolean => m.children.some((c) => c.kind === 'menu' && (c.displaysInline ? hasSubmenu(c) : true));

const LIFT_SCALE = 1.069;
/** Vertical scale on compact width: a 46.33 pt row lifts to 49.67 pt (1.072) while its 346 pt width lifts to 370 (1.069). */
const LIFT_SCALE_Y = 1.072;
/** The lifted copy is drawn 0.17 pt (half a device pixel) below the row's centred scale: UIKit's card spans 21 to 170 px where the scaled row spans 20.5 to 169.5. */
const LIFT_DRAW_DY = 0.17;
/** Regular width (iPad Pro 13", projects-list-context-menu): the lifted row is 750 x 54 pt against its 720 x 52 pt row. */
const LIFT_SCALE_REGULAR = 1.042;
const LIFT_RADIUS = 13;
/**
 * Compact width: the lifted card keeps 16 pt from each side of the window. A row as wide as the screen (a plain list's)
 * shrinks to fit, the same both ways (prototype, iPhone 16 Pro: a 402 x 66.33 row lifts to a 370 x 61.33 card at 16 pt,
 * centred on the row); an inset-grouped row (346 pt) lifts to the same 370 pt.
 */
const LIFT_MARGIN = 16;
/** Compact width: a lifted row's menu ends at least 20 pt above the bottom safe area, as a preview's does; else it goes above the row. */
const MENU_FOOT_CLEARANCE = 20;
/** The screen behind the menu is blurred by this much (the backdrop's blur, or the receded content's own). */
const BACKDROP_BLUR = 12;
/** UIKit pushes the screen behind a context menu back to 0.967 of its size about the window's centre (probe: the blurred list icon sits 14 px right and 17 px below where the unscaled page puts it: 0.968 / 0.967 of its distance from the centre). */
const BACKDROP_SCALE = 0.967;

export class NCContextMenuView extends NCPresentedView {
  protected override get dismissesOnEscape() { return true; }
  static override properties = {
    ...NCPresentedView.properties,
    configuration: { attribute: false },
    source: { attribute: false },
    previewFrame: { state: true },
    sourceHole: { state: true },
  };
  configuration: NCContextMenuConfiguration | null = null;
  source: HTMLElement | null = null;
  /** Called when the preview is tapped (willPerformPreviewActionForMenuWith). */
  onCommit: ((animator: NCContextMenuInteractionCommitAnimator) => void) | null = null;
  previewFrame: { left: number; top: number; width: number; height: number } | null = null;
  /** Without a preview the source stays sharp: the backdrop leaves a hole over it (UIKit's targeted preview). */
  sourceHole: { x: number; y: number; w: number; h: number; W: number; H: number } | null = null;
  private preview: HTMLElement | null = null;
  /** Regular width: the preview's own size inside the previewFrame container. */
  private previewBox: { width: number; height: number } | null = null;
  private menuEl: HTMLElement | null = null;
  private committing: NCContextMenuInteractionCommitAnimator | null = null;

  static override styles = [NCPresentedView.baseStyles, NCPresentedView.presentationStyles, css`
    /* simulator shots: under the blur, light content dims to about 0.81 with a faint blue (242 → 195, 195, 203); dark
       content gains a faint violet (black → 5, 4, 9; 41 → 37). */
    .backdrop { position: absolute; inset: 0; background: rgba(0, 0, 16, 0.19); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      opacity: 0; transition: opacity 0.25s ease; }
    /* The receded screen is blurred itself (recedeBackground), so the backdrop only tints: a backdrop filter can leave
       content at the window's foot sharp (Chromium, the last row of a list running past the foot). */
    :host([receded]) .backdrop { -webkit-backdrop-filter: none; backdrop-filter: none; }
    :host([dark]) .backdrop { background: rgba(23, 18, 41, 0.22); }
    :host([phase=shown]) .backdrop { opacity: 1; }
    /* Regular width (iPad Pro 13 shots): the screen behind is only dimmed 20% (242 to 194, black stays black), neither blurred nor tinted. */
    :host([regular]) .backdrop, :host([regular][dark]) .backdrop { background: rgba(0, 0, 0, 0.2); -webkit-backdrop-filter: none; backdrop-filter: none; }
    .preview { position: absolute; border-radius: 13px; overflow: hidden; background: var(--nc-color-system-background);
      box-shadow: 0 10px 40px rgba(0,0,0,0.2); transform: scale(0.9); opacity: 0; transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s;
      --nc-safe-area-top: 0px; --nc-safe-area-bottom: 0px; --nc-m-navigation-bar-top: 0px; }
    :host([phase=shown]) .preview { transform: scale(1); opacity: 1; }
    .lift-shadow { position: absolute; border-radius: 13px; pointer-events: none; box-shadow: 0 2.5px 14px rgba(0,0,0,0.33); }
    :host([dark]) .lift-shadow { box-shadow: 0 7.3px 14px rgba(0,0,0,0.92); }
    .lift-card { position: absolute; border-radius: 13px; overflow: hidden; }
    .lift-inner { transform-origin: 0 0; }
    .anchor { position: absolute; pointer-events: none; visibility: hidden; }
  `];

  override present() {
    const cfg = this.configuration;
    const win = closestComposed(this, 'nc-window, [nc-window]') as HTMLElement | null;
    const winRect = win?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
    const src = this.source?.getBoundingClientRect();
    this.preview = cfg?.previewProvider?.() ?? null;
    if (this.preview && src) {
      // Preview at the source's position, as wide as fits, leaving room for the menu below.
      const frame = (width: number, height: number) => {
        // Regular width (iPad): the preview is centred on the source both ways, with no clamping to the window
        // (XCUITest, iPad Pro 13": a backlog row's preview top is -98.5, a board card's left is -130).
        if (this.regular) {
          const centred = src.top - winRect.top + src.height / 2 - height / 2;
          // The menu starts 150 pt below the container's top and stays 20 pt below the top safe area (XCUITest, iPad Pro 13":
          // search row menu at 44 = 24 + 20, the whole preview shifted down to keep it); inline links hang the menu off the bottom.
          const safeTop = parseFloat(getComputedStyle(this).getPropertyValue('--nc-safe-area-top')) || 0;
          const top = src.height < 44 ? centred : Math.max(centred, safeTop + 20 - 150);
          return { left: src.left - winRect.left + src.width / 2 - width / 2, top, width, height };
        }
        const left = (winRect.width - width) / 2;
        // Centred vertically on the source, whether a row, a card or an inline text link (XCUITest: search row 234.5 vs
        // preview centre 234.67; board card 203 vs 202.8; page link 355.3 vs 355.2); fitPreviewAndMenu lifts it
        // when the menu below doesn't fit above the bottom safe area.
        const top = Math.max(8, src.top - winRect.top + src.height / 2 - height / 2);
        return { left, top, width, height };
      };
      const defaultWidth = Math.min(winRect.width - 32, 400), defaultHeight = Math.min(winRect.height * 0.42, 440);
      // The preview controller loads in its container, presented and with a provisional frame that renders the slot,
      // so viewDidLoad can measure its content; then its preferredContentSize sizes the preview.
      this.previewFrame = frame(defaultWidth, defaultHeight);
      super.present();
      this.performUpdate();
      this.preview.slot = 'preview';
      this.append(this.preview);
      const preferred = (this.preview as HTMLElement & { preferredContentSize?: { width: number; height: number } }).preferredContentSize;
      if (this.regular && preferred?.width) {
        // Regular width (XCUITest, iPad Pro 13"): the preview is its preferredContentSize, unscaled, centred in a 640 pt
        // wide container that is 150 pt taller above and below it (the container is what the menu hangs off).
        this.previewBox = { width: preferred.width, height: preferred.height || defaultHeight };
        this.previewFrame = frame(Math.min(winRect.width - 16, 640), this.previewBox.height + 300);
      } else this.previewFrame = frame(this.regular ? Math.min(winRect.width - 16, 640) : Math.min(winRect.width - 16, preferred?.width || defaultWidth), Math.min(winRect.height - 120, preferred?.height || defaultHeight));
    } else if (src) {
      // probe (iPhone, projects-list-context-menu): UIKit lifts the pressed row to a tertiary-background card scaled 1.069 about its
      // centre (346 x 46.33 to 370 x 49.67) with continuous 13 pt corners; the backdrop's hole follows the lifted card.
      this.sourceRect = src;
      let sx = this.liftScale, sy = this.regular ? sx : LIFT_SCALE_Y;
      const room = winRect.width - 2 * LIFT_MARGIN;
      // A plain list's row (prototype, dark: #1C1C1E) lifts in its own background, elevated, not the tertiary one.
      if (!this.regular && src.width * sx > room) { sx = sy = room / src.width; this.liftBackground = 'systemBackground'; }
      this.liftScales = { x: sx, y: sy };
      const w = src.width * sx, h = src.height * sy;
      this.sourceHole = { x: src.left - winRect.left + (src.width - w) / 2, y: src.top - winRect.top + (src.height - h) / 2, w, h, W: winRect.width, H: winRect.height };
      this.liftSource();
    }
    if (!this.isPresented) super.present();
    requestAnimationFrame(() => requestAnimationFrame(() => this.showMenu()));
  }

  /** Regular width (iPad): rows, cards and inline links each have their own rule. */
  private get regular() { return this.traitCollection.horizontalSizeClass === 'regular'; }
  private get inlineLink() { return (this.source?.getBoundingClientRect().height ?? 99) < 44; }

  private showMenu() {
    const srcRectHeight = this.source?.getBoundingClientRect().height ?? 99;
    // A lifted row is drawn scaled in this presentation: measure from the lifted card, not the (unscaled) row.
    const srcHeight = this.sourceHole?.h ?? srcRectHeight;
    const inlineSource = srcHeight < 44;
    const menu = this.configuration?.actionProvider?.([]) ?? null;
    // The menu hangs off the preview's final frame (.anchor), not the preview itself while it scales in.
    const anchor = (this.preview || this.liftClone ? this.renderRoot.querySelector(this.preview ? '.anchor' : '.lift-anchor') : this.source) as HTMLElement | null;
    if (!menu || !anchor) { if (!this.preview) this.dismiss(); return; }
    // The preview (or the source, without one) stays opaque: only menu buttons dim their control.
    // simulator shots (iPhone): the menu sits 16 pt below the preview. Without one, UIKit lifts a row to the preview
    // scale (about 1.07: a 346 x 46.33 row lifts to 370 x 49.67) and the menu sits 16 pt below the lifted row. iPad Pro 13" (XCUITest):
    // the gap below a row is 20.97 under a 46.52 pt row and 22.95 under a 61.53 pt one, about 16 + 0.11 x height.
    const spacing = this.preview ? 16 : inlineSource ? 0.5 : this.regular ? 16 + srcHeight * (0.11 - (LIFT_SCALE_REGULAR - 1) / 2) : 16.17;
    const el = presentMenu(menu, anchor, { preferredEdge: 'bottom', dismissesOnOutsideTap: false, dimsSource: false, spacing,
      alignment: this.menuAlignment(), frame: this.preview && this.regular ? this.regularMenuFrame() : undefined });
    if (!el) return;
    this.menuEl = el;
    el.addEventListener('didDismiss', () => this.dismiss(), { once: true });
    if (this.liftClone && !this.regular) this.recedeBackground();
    // UIKit lifts the preview so the preview and the menu below it fit between the safe areas.
    requestAnimationFrame(() => { void this.fitPreviewAndMenu(el); this.fitLiftedMenu(el, spacing); });
  }

  /**
   * Compact width, a lifted row (no preview): the menu hangs below the row when it ends clear of the bottom safe area,
   * else above it (prototype, iPhone 16 Pro: a row near the foot has its menu above, 16 pt over the lifted card).
   */
  private fitLiftedMenu(menuEl: HTMLElement, spacing: number) {
    const h = this.sourceHole;
    const panel = menuEl.shadowRoot?.querySelector('.panel') as HTMLElement | null;
    if (this.preview || this.regular || !h || !panel) return;
    const style = getComputedStyle(this);
    const safeTop = parseFloat(style.getPropertyValue('--nc-safe-area-top')) || 0;
    const safeBottom = parseFloat(style.getPropertyValue('--nc-safe-area-bottom')) || 0;
    const fitsBelow = h.y + h.h + spacing + panel.offsetHeight + MENU_FOOT_CLEARANCE + safeBottom <= h.H;
    const fitsAbove = h.y - spacing - panel.offsetHeight >= safeTop + 8;
    if (fitsBelow || !fitsAbove) return;
    const m = menuEl as HTMLElement & { preferredEdge: string; requestUpdate(): void };
    m.preferredEdge = 'top';
    m.requestUpdate();
  }

  /**
   * Which edge of the preview (or the source, without one) the menu lines up with, from where the source sits in the
   * window. XCUITest frames (Projects parity, iPhone): under a source inset from both edges and centred (inset-grouped
   * rows, board cards) the menu is centred; otherwise it is flush with the leading edge: under plain full-width rows,
   * and under a link left of centre in text (136…192 pt of 402). The trailing side and the 16 pt tolerance are EST.
   */
  private menuAlignment(): 'leading' | 'center' | 'trailing' {
    // A row lifted in place is drawn scaled: its place in the window is the rect it had before.
    const src = this.sourceRect ?? this.source?.getBoundingClientRect();
    const win = (closestComposed(this, 'nc-window, [nc-window]') as HTMLElement | null)?.getBoundingClientRect();
    if (!src || !win) return 'center';
    const rtl = getComputedStyle(this).direction === 'rtl';
    const startGap = rtl ? win.right - src.right : src.left - win.left, endGap = rtl ? src.left - win.left : win.right - src.right;
    if (startGap >= 1 && endGap >= 1 && Math.abs(startGap - endGap) <= 16) return 'center';
    // A row as wide as the window (both gaps 0) is leading.
    return endGap < startGap - 0.5 ? 'trailing' : 'leading';
  }

  /**
   * Regular width (XCUITest, iPad Pro 13", every preview state): the menu is 262 pt wide, centred (within 1 pt) on the
   * preview's trailing edge and starts 150 pt below the preview's top. It overlaps the preview and is never lifted.
   */
  private regularMenuFrame() {
    const f = this.previewFrame!;
    const win = (closestComposed(this, 'nc-window, [nc-window]') as HTMLElement | null)?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
    if (this.inlineLink && this.previewBox) {
      // An inline link (XCUITest, iPad Pro 13": issue detail and page link previews): the preview is centred on the link;
      // the menu's bottom is flush with the 640 x (h + 300) container's bottom, as the XCUITest image frame shows (first item 130 pt above it) and it is
      // 250 pt wide, reaching 170 pt from the link's centre toward the nearer window edge and 80 pt
      // the other way. Two states: the link left of the window's centre extends left, right of it extends right.
      const src = this.source!.getBoundingClientRect();
      const cx = src.left + src.width / 2 - win.left;
      const left = cx < win.width / 2 ? cx - 170 : cx - 80;
      const bottom = f.top + f.height;
      return { left: win.left + left, top: win.top + bottom - 130, width: 250 };
    }
    const rtl = getComputedStyle(this).direction === 'rtl';
    // XCUITest: 262 pt wide with submenu rows (Status, Priority), 250 pt without (the pages menu); the leading edge is
    // 130 pt inside the container's trailing edge either way.
    const menu = this.configuration?.actionProvider?.([]) ?? null;
    const w = menu && hasSubmenu(menu) ? 262 : 250, edge = rtl ? f.left : f.left + f.width;
    return { left: win.left + edge - 130, top: win.top + f.top + 150, width: w };
  }

  private async fitPreviewAndMenu(menuEl: HTMLElement) {
    if (this.regular) return;
    const f = this.previewFrame;
    const panel = menuEl.shadowRoot?.querySelector('.panel') as HTMLElement | null;
    if (!this.preview || !f || !panel) return;
    const style = getComputedStyle(this);
    const safeTop = parseFloat(style.getPropertyValue('--nc-safe-area-top')) || 0;
    const safeBottom = parseFloat(style.getPropertyValue('--nc-safe-area-bottom')) || 0;
    // simulator shots (iPhone): the menu ends 20 pt above the bottom safe area (139 pt above the window's bottom edge
    // under an inline link, EST), 16 pt below the lifted preview.
    const inline = (this.source?.getBoundingClientRect().height ?? 99) < 44;
    const used = f.top + f.height + 16 + panel.offsetHeight - this.offsetHeight;
    // A menu taller than about 450 pt (backlog: 10 rows) that no longer clears the safe area under its preview is pinned to the window's bottom edge, over the home
    // indicator (simulator shot: its bottom is 2 pt short of the window; board's 10 rows sit high and aren't pinned), with the preview 16 pt above it.
    const fitsClear = used + 20 + safeBottom;
    const pinned = !inline && panel.offsetHeight > 450 && fitsClear > -10;
    const overflow = pinned ? used + 2 : used + (inline ? 139 : 20 + safeBottom);
    if (!pinned && overflow <= 0) return;
    this.previewFrame = { ...f, top: Math.max(safeTop + 8, f.top - overflow) };
    await this.updateComplete;
    (menuEl as HTMLElement & { requestUpdate(): void }).requestUpdate();
  }

  private receded: [HTMLElement, string, string, string][] = [];
  /**
   * Scale the window's own content (not presentations) back, once the menu and the lifted card are placed, and blur it
   * and any presentation under this one (the backdrop then only tints: see :host([receded])).
   */
  private recedeBackground() {
    const win = closestComposed(this, 'nc-window, [nc-window]') as HTMLElement | null;
    if (!win || this.receded.length) return;
    for (const child of Array.from(win.children) as HTMLElement[]) {
      if (child === this || child === this.menuEl || child.slot) continue;
      this.receded.push([child, child.style.transform, child.style.transformOrigin, child.style.filter]);
      child.style.filter = `${child.style.filter} blur(${BACKDROP_BLUR}px)`.trim();
      if (getComputedStyle(child).position === 'fixed') continue;
      const r = win.getBoundingClientRect(), c = child.getBoundingClientRect();
      child.style.transformOrigin = `${r.left + r.width / 2 - c.left}px ${r.top + r.height / 2 - c.top}px`;
      child.style.transform = `${child.style.transform} scale(${BACKDROP_SCALE})`.trim();
    }
    this.toggleAttribute('receded', true);
  }
  private restoreBackground() {
    for (const [e, t, o, f] of this.receded) { e.style.transform = t; e.style.transformOrigin = o; e.style.filter = f; }
    this.receded = [];
    this.toggleAttribute('receded', false);
  }

  private get liftScale() { return this.regular ? LIFT_SCALE_REGULAR : LIFT_SCALE; }
  /** The source's frame before it was lifted. */
  private sourceRect: DOMRect | null = null;
  /** How much the lifted card is scaled from the source, each way. */
  private liftScales = { x: LIFT_SCALE, y: LIFT_SCALE_Y };
  /** The lifted card's background: UIKit's tertiary one (probe, inset-grouped rows), a plain row's own. */
  private liftBackground: 'tertiarySystemBackground' | 'systemBackground' = 'tertiarySystemBackground';
  private get liftBackgroundVar() { return this.liftBackground === 'systemBackground' ? 'var(--nc-color-system-background)' : 'var(--nc-color-tertiary-system-background)'; }
  private lifted = false;
  private liftSize = { w: 1, h: 1 };
  private liftClone: HTMLElement | null = null;
  private liftOriginalVisibility: string | null = null;
  /**
   * The pressed row becomes the lifted card. UIKit blurs the screen without it, so the card cannot stay in the page
   * under the backdrop (its colours would bleed into the blur): the row is hidden and a copy (same properties, a
   * tertiary background, rounded, scaled) is drawn in this presentation above the backdrop, over its own shadow.
   */
  private liftSource() {
    const el = this.source as (HTMLElement & { isHighlighted?: boolean; cellBackgroundColor?: string | null }) | null;
    const h = this.sourceHole;
    if (!el || !h) return;
    if (!/-cell$/.test(el.localName) && !isKind(el, 'listCell')) { this.liftSourceInPlace(); return; }
    const clone = el.cloneNode(true) as HTMLElement & { isHighlighted?: boolean; cellBackgroundColor?: string | null };
    // cloneNode copies attributes only. The cell's properties, and those of the elements in its light DOM (an app's row
    // content: a framework sets an nc-image-view's `image` as a property), are copied too.
    const copyProperties = (from: Element, to: Element, extra: string[] = []) => {
      const props = (from.constructor as unknown as { elementProperties?: Map<string, unknown> }).elementProperties;
      if (!props && !extra.length) return;
      // Properties kept in private fields behind accessors (the configurations) are not Lit properties.
      for (const key of [...(props?.keys() ?? []), ...extra]) {
        if (typeof key !== 'string' || key === 'isHighlighted') continue;
        try { (to as unknown as Record<string, unknown>)[key] = (from as unknown as Record<string, unknown>)[key]; } catch { /* read-only */ }
      }
    };
    copyProperties(el, clone, ['contentConfiguration', 'backgroundConfiguration']);
    const fromAll = el.querySelectorAll('*'), toAll = clone.querySelectorAll('*');
    fromAll.forEach((from, i) => { if (toAll[i] && from.localName.includes('-')) copyProperties(from, toAll[i]); });
    clone.isHighlighted = false;
    clone.cellBackgroundColor = this.liftBackground;
    const src = el.getBoundingClientRect();
    clone.setAttribute('style', `position:relative;display:block;margin:0;transform:none;width:${src.width}px;height:${src.height}px;background:${this.liftBackgroundVar}`);
    this.liftSize = { w: src.width, h: src.height };
    clone.slot = 'lift';
    this.append(clone);
    this.liftClone = clone;
    this.liftOriginalVisibility = el.style.visibility;
    el.style.visibility = 'hidden';
    this.lifted = true;
  }
  private unliftSource() {
    if (!this.lifted) return;
    if (!this.liftClone) { this.unliftSourceInPlace(); return; }
    const el = this.source;
    if (el) el.style.visibility = this.liftOriginalVisibility ?? '';
    this.liftClone?.remove();
    this.liftClone = null; this.lifted = false;
  }

  private liftedStyle: string | null = null;
    private cellBackground: string | null = null;
  private unclipped: [HTMLElement, string | null][] = [];
  /** The pressed row becomes the lifted card: tertiary background, rounded, scaled; its shadow is drawn by .lift-shadow above the backdrop. */
  private liftSourceInPlace() {
    const el = this.source as (HTMLElement & { isHighlighted?: boolean; cellBackgroundColor?: string | null }) | null;
    if (!el) return;
    this.liftedStyle = el.getAttribute('style') ?? '';
    this.lifted = true;
    // The section (a card in its shadow root) clips its rows to its inset bounds; the lifted card is wider than that.
    let p: HTMLElement | null = el.assignedSlot ?? el.parentElement;
    while (p && p.localName !== 'nc-collection-view') {
      this.unclipped.push([p, p.getAttribute('style')]);
      p.style.overflow = 'visible'; p.style.clipPath = 'none';
      p = p.assignedSlot ?? p.parentElement ?? ((p.getRootNode() as ShadowRoot).host as HTMLElement | undefined) ?? null;
    }
    el.isHighlighted = false;
    this.cellBackground = el.cellBackgroundColor ?? null;
    el.cellBackgroundColor = this.liftBackground;
    el.style.cssText += `;transform:scale(${this.liftScales.x},${this.liftScales.y});border-radius:${LIFT_RADIUS}px;overflow:hidden;background:${this.liftBackgroundVar}`;
  }
  private unliftSourceInPlace() {
    if (this.liftedStyle === null) return;
    const el = this.source;
    if (el) (el as HTMLElement & { cellBackgroundColor?: string | null }).cellBackgroundColor = this.cellBackground;
    if (el) { if (this.liftedStyle) el.setAttribute('style', this.liftedStyle); else el.removeAttribute('style'); }
    this.lifted = false;
    this.liftedStyle = null;
    for (const [e, st] of this.unclipped.reverse()) { if (st) e.setAttribute('style', st); else e.removeAttribute('style'); }
    this.unclipped = [];
  }

  private commit() {
    if (!this.onCommit) return;
    this.committing = new NCContextMenuInteractionCommitAnimator(this.preview);
    this.onCommit(this.committing);
    (this.menuEl as (HTMLElement & { dismiss(): void }) | null)?.dismiss();
    this.dismiss();
  }

  override dismiss() {
    if (!this.isPresented) return;
    super.dismiss();
    this.restoreBackground();
    this.unliftSource();
    const animator = this.committing;
    setTimeout(() => { animator?.runCompletions(); this.remove(); }, 300);
  }

  private previewStyle(f: { left: number; top: number; width: number; height: number }) {
    const b = this.regular ? this.previewBox : null;
    return b ? `left:${f.left + (f.width - b.width) / 2}px;top:${f.top + (f.height - b.height) / 2}px;width:${b.width}px;height:${b.height}px`
      : `left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px`;
  }

  protected override render() {
    this.toggleAttribute('dark', this.traitCollection.isDark);
    this.toggleAttribute('regular', this.regular);
    const f = this.previewFrame;
    const h = this.sourceHole;
    const inPlace = this.lifted && !this.liftClone;
    const r = inPlace ? LIFT_RADIUS : 0;
    const roundRect = (x: number, y: number, w: number, hh: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${hh - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(hh - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
    // A source lifted in place stays under the backdrop: the backdrop has a hole over it. A lifted copy is drawn above.
    const hole = h && !this.liftClone ? `clip-path:path(evenodd, 'M0 0H${h.W}V${h.H}H0Z ${roundRect(h.x, h.y, h.w, h.h)}')` : '';
    return html`<div class="backdrop" style=${hole} @pointerdown=${() => { (this.menuEl as (HTMLElement & { dismiss(): void }) | null)?.dismiss(); this.dismiss(); }}></div>
      ${h && this.lifted ? html`<div class="lift-shadow" style="left:${h.x}px;top:${h.y + LIFT_DRAW_DY}px;width:${h.w}px;height:${h.h}px"></div>
        <div class="lift-card" style="left:${h.x}px;top:${h.y + LIFT_DRAW_DY}px;width:${h.w}px;height:${h.h}px"><div class="lift-inner" style="width:${this.liftSize.w}px;height:${this.liftSize.h}px;transform:scale(${h.w / this.liftSize.w},${h.h / this.liftSize.h})"><slot name="lift"></slot></div></div>` : nothing}
      ${this.liftClone && h ? html`<div class="anchor lift-anchor" style="left:${h.x}px;top:${h.y}px;width:${h.w}px;height:${h.h}px"></div>` : nothing}
      ${this.preview && f ? html`<div class="anchor" style="left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px"></div>` : nothing}
      ${this.preview && f ? html`<div class="preview" part="preview" style=${this.previewStyle(f)}
          @click=${() => this.commit()}><slot name="preview"></slot></div>` : nothing}`;
  }
}
define('nc-context-menu', NCContextMenuView);
declare global { interface HTMLElementTagNameMap { 'nc-context-menu': NCContextMenuView } }
