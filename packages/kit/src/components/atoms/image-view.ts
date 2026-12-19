/**
 * <nc-image-view> — NCImageView (NCImageView.h)
 *
 * image: SF Symbol name ("star.fill") or URL. Symbol images are template images tinted
 * with tintColor (inherited, like UIKit). preferredSymbolConfiguration is exposed as
 * point-size / symbol-weight / symbol-scale / text-style attributes.
 */
import { html, css, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { NCView, define } from '../../foundation/view.js';
import { cssColor } from '../../foundation/color.js';
import type { NCTraitCollection } from '../../foundation/trait-collection.js';
import { NCImage, NCImageSymbolConfiguration, toImage, type NCImageSymbolScale, type NCImageSymbolWeight } from '../../foundation/image.js';
import { objectFitCSS, type NCViewContentMode } from '../../foundation/geometry.js';
import type { NCFontTextStyle } from '../../tokens/typography.js';

export class NCImageView extends NCView {
  static override properties = {
    ...NCView.properties,
    image: {},
    highlightedImage: { attribute: 'highlighted-image' },
    isHighlighted: { type: Boolean, attribute: 'highlighted' },
    pointSize: { type: Number, attribute: 'point-size' },
    symbolWeight: { attribute: 'symbol-weight' },
    symbolScale: { attribute: 'symbol-scale' },
    textStyle: { attribute: 'text-style' },
    preferredSymbolConfiguration: { attribute: false },
    contentMode: { attribute: 'content-mode' },
    renderingMode: { attribute: 'rendering-mode' },
  };

  image: string | NCImage | null = null;
  highlightedImage: string | NCImage | null = null;
  isHighlighted = false;
  pointSize: number | null = null;
  symbolWeight: NCImageSymbolWeight = 'unspecified';
  symbolScale: NCImageSymbolScale = 'unspecified';
  textStyle: NCFontTextStyle | null = null;
  preferredSymbolConfiguration: NCImageSymbolConfiguration | null = null;
  contentMode: NCViewContentMode = 'scaleToFill';
  renderingMode: 'automatic' | 'alwaysOriginal' | 'alwaysTemplate' = 'automatic';

  /** NCImageView(image:) */
  constructor(image: string | NCImage | null = null) {
    super();
    if (image) this.image = image;
  }

  static override styles = [NCView.baseStyles, css`
    :host { display: inline-flex; align-items: center; justify-content: center; line-height: 0; color: var(--nc-tint); flex: none; }
    svg { display: block; }
    img { display: block; width: 100%; height: 100%; }
  `];

  get symbolConfiguration(): NCImageSymbolConfiguration {
    const attrs = new NCImageSymbolConfiguration(this.pointSize, this.symbolWeight, this.symbolScale, this.textStyle);
    const fromImage = toImage(this.image)?.symbolConfiguration ?? null;
    return (fromImage ?? new NCImageSymbolConfiguration()).applying(attrs).applying(this.preferredSymbolConfiguration);
  }

  /** Images from a NCImageAsset switch variant when the view's appearance changes. */
  protected override traitCollectionDidChange(previous: NCTraitCollection) {
    super.traitCollectionDidChange(previous);
    if (toImage(this.image)?.imageAsset || toImage(this.highlightedImage)?.imageAsset) this.requestUpdate();
  }

  /** NCImageView.alignmentRectInsets: a symbol aligns by its alignment rect, smaller than its image size. */
  get alignmentRectInsets() {
    const img = toImage(this.image)?.resolved(this.traitCollection) ?? null;
    const none = { top: 0, leading: 0, bottom: 0, trailing: 0 };
    if (!img?.systemName) return none;
    const tc = this.traitCollection;
    const r = NCImage.renderSymbol(img.systemName, this.symbolConfiguration, tc.displayScale, tc.isRTL);
    const a = r?.alignment;
    if (!r || !a) return none;
    return { top: a.y, leading: a.x, bottom: r.height - a.y - a.height, trailing: r.width - a.x - a.width };
  }

  protected override render() {
    const img = toImage(this.isHighlighted && this.highlightedImage ? this.highlightedImage : this.image)?.resolved(this.traitCollection) ?? null;
    if (!img) return html`<slot></slot>`;
    if (img.systemName) {
      const tc = this.traitCollection;
      const r = NCImage.renderSymbol(img.systemName, this.symbolConfiguration, tc.displayScale, tc.isRTL);
      if (!r) return nothing;
      // An image made with withTintColor(_:renderingMode:) keeps its colour; template images take the view's tint.
      const color = img.tintColor ? cssColor(img.tintColor)
        : this.renderingMode === 'alwaysOriginal' ? 'currentColor' : (this.tintColor ? cssColor(this.tintColor) : 'var(--nc-tint)');
      return html`<span part="symbol" style="color:${color};width:${r.width}px;height:${r.height}px;display:block">${unsafeHTML(r.svg)}</span>`;
    }
    return html`<img part="image" src=${img.src ?? ''} alt="" style="object-fit:${objectFitCSS(this.contentMode)}" />`;
  }
}
define('nc-image-view', NCImageView);
declare global { interface HTMLElementTagNameMap { 'nc-image-view': NCImageView } }
