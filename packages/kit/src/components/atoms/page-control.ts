/**
 * <nc-page-control> — NCPageControl (NCPageControl.h)
 * numberOfPages, currentPage, hidesForSinglePage, backgroundStyle (automatic | prominent | minimal),
 * pageIndicatorTintColor, currentPageIndicatorTintColor, direction. Fires `valueChanged`.
 */
import { html, css } from 'lit';
import { NCControl } from '../../foundation/control.js';
import { define } from '../../foundation/view.js';
import { cssColor } from '../../foundation/color.js';
import '../../foundation/shape.js';

export type NCPageControlBackgroundStyle = 'automatic' | 'prominent' | 'minimal';
export type NCPageControlDirection = 'natural' | 'leftToRight' | 'rightToLeft' | 'topToBottom' | 'bottomToTop';

export class NCPageControl extends NCControl {
  static override properties = {
    ...NCControl.properties,
    numberOfPages: { type: Number, attribute: 'number-of-pages' },
    currentPage: { type: Number, attribute: 'current-page' },
    hidesForSinglePage: { type: Boolean, attribute: 'hides-for-single-page' },
    backgroundStyle: { attribute: 'background-style' },
    pageIndicatorTintColor: { attribute: 'page-indicator-tint-color' },
    currentPageIndicatorTintColor: { attribute: 'current-page-indicator-tint-color' },
    direction: {},
  };
  numberOfPages = 0;
  currentPage = 0;
  hidesForSinglePage = false;
  backgroundStyle: NCPageControlBackgroundStyle = 'automatic';
  pageIndicatorTintColor: string | null = null;
  currentPageIndicatorTintColor: string | null = null;
  direction: NCPageControlDirection = 'natural';

  protected override get firesPrimaryActionOnTouchUp() { return false; }

  static override styles = [NCControl.baseStyles, css`
    :host { display: inline-flex; align-items: center; justify-content: center; height: var(--nc-m-page-control-height); position: relative; padding: 0 var(--nc-m-page-control-prominent-padding-h); }
    .dots { display: flex; gap: var(--nc-m-page-control-spacing); position: relative; }
    :host([vertical]) { height: auto; padding: var(--nc-m-page-control-prominent-padding-h) 0; width: var(--nc-m-page-control-height); }
    :host([vertical]) .dots { flex-direction: column; }
    .dot { width: var(--nc-m-page-control-dot); height: var(--nc-m-page-control-dot); display: flex; align-items: center; justify-content: center; }
    .dot i { width: 70%; height: 70%; border-radius: 50%; transition: background-color 0.2s; }
  `];

  constructor() {
    super();
    this.addEventListener('click', (e) => {
      if (!this.effectivelyEnabled || this.numberOfPages < 2) return;
      const r = this.getBoundingClientRect();
      const vertical = this.direction === 'topToBottom' || this.direction === 'bottomToTop';
      const forward = vertical ? e.clientY > r.top + r.height / 2 : (e.clientX > r.left + r.width / 2) !== (getComputedStyle(this).direction === 'rtl');
      const next = Math.min(this.numberOfPages - 1, Math.max(0, this.currentPage + (forward ? 1 : -1)));
      if (next !== this.currentPage) { this.currentPage = next; this.sendActions('valueChanged', { currentPage: next }); }
    });
  }

  protected override render() {
    if (this.hidesForSinglePage && this.numberOfPages <= 1) { this.style.display = 'none'; return html``; }
    this.style.removeProperty('display');
    const vertical = this.direction === 'topToBottom' || this.direction === 'bottomToTop';
    this.toggleAttribute('vertical', vertical);
    const prominent = this.backgroundStyle === 'prominent';
    // probe: default pageIndicatorTintColor = white 45%, currentPageIndicatorTintColor = white (both styles)
    const off = cssColor(this.pageIndicatorTintColor, 'rgba(255,255,255,0.45)');
    const on = cssColor(this.currentPageIndicatorTintColor, '#FFFFFF');
    const reversed = this.direction === 'rightToLeft' || this.direction === 'bottomToTop';
    const dots = Array.from({ length: this.numberOfPages }, (_, i) => html`<span class="dot"><i style="background:${i === this.currentPage ? on : off}"></i></span>`);
    if (reversed) dots.reverse();
    return html`${prominent ? html`<nc-shape radius="capsule" fill="var(--nc-color-tertiary-system-fill)"></nc-shape>` : null}<div class="dots" part="indicators">${dots}</div>`;
  }
}
define('nc-page-control', NCPageControl);
declare global { interface HTMLElementTagNameMap { 'nc-page-control': NCPageControl } }
