/**
 * <nc-progress-view> — NCProgressView (NCProgressView.h)
 * progressViewStyle: default | bar; progress 0…1; progressTintColor; trackTintColor.
 */
import { html, css } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import { metric } from '../../tokens/metrics.js';
import { cssColor, type NCColor } from '../../foundation/color.js';

export class NCProgressView extends NCView {
  static override properties = {
    ...NCView.properties,
    progress: { type: Number },
    progressViewStyle: { attribute: 'progress-view-style' },
    progressTintColor: { attribute: 'progress-tint-color' },
    trackTintColor: { attribute: 'track-tint-color' },
  };
  progress = 0;
  progressViewStyle: 'default' | 'bar' = 'default';
  /** NCProgressView's intrinsic height (no intrinsic width), as UIKit reports it. */
  override get intrinsicContentSize() {
    return { width: -1, height: metric(this.progressViewStyle === 'bar' ? 'progressViewBarHeight' : 'progressViewHeight', this.traitCollection.metricIdiom) };
  }
  /** NCProgressView(progressViewStyle:) */
  constructor(progressViewStyle?: 'default' | 'bar') {
    super();
    if (progressViewStyle) this.progressViewStyle = progressViewStyle;
  }
  progressTintColor: string | NCColor | null = null;
  trackTintColor: string | NCColor | null = null;

  /** -[NCProgressView setProgress:animated:] */
  setProgress(p: number, _animated = false) { this.progress = Math.min(1, Math.max(0, p)); }

  static override styles = [NCView.baseStyles, css`
    :host { display: block; height: var(--nc-m-progress-view-height); position: relative; overflow: hidden; border-radius: 999px; }
    :host([progress-view-style=bar]) { height: var(--nc-m-progress-view-bar-height); border-radius: 0; }
    .fill { position: absolute; top: 0; bottom: 0; inset-inline-start: 0; border-radius: inherit; transition: width 0.25s ease; }
  `];

  protected override render() {
    const bar = this.progressViewStyle === 'bar';
    const track = cssColor(this.trackTintColor, bar ? 'transparent' : 'var(--nc-color-system-fill)');
    this.style.background = track;
    this.setAttribute('role', 'progressbar');
    this.setAttribute('aria-valuenow', String(Math.round(this.progress * 100)));
    return html`<div class="fill" part="progress" style="width:${Math.min(1, Math.max(0, this.progress)) * 100}%;background:${cssColor(this.progressTintColor, 'var(--nc-tint)')}"></div>`;
  }
}
define('nc-progress-view', NCProgressView);
declare global { interface HTMLElementTagNameMap { 'nc-progress-view': NCProgressView } }
