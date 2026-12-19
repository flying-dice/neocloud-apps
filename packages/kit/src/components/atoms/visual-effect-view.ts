/**
 * <nc-visual-effect-view> — NCVisualEffectView with NCBlurEffect / NCVibrancyEffect.
 *   effect="systemChromeMaterial" (any NCBlurEffect.Style)
 *   vibrancy="secondaryLabel" applies NCVibrancyEffect styling to slotted content.
 */
import { html, css } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import type { NCBlurEffectStyle } from '../../tokens/materials.js';
import { NCBlurEffect } from '../../foundation/blur-effect.js';
import type { NCTraitCollection } from '../../foundation/trait-collection.js';

export type NCVibrancyEffectStyle = 'label' | 'secondaryLabel' | 'tertiaryLabel' | 'quaternaryLabel' | 'fill' | 'secondaryFill' | 'tertiaryFill' | 'separator';

export class NCVisualEffectView extends NCView {
  static override properties = {
    ...NCView.properties,
    effect: {},
    vibrancy: {},
  };
  effect: NCBlurEffectStyle | null = 'systemMaterial';
  vibrancy: NCVibrancyEffectStyle | null = null;

  static override styles = [NCView.baseStyles, css`
    :host { position: relative; isolation: isolate; }
    .backdrop { position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit; }
  `];

  /**
   * NCVisualEffectView.contentView: where subviews go (`effectView.contentView.addSubview(label)`), above the effect.
   * Here the slotted children already draw above the backdrop, so the content view is the effect view itself.
   */
  get contentView(): this { return this; }

  protected override traitCollectionDidChange(_p: NCTraitCollection) { this.requestUpdate(); }

  protected override render() {
    let bg = '';
    if (this.effect) {
      const m = new NCBlurEffect(this.effect).css(this.traitCollection.isDark);
      bg = `-webkit-backdrop-filter:${m.backdrop};backdrop-filter:${m.backdrop};background:${m.background};`;
    }
    const vib = this.vibrancy ? `color: var(--nc-color-${this.vibrancy.replace(/([A-Z])/g, '-$1').toLowerCase()});` : '';
    return html`<div class="backdrop" part="backdrop" style=${bg}></div><div part="content" style=${vib}><slot></slot></div>`;
  }
}
define('nc-visual-effect-view', NCVisualEffectView);
declare global { interface HTMLElementTagNameMap { 'nc-visual-effect-view': NCVisualEffectView } }
