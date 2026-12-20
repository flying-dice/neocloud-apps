/**
 * NCImage / NCImage.SymbolConfiguration (NCImage.h, NCImageSymbolConfiguration.h).
 */
import type { NCFontTextStyle, NCFontWeightName } from '../tokens/typography.js';
import { preferredFontMetrics } from '../tokens/typography.js';
import type { NCColor } from './color.js';
import type { NCImageAsset } from './graphics.js';
import { customSymbolScaleFactor, hasSymbol, isRegisteredSymbol, lookupCustomSymbol, registerSymbolProvider, registerSymbolTemplate, registerSymbols, symbolMarkup } from './symbols.js';
import { drawSFSymbol, hasSFSymbol } from './sf-symbols.js';
import { NCTraitCollection } from './trait-collection.js';

export type NCImageSymbolScale = 'default' | 'unspecified' | 'small' | 'medium' | 'large';
export type NCImageSymbolWeight = 'unspecified' | NCFontWeightName;
export type NCImageRenderingMode = 'automatic' | 'alwaysOriginal' | 'alwaysTemplate';

export class NCImageSymbolConfiguration {
  constructor(
    readonly pointSize: number | null = null,
    readonly weight: NCImageSymbolWeight = 'unspecified',
    readonly scale: NCImageSymbolScale = 'unspecified',
    readonly textStyle: NCFontTextStyle | null = null,
  ) {}
  static withPointSize(pointSize: number, weight: NCImageSymbolWeight = 'unspecified', scale: NCImageSymbolScale = 'unspecified') {
    return new NCImageSymbolConfiguration(pointSize, weight, scale);
  }
  static withTextStyle(textStyle: NCFontTextStyle, scale: NCImageSymbolScale = 'unspecified') {
    return new NCImageSymbolConfiguration(null, 'unspecified', scale, textStyle);
  }
  /** NCImage.SymbolConfiguration(font:) (+configurationWithFont:): sized and weighted to match a font. */
  static configurationWithFont(font: { pointSize: number; weight: NCImageSymbolWeight; textStyle: NCFontTextStyle | null }, scale: NCImageSymbolScale = 'unspecified') {
    return font.textStyle ? new NCImageSymbolConfiguration(null, font.weight, scale, font.textStyle) : new NCImageSymbolConfiguration(font.pointSize, font.weight, scale);
  }
  static withWeight(weight: NCImageSymbolWeight) { return new NCImageSymbolConfiguration(null, weight); }
  /** NCImage.SymbolConfiguration(font:): the font's text style (so it scales), else its size and weight. */
  static withFont(font: { pointSize: number; weight: NCFontWeightName; textStyle: NCFontTextStyle | null }, scale: NCImageSymbolScale = 'unspecified') {
    return font.textStyle ? new NCImageSymbolConfiguration(null, font.weight, scale, font.textStyle) : new NCImageSymbolConfiguration(font.pointSize, font.weight, scale);
  }
  static withScale(scale: NCImageSymbolScale) { return new NCImageSymbolConfiguration(null, 'unspecified', scale); }
  /** -[NCImageSymbolConfiguration configurationByApplyingConfiguration:] */
  applying(other: NCImageSymbolConfiguration | null | undefined): NCImageSymbolConfiguration {
    if (!other) return this;
    return new NCImageSymbolConfiguration(
      other.pointSize ?? (other.textStyle ? null : this.pointSize),
      other.weight !== 'unspecified' ? other.weight : this.weight,
      other.scale !== 'unspecified' ? other.scale : this.scale,
      other.textStyle ?? (other.pointSize ? null : this.textStyle),
    );
  }

  /** Resolved point size / weight / scale (a text style resolves to its default size; the kit has no Dynamic Type). */
  resolve() {
    let size = this.pointSize ?? 17;
    let weight: NCFontWeightName = this.weight === 'unspecified' ? 'regular' : this.weight;
    if (this.textStyle) {
      const m = preferredFontMetrics(this.textStyle);
      size = m.pointSize;
      if (this.weight === 'unspecified') weight = m.weight;
    }
    const scale = this.scale === 'unspecified' || this.scale === 'default' ? 'medium' : this.scale;
    return { size, weight, scale };
  }
}

export class NCImage {
  private constructor(
    readonly systemName: string | null,
    readonly src: string | null,
    readonly symbolConfiguration: NCImageSymbolConfiguration | null,
    readonly renderingMode: NCImageRenderingMode = 'automatic',
    readonly naturalSize: { width: number; height: number } | null = null,
  ) {}

  /** NCImage(systemName:withConfiguration:) */
  static systemImage(name: string, configuration: NCImageSymbolConfiguration | null = null): NCImage {
    return new NCImage(name, null, configuration, 'alwaysTemplate');
  }
  /** NCImage(named:) — any URL on the web. */
  static named(src: string, size?: { width: number; height: number }): NCImage {
    return new NCImage(null, src, null, 'alwaysOriginal', size ?? null);
  }
  withConfiguration(configuration: NCImageSymbolConfiguration): NCImage {
    return this.#copy(new NCImage(this.systemName, this.src, (this.symbolConfiguration ?? new NCImageSymbolConfiguration()).applying(configuration), this.renderingMode, this.naturalSize));
  }
  withRenderingMode(mode: NCImageRenderingMode): NCImage {
    return this.#copy(new NCImage(this.systemName, this.src, this.symbolConfiguration, mode, this.naturalSize));
  }
  /** withTintColor(_:renderingMode:) */
  withTintColor(color: NCColor | string, renderingMode: NCImageRenderingMode = 'automatic'): NCImage {
    const image = this.#copy(new NCImage(this.systemName, this.src, this.symbolConfiguration, renderingMode, this.naturalSize));
    image.tintColor = color;
    return image;
  }
  #copy(image: NCImage) { image.tintColor = this.tintColor; image.imageAsset = this.imageAsset; return image; }
  get isSymbolImage() { return this.systemName !== null; }
  /** The colour withTintColor(_:) applied. */
  tintColor: NCColor | string | null = null;
  /** NCImage.imageAsset: set when the image is registered on a NCImageAsset (variants per appearance). */
  imageAsset: NCImageAsset | null = null;
  /** The variant for a trait collection (imageAsset?.image(with:)), or this image. */
  resolved(traits: NCTraitCollection): NCImage { return this.imageAsset ? this.imageAsset.image(traits) : this; }
  /** NCImage.size in points (symbols: the glyph's content bounds, rounded to the current display's pixels). */
  get size(): { width: number; height: number } {
    if (this.systemName) {
      const r = NCImage.renderSymbol(this.systemName, this.symbolConfiguration ?? new NCImageSymbolConfiguration());
      return r ? { width: r.width, height: r.height } : { width: 0, height: 0 };
    }
    return this.naturalSize ?? { width: 0, height: 0 };
  }
  /** NCImage.baselineOffsetFromBottom (symbols). */
  get baselineOffsetFromBottom(): number | null {
    if (!this.systemName) return null;
    return NCImage.renderSymbol(this.systemName, this.symbolConfiguration ?? new NCImageSymbolConfiguration())?.baseline ?? null;
  }

  static registerSymbols = registerSymbols;
  static registerSymbolProvider = registerSymbolProvider;
  /** Register a custom symbol from an SF Symbols template (every weight and scale it contains). */
  static registerSymbolTemplate = registerSymbolTemplate;
  /** Whether NCImage(systemName:) can draw a name (a bundled SF Symbol, a former name of one, or a custom symbol). */
  static hasSymbol = hasSymbol;
  /** Whether a name is one of the bundled SF Symbols (or a former name of one). */
  static hasSystemSymbol = hasSFSymbol;

  /**
   * Render a symbol to SVG markup, with NCImage.size and baselineOffsetFromBottom in points. Sizes round to the pixels of
   * `displayScale` (the trait collection's); `rtl` mirrors directional symbols.
   */
  static renderSymbol(name: string, config: NCImageSymbolConfiguration,
    displayScale = NCTraitCollection.current.displayScale, rtl = NCTraitCollection.current.isRTL): { svg: string; width: number; height: number; baseline: number; alignment?: { x: number; y: number; width: number; height: number } } | null {
    const { size, weight, scale } = config.resolve();
    const drawing = isRegisteredSymbol(name) ? null : drawSFSymbol(name, size, weight, scale, displayScale, rtl);
    if (drawing) {
      const { width, height } = drawing;
      return {
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" overflow="visible" aria-hidden="true">${symbolMarkup(drawing, name)}</svg>`,
        width, height, baseline: drawing.baseline, alignment: drawing.alignment,
      };
    }
    const glyph = lookupCustomSymbol(name);
    if (!glyph) { missingSymbol(name); return null; }
    // A template-registered symbol draws the variant for the requested weight and scale (matching adjacent text).
    const variant = glyph.variants?.[`${weight}-${scale}`] ?? glyph.variants?.[`${weight}-medium`] ?? glyph.variants?.[`regular-${scale}`];
    const k = (size / 17) * customSymbolScaleFactor[scale];
    const height = round(glyph.height * k);
    const width = round(variant ? height * variant.aspect : glyph.width * k);
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${variant?.viewBox ?? glyph.viewBox}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" overflow="visible" aria-hidden="true">${variant?.svg ?? glyph.svg}</svg>`,
      width, height, baseline: round((glyph.baseline ?? 0) * k),
    };
  }
}

const warned = new Set<string>();
function missingSymbol(name: string) {
  if (warned.has(name)) return;
  warned.add(name);
  console.warn(`[nc-kit] No symbol "${name}": not one of the bundled SF Symbols or a registered custom symbol. To bundle another SF Symbol, map it to an open glyph in packages/kit/scripts/open-symbols.mjs and run \`bun scripts/open-symbols.mjs\` there.`);
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Accept "star.fill", "sf:star.fill", a URL, or a NCImage. */
export function toImage(value: string | NCImage | null | undefined): NCImage | null {
  if (!value) return null;
  if (value instanceof NCImage) return value;
  if (/^(https?:|data:|blob:|\/|\.\/|\.\.\/)/.test(value) || /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(value)) return NCImage.named(value);
  return NCImage.systemImage(value.replace(/^sf:/, ''));
}
