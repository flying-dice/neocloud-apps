/**
 * <nc-alert-controller> — NCAlertController (NCAlertController.h)
 * <nc-alert-action>     — NCAlertAction: title, action-style (default | cancel | destructive),
 *                         is-enabled, preferred. (`style` is the CSS attribute, hence action-style.)
 *
 * preferred-style="alert": 270 pt centered card, continuous 14 pt corners, headline title,
 *   footnote message; 2 actions side by side, ≥3 stacked; cancel/preferred action semibold.
 * preferred-style="actionSheet": phone → bottom sheet with separate cancel group;
 *   pad → popover anchored to `source` (cancel action omitted, as UIKit does).
 * Slot <nc-text-field>s for addTextField(configurationHandler:).
 * Events: actionTriggered { title, style, index }.
 */
import { html, css, nothing, svg, unsafeCSS, type PropertyValues } from 'lit';
import { NCView, define, closestComposed } from '../../foundation/view.js';
import { materialRecipe, fitLuminanceCurve } from '../../tokens/materials.js';
import { transitionCSS } from '../../foundation/timing.js';
import { ContinuousCorners } from '../../foundation/continuous-corners.js';
import { styleFont, sysFont } from '../shared.js';
import { NCPresentedView } from './presentation.js';
import { metric } from '../../tokens/metrics.js';
import { cssWeight, cssTracking } from '../../tokens/typography.js';
import type { NCTraitCollection } from '../../foundation/trait-collection.js';
import type { NCTextField } from '../atoms/text-field.js';
import '../atoms/text-field.js';
import { NCPopoverPresentationController } from '../templates/presentation-controller.js';

export type NCAlertActionStyle = 'default' | 'cancel' | 'destructive';
export type NCAlertControllerStyle = 'alert' | 'actionSheet';

export class NCAlertAction extends NCView {
  static override properties = {
    ...NCView.properties,
    title: {},
    actionStyle: { attribute: 'action-style' },
    isEnabled: { type: Boolean, attribute: 'is-enabled', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    preferred: { type: Boolean },
  };
  override title = '';
  /** NCAlertAction.style */
  actionStyle: NCAlertActionStyle = 'default';
  isEnabled = true;
  /** NCAlertController.preferredAction === this */
  preferred = false;
  handler: ((action: NCAlertAction) => void) | null = null;

  /** NCAlertAction(title:style:handler:) — `style` is NCAlertAction.style, stored as actionStyle (style is the DOM's). */
  constructor(init: { title?: string; style?: NCAlertActionStyle; handler?: ((action: NCAlertAction) => void) | null } = {}) {
    super();
    if (init.title !== undefined) this.title = init.title;
    if (init.style) this.actionStyle = init.style;
    if (init.handler) this.handler = init.handler;
  }
  static override styles = [NCView.baseStyles, css`:host { display: none; }`];
  protected override updated(c: PropertyValues) { super.updated(c); (this.closest('nc-alert-controller') as NCView | null)?.requestUpdate(); }
  protected override render() { return nothing; }
}
define('nc-alert-action', NCAlertAction);

export class NCAlertController extends NCPresentedView {
  static override properties = {
    ...NCPresentedView.properties,
    title: {},
    message: {},
    preferredStyle: { attribute: 'preferred-style' },
    severity: {},
    source: { attribute: false },
  };
  override title = '';
  message: string | null = null;
  preferredStyle: NCAlertControllerStyle = 'alert';
  severity: 'default' | 'critical' = 'default';
  /** popoverPresentationController.sourceView (pad action sheets) */
  source: HTMLElement | null = null;
  private corners: ContinuousCorners[] = [];

  get actions(): NCAlertAction[] { return Array.from(this.querySelectorAll(':scope > nc-alert-action')); }
  get textFields(): NCTextField[] { return Array.from(this.querySelectorAll(':scope > nc-text-field')); }

  /** NCAlertController(title:message:preferredStyle:) */
  constructor(init: { title?: string | null; message?: string | null; preferredStyle?: NCAlertControllerStyle } = {}) {
    super();
    if (init.title) this.title = init.title;
    if (init.message !== undefined) this.message = init.message;
    if (init.preferredStyle) this.preferredStyle = init.preferredStyle;
    // Return in a text field triggers the preferred action, as UIKit's alert does.
    this.addEventListener('primaryActionTriggered', (e) => {
      if (!(e.target instanceof HTMLElement) || e.target.localName !== 'nc-text-field' || e.target.parentElement !== this) return;
      const preferred = this.preferredAction;
      if (preferred?.isEnabled) this.trigger(preferred, this.actions.indexOf(preferred));
    });
  }

  /** addAction(_:) */
  addAction(action: NCAlertAction) { this.append(action); this.requestUpdate(); }
  /** addTextField(configurationHandler:) — the field is configured before the alert shows. */
  addTextField(configurationHandler?: (textField: NCTextField) => void) {
    const textField = document.createElement('nc-text-field') as NCTextField;
    this.append(textField);
    configurationHandler?.(textField);
    this.requestUpdate();
  }
  /** NCAlertController.preferredAction: bold, and triggered by Return. */
  get preferredAction(): NCAlertAction | null { return this.actions.find((a) => a.preferred) ?? null; }
  set preferredAction(action: NCAlertAction | null) { for (const a of this.actions) a.preferred = a === action; }
  /** NCAlertController.popoverPresentationController: where an action sheet points on iPad (sourceView / sourceItem). */
  readonly popoverPresentationController = new NCPopoverPresentationController();

  override present() {
    this.source ??= this.popoverPresentationController.sourceView;
    super.present();
    // The first text field becomes first responder.
    void this.updateComplete.then(() => requestAnimationFrame(() => this.textFields[0]?.becomeFirstResponder()));
  }

  protected override get dimsPresentingTint() { return true; }

  static override styles = [NCPresentedView.baseStyles, NCPresentedView.presentationStyles, css`
    .center { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: var(--nc-safe-area-top, 0) 0 max(var(--nc-safe-area-bottom, 0px), var(--nc-keyboard-height, 0px)); }
    /* clip-path and opacity create a CSS Backdrop Root, so they live on the material/body layers, never on an ancestor of the backdrop-filter. */
    .card { width: var(--nc-m-alert-width); position: relative; transform: scale(1.2); }
    :host([phase=shown]) .card, :host([phase=leaving]) .card { transform: scale(1); }
    .material, .body { opacity: 0; transition: opacity 0.25s ease; }
    :host([phase=shown]) .material, :host([phase=shown]) .body { opacity: 1; }
    .material { position: absolute; inset: 0; z-index: -1; }
    .body { position: relative; }
    .header { padding: var(--nc-m-alert-content-inset-top) var(--nc-m-alert-content-inset-h) var(--nc-m-alert-content-inset-bottom); text-align: center; text-wrap: pretty; }
    .title { ${styleFont('headline')}; color: var(--nc-color-label); }
    .message { ${styleFont('footnote')}; color: var(--nc-color-label); margin-top: var(--nc-m-alert-title-message-spacing); }
    /* probe: an alert message's lines are 16 pt apart (lineHeight 15.514 + leading 0.486), and the label is 15.67 for one line, 31.67 for two:
       16 pt lines, with the half-leading pushed out of the margins so one-line text keeps its place and height. */
    /* LayoutUnit truncates each of the header's 1/3 pt terms to 1/64 pt; +0.05 pt keeps the separator from landing a device pixel early */
    .card .header { padding-bottom: calc(var(--nc-m-alert-content-inset-bottom) + 0.05px); }
    .card .message { line-height: 16px; margin-top: calc(var(--nc-m-alert-title-message-spacing) - 0.167px); margin-bottom: -0.167px; }
    /* probe (iOS 18.6, Notes prototype, light and dark): the field's box is 240 pt wide (15 pt in from the card's edges) and 34.33 pt
       tall, a 6.67 pt round rect with a hairline border in the alert's separator colour (178 on the 240 card in light, 101 on 37 in dark)
       filled with the elevated system background (white, #1C1C1E); the text field in it is 21 pt tall, its top 7 pt and its sides 7.33 pt
       inside the box's outer edge and its foot 6.33 pt above it; the actions' separator sits 12 pt below the box. */
    .fields { padding: 0 15px 11.867px; margin-top: -1px; display: flex; flex-direction: column; gap: 0; }
    .field-box { position: relative; background: var(--nc-color-system-background); border-radius: 6.667px; padding: 7px 7.333px 6.333px; }
    /* the border is one device pixel: a border thinner than a CSS pixel paints a whole one in Chromium (3 device pixels), so a 1 px
       border on a box the display scale times larger is scaled down onto the box, as the separators */
    .field-box::before { content: ''; position: absolute; left: 0; top: 0; box-sizing: border-box; pointer-events: none;
      width: calc(100% * var(--nc-display-scale, 1)); height: calc(100% * var(--nc-display-scale, 1));
      border: 1px solid var(--alert-separator, var(--nc-color-separator)); border-radius: calc(6.667px * var(--nc-display-scale, 1));
      transform: scale(calc(1 / var(--nc-display-scale, 1))); transform-origin: 0 0; }
    ::slotted(nc-text-field) { height: 21px; }
    /* probe: each separator is its own 0.33 pt view between the header and the actions and between actions: it takes space, so it is the flex gap and the first one is the padding. */
    .actions { display: flex; flex-direction: column; gap: var(--nc-hairline); padding-top: var(--nc-hairline); }
    .actions.row { flex-direction: row; }
    .actions.no-header { padding-top: 0; }
    .actions.no-header .action:first-child::before, .actions.no-header.row .action::before { display: none; }
    .action { all: unset; flex: 1; min-height: var(--nc-m-alert-button-height); display: flex; align-items: center; justify-content: center; position: relative;
      ${styleFont('body')}; color: var(--nc-tint); padding: 0.375px 8px 0; box-sizing: border-box; text-align: center; /* probe: the label's top sits 12 pt below the button's, not 11.83 (centred) */ cursor: default; }
    .action.bold { ${styleFont('body', true)}; }
    .action.destructive { color: var(--nc-color-system-red); }
    .action[disabled] { color: var(--nc-color-tertiary-label); }
    .action:active:not([disabled]) { background: var(--nc-color-quaternary-system-fill); }
    /* a box thinner than a CSS pixel paints a whole one in Chromium (3 device pixels), so each separator is a 1 px box scaled down to one device pixel */
    .action::before { content: ''; position: absolute; left: 0; right: 0; top: calc(-1 * var(--nc-hairline)); height: 1px; background: var(--alert-separator, var(--nc-color-separator));
      transform: scaleY(calc(1 / var(--nc-display-scale, 1))); transform-origin: 0 0; }
    .actions.row .action + .action::after { content: ''; position: absolute; left: calc(-1 * var(--nc-hairline)); top: 0; bottom: 0; width: 1px; background: var(--alert-separator, var(--nc-color-separator));
      transform: scaleX(calc(1 / var(--nc-display-scale, 1))); transform-origin: 0 0; }

    /* Action sheet (phone) */
    /* probe: the sheet sits directly on the bottom safe area (8 pt margin only without one) */
    .sheet { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 var(--nc-m-action-sheet-edge-inset) max(var(--nc-safe-area-bottom, 0px), var(--nc-m-action-sheet-edge-inset));
      display: flex; flex-direction: column; gap: var(--nc-m-action-sheet-cancel-spacing); transform: translateY(100%); }
    :host([phase=shown]) .sheet { transform: translateY(0); }
    .group { position: relative; }
    /* UIKit's action sheet buttons: 20 pt with the font's own tracking for that size (probe label widths) */
    .group .action { min-height: var(--nc-m-action-sheet-button-height); font-size: var(--nc-m-action-sheet-button-font-size); letter-spacing: ${unsafeCSS(cssTracking(metric('actionSheetButtonFontSize', 'phone')))}; }
    /* probe: title 14.67 below the group top, message 6.33 below the title, 24.67 above the first action */
    .group .header { padding: 14.667px 16px 24.667px; }
    .group .message { margin-top: 6.333px; }
    .group .title { ${sysFont(13, 'semibold')}; color: var(--alert-secondary-label, var(--nc-color-secondary-label)); }
    .group .message { ${sysFont(13)}; color: var(--alert-secondary-label, var(--nc-color-secondary-label)); }
    /* probe: a title with no message sets as a single regular 13 pt line (15.67 pt) with 14 pt below it */
    .group .header.title-only { padding-bottom: 14px; }
    .group .header.title-only .title { ${sysFont(13)}; line-height: 15.667px; }
    .cancel-group .action { font-weight: ${unsafeCSS(String(cssWeight.semibold))}; }
    /* probe (pad popover): a soft centred halo outside the group (black at 0.2, 170 px blur; a box-shadow, so it is not drawn under the translucent material); the header sits 0.5 pt higher
       and the message 0.5 pt closer to the title than a phone action sheet's. */
    .popover { position: absolute; width: var(--nc-m-action-sheet-popover-width); opacity: 0; transition: opacity 0.2s; }
    .popover .halo { position: absolute; inset: 0; border-radius: 13px; box-shadow: 0 0 170px rgba(0,0,0,0.2); pointer-events: none; }
    .popover .group .header { padding-top: 14.167px; }
    .popover .group .message { margin-top: 5.833px; }
    .popover .arrow { position: absolute; width: 32px; height: 13px; overflow: visible; fill: var(--alert-arrow-fill); }
    .popover .arrow.up { top: -12.5px; }
    .popover .arrow.down { bottom: -12.5px; transform: scaleY(-1); }
    :host([phase=shown]) .popover { opacity: 1; }
  `];

  protected override traitCollectionDidChange(_p: NCTraitCollection) { this.requestUpdate(); }

  private async trigger(a: NCAlertAction, index: number) {
    if (!a.isEnabled) return;
    // UIKit dismisses the alert, then runs the action's handler: by then the presenter's presentedViewController is
    // nil, so a handler that calls dismiss(animated:) on its controller dismisses that controller, not the alert, and
    // a handler can present something else.
    this.dismiss();
    await this.updateComplete;
    a.handler?.(a);
    this.dispatchEvent(new CustomEvent('actionTriggered', { bubbles: true, composed: true, detail: { title: a.title, style: a.actionStyle, index } }));
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.setAttribute('role', 'alertdialog');
    this.snapCardToPixels();
    requestAnimationFrame(() => this.snapCardToPixels()); // after the window's safe area / keyboard variables settle
    this.corners.forEach((c) => c.detach());
    this.corners = [];
    const radius = this.preferredStyle === 'alert' ? metric('alertCornerRadius', this.traitCollection.metricIdiom) : metric('actionSheetCornerRadius', this.traitCollection.metricIdiom);
    this.renderRoot.querySelectorAll<HTMLElement>('.card > .material, .card > .body, .group > .material, .group > .body').forEach((el) => {
      const cc = new ContinuousCorners(el, radius, 'continuous');
      cc.attach();
      this.corners.push(cc);
    });
  }

  /** probe: UIKit lays the centred alert out at a pixel-aligned origin (a card 213 pt tall in an 840 pt content height sits at
   *  y 344.67, not 344.5), so text and hairlines land on the same device pixels. Nudge the card to the nearest device pixel. */
  private snapCardToPixels() {
    const center = this.renderRoot.querySelector<HTMLElement>('.center');
    const card = center?.querySelector<HTMLElement>('.card');
    if (!center || !card) return;
    // the nudge lives on .center (its inset), not on the card, whose style attribute the template rewrites
    const scale = this.traitCollection.displayScale || 1;
    center.style.top = center.style.bottom = '0px';
    // Measure the untransformed layout top without touching the card's style (toggling `transform` would start or retarget the
    // presentation transition). The scale is about the card's centre, so top0 = rect.top + h0 * (s - 1) / 2 with s the card's own,
    // possibly mid-transition, scale and h0 = rect.height / s; at rest s is 1 and this is rect.top exactly.
    const r = card.getBoundingClientRect();
    const tf = getComputedStyle(card).transform;
    const s = tf && tf !== 'none' ? new DOMMatrix(tf).a || 1 : 1;
    const top = r.top + (r.height / s) * (s - 1) / 2;
    // A top measured mid-transition is only approximate (and varies with timing), so measure again once the card has settled:
    // the resting position is what is snapped, and it no longer depends on when the first snap ran.
    if (card.getAnimations().length) card.addEventListener('transitionend', () => this.snapCardToPixels(), { once: true });
    // UIKit rounds a half pixel up (the +0.25 px bias absorbs the web layout running up to a fifth of a device pixel above UIKit's, since its
    // card is 1/64-truncated shorter and centres lower); lay the origin out on LayoutUnit's 1/64 grid rounding up, so text never snaps to the row above
    const delta = Math.ceil((Math.round(top * scale + 0.25) / scale) * 64) / 64 - top;
    center.style.top = `${delta}px`;
    center.style.bottom = `${-delta}px`;
  }

  /**
   * probe: NCAlertController / action sheets use .systemMaterial (luminanceCurveMap 0.9, 0.83, 0.925, 0.815 at 0.75, colorSaturate 1.5,
   * colorBrightness 0.1, gaussianBlur 29.5). The luminance remap, fitted as the affine map c' = a·c + b (materials.ts), is exactly
   * a normal-blend overlay of grey K at alpha 1 - a (K = b / (1 - a)), the same maths as CSS contrast()·brightness() but painted as
   * an ordinary layer. So the backdrop layer keeps blur and saturate (chroma restored by S / a, as materialCSS does) and the tint
   * layer carries the remap: identical in a browser, and the tint still paints in engines whose screenshot path leaves
   * backdrop-filter elements out (WebKit's, which the harness scores).
   */
  private materialLayers() {
    const dark = this.traitCollection.isDark;
    const m = materialRecipe('systemMaterial', dark);
    const fit = fitLuminanceCurve(m.luminanceCurve ?? [], m.luminanceAmount ?? 1, m.brightness ?? 0, dark ? 0 : 1);
    const a = fit.a;
    // probe: the card over the dimmed backdrop (0.8 grey in light, black in dark) is 240 (light) and 32 (dark); the affine fit alone
    // gives 243 and 34, so keep its slope and set the offset to the measured fill.
    const [ref, measured] = dark ? [0, 32 / 255] : [0.8, 240 / 255];
    const b = measured - a * ref;
    const alpha = 1 - a;
    const grey = Math.round((b / alpha) * 255);
    const f = (x: number) => Math.round(x * 1000) / 1000;
    const filter = `blur(${m.blurRadius}px) saturate(${f(Math.min(12, m.saturation / a))})`;
    return html`<div class="material" style="-webkit-backdrop-filter:${filter};backdrop-filter:${filter}"></div>
      <div class="material" style="background:rgba(${grey},${grey},${grey},${f(alpha)})"></div>`;
  }

  /**
   * probe (iOS 18.6): over the stronger dimming the alert's material blurs what is behind it away entirely; nothing behind the card can be
   * read, and it draws 240 (light) and 31–38 (dark, 32 over black). A backdrop-filter does not promise that: WebKit's screenshot path leaves
   * it out, and Chromium leaves some layers (a list's rows and text) out of the backdrop it reads, so they showed through the tint sharp.
   * The card is the material's resting colour, opaque.
   */
  private cardMaterial() {
    const grey = this.traitCollection.isDark ? 32 : 240;
    return html`<div class="material" style="background:rgb(${grey},${grey},${grey})"></div>`;
  }

  /** probe: the vibrant separator over the material draws 178 on a 240 card (light) and 98 on a 32 card (dark), a stronger line than separator (187, 63). */
  private get separatorStyle() { return `--alert-separator:${this.traitCollection.isDark ? 'rgba(235,235,245,0.325)' : 'rgba(60,60,67,0.348)'}`; }

  private renderButton(a: NCAlertAction, i: number, opts: { bold: boolean }) {
    // probe: in a dark alert UIKit re-maps the tint inside the material (systemBlue 10,132,255 draws 70,147,255; red is unchanged)
    const tint = this.traitCollection.isDark && a.actionStyle !== 'destructive' && a.isEnabled ? 'color:color-mix(in srgb, var(--nc-tint) 67%, rgb(190,178,255))' : nothing;
    return html`<button class="action ${opts.bold ? 'bold' : ''} ${a.actionStyle === 'destructive' ? 'destructive' : ''}" ?disabled=${!a.isEnabled} style=${tint}
      @click=${() => this.trigger(a, i)}>${a.title}</button>`;
  }

  protected override render() {
    if (!this.isPresented && this.phase === 'hidden') return nothing;
    const actions = this.actions;
    const hasPreferred = actions.some((a) => a.preferred);
    const bold = (a: NCAlertAction) => a.preferred || (!hasPreferred && a.actionStyle === 'cancel');
    const t = transitionCSS('alert', 'opacity, transform');
    const header = (this.title || this.message) ? html`<div class="header ${this.title && !this.message ? 'title-only' : ''}" part="header">
        ${this.title ? html`<div class="title" part="title">${this.title}</div>` : nothing}
        ${this.message ? html`<div class="message" part="message">${this.message}</div>` : nothing}</div>` : nothing;

    if (this.preferredStyle === 'alert') {
      // UIKit order: in a 2-button row the cancel action goes on the leading side; stacked → cancel last.
      const row = actions.length === 2;
      const ordered = row
        ? [...actions].sort((a, b) => Number(b.actionStyle === 'cancel') - Number(a.actionStyle === 'cancel'))
        : [...actions.filter((a) => a.actionStyle !== 'cancel'), ...actions.filter((a) => a.actionStyle === 'cancel')];
      // probe (iOS 18.6): the alert dims what is behind it with black at 0.2 in light (255 → 204) and 0.48 in dark (255 → 133, #1C1C1E → #0F0F10).
      return html`<div class="dim instant" part="dimming-view" style="background:rgba(0,0,0,${this.traitCollection.isDark ? 0.48 : 0.2})"></div>
        <div class="center"><div class="card" part="alert" style="transition:${t};${this.separatorStyle}">
          ${this.cardMaterial()}
          <div class="body">${header}
          ${this.textFields.length ? html`<div class="fields"><div class="field-box"><slot></slot></div></div>` : html`<slot hidden></slot>`}
          <div class="actions ${row ? 'row' : ''} ${header === nothing ? 'no-header' : ''}" part="actions" style=${this.separatorStyle}>${ordered.map((a) => this.renderButton(a, actions.indexOf(a), { bold: bold(a) }))}</div></div>
        </div></div>`;
    }

    const pad = this.traitCollection.userInterfaceIdiom === 'pad' && this.traitCollection.horizontalSizeClass === 'regular';
    const main = actions.filter((a) => a.actionStyle !== 'cancel');
    const cancel = actions.find((a) => a.actionStyle === 'cancel');
    const group = html`<div class="group" part="group" style="--alert-secondary-label:${this.traitCollection.isDark ? 'rgb(156,154,155)' : 'rgb(130,132,130)'}">
        ${this.materialLayers()}
        <div class="body">${header}
        <div class="actions ${header === nothing ? 'no-header' : ''}" style=${this.separatorStyle}>${main.map((a) => this.renderButton(a, actions.indexOf(a), { bold: a.preferred }))}</div></div>
      </div>`;
    if (pad) {
      const r = this.source?.getBoundingClientRect();
      const win = (closestComposed(this, 'nc-window, [nc-window]') as HTMLElement | null)?.getBoundingClientRect();
      // XCUIElement frames: the popover centres 3.7 pt leading of the source (19 pt margins both sides) and its arrow (13 pt)
      // points at the source rect; a bar button's rect is its 44 pt frame inset 11.5 pt top and bottom (the arrow overlaps
      // the button), a 1 pt sourceRect has no inset. It goes above when it and its arrow fit there, else below.
      const inset = r && r.height >= 44 ? 11.5 : 0;
      const left = r && win ? Math.min(Math.max(19, r.left - win.left + r.width / 2 - 152 + (inset ? 3.7 : 0)), win.width - 19 - 304) : 40;
      const height = (this.title || this.message ? 39.3 + (this.title ? 16 : 0) + (this.message ? 22.3 : 0) : 0) + main.length * 57;
      const above = !!r && !!win && r.top - win.top + inset >= height + 13;
      const vertical = !r || !win ? 'top:80px' : above ? `bottom:${win.bottom - r.top - inset + 13}px` : `top:${r.bottom - win.top - inset + 13}px`;
      // The arrow: a 32 pt wide, 12.5 pt high 45-degree triangle with rounded tip and shoulders (UIKit frames), centred on the
      // source and filled with the group's resting colour (240 over the page in light, 32 in dark); it points down when the popover is above.
      const ax = r && win ? Math.min(Math.max(r.left - win.left + r.width / 2 - left, 13 + 16), 304 - 13 - 16) : 152;
      const arrow = svg`<svg class="arrow ${above ? 'down' : 'up'}" style="left:${ax - 16}px" viewBox="0 0 32 13"><path d="M0 13V12.5Q3.5 12.5 6 10L13.6 2.4Q16 0 18.4 2.4L26 10Q28.5 12.5 32 12.5V13Z"/></svg>`;
      return html`<div class="popover" style="left:${left}px;${vertical};--alert-arrow-fill:${this.traitCollection.isDark ? 'rgb(31,32,32)' : 'rgb(244,245,245)'}"><div class="halo"></div>${r ? arrow : nothing}${group}</div>`;
    }
    return html`<div class="dim instant" part="dimming-view" @click=${() => cancel && this.trigger(cancel, actions.indexOf(cancel))}></div>
      <div class="sheet" part="action-sheet" style="transition:transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1)">
        ${group}
        ${cancel ? html`<div class="group cancel-group"><!-- probe: _UIAlertControlleriOSActionSheetCancelBackgroundView is opaque secondarySystemGroupedBackground (white / elevated #2C2C2E) --><div class="material" style="background:var(--nc-color-secondary-system-grouped-background)"></div>
          <div class="body"><div class="actions no-header" style=${this.separatorStyle}>${this.renderButton(cancel, actions.indexOf(cancel), { bold: true })}</div></div></div>` : nothing}
      </div>`;
  }
}
define('nc-alert-controller', NCAlertController);

declare global {
  interface HTMLElementTagNameMap { 'nc-alert-controller': NCAlertController; 'nc-alert-action': NCAlertAction }
}
