/**
 * NCFont (NCFont.h, NCFontDescriptor.h). The kit has no Dynamic Type: text styles are fixed at the default text size,
 * and there's no UIFontMetrics scaling.
 */
import {
  type NCFontTextStyle, type NCFontWeightName,
  preferredFontMetrics, systemFontMetrics, SYSTEM_FONT_STACK, SYSTEM_FONT_STACK_ROUNDED,
  SYSTEM_FONT_STACK_MONO, SYSTEM_FONT_STACK_SERIF, textStyleVar, trackingFor,
  systemFontVariation, fontVariationSettings, fallbackTrackingDelta, type NCFontDesign, type SystemFontVariation,
} from '../tokens/typography.js';
import { NCTraitCollection } from './trait-collection.js';

export type NCFontDescriptorSystemDesign = NCFontDesign;

export class NCFont {
  private constructor(
    readonly pointSize: number,
    readonly weight: NCFontWeightName,
    readonly textStyle: NCFontTextStyle | null,
    readonly emphasized: boolean,
    readonly design: NCFontDescriptorSystemDesign,
    readonly lineHeight: number,
    readonly ascender: number,
    readonly descender: number,
    readonly tracking: number,
  ) {}
  /** Monospaced (tabular) digits: monospacedDigitSystemFont, or withMonospacedDigits(). */
  monospacedDigits = false;
  /** Italic (NCFontDescriptor's .traitItalic). */
  italic = false;
  /**
   * NCFont.leading: the extra space NCLabel puts between wrapped lines. preferredFont(forTextStyle:) fonts carry the
   * text style's (body 1.713 pt at the default size, so lines are 22 pt apart); system fonts have none.
   */
  leading = 0;
  /**
   * NCFont.capHeight: the height of a capital letter above the baseline. The system fonts' OS/2 cap heights: SF Pro
   * (and Rounded) 1443 / 2048 em, SF Mono 1434 / 2048, New York 1405 / 2048.
   */
  get capHeight(): number {
    const ratio = this.design === 'monospaced' ? 1434 / 2048 : this.design === 'serif' ? 1405 / 2048 : 1443 / 2048;
    return this.pointSize * ratio;
  }
  #derive(f: NCFont): NCFont {
    f.monospacedDigits = this.monospacedDigits; f.italic = this.italic;
    if (f.pointSize === this.pointSize && f.textStyle === this.textStyle) f.leading = this.leading;
    return f;
  }
  /** NCFont.fontDescriptor */
  get fontDescriptor(): NCFontDescriptor { return new NCFontDescriptor(this); }
  /** NCFont(descriptor:size:) (+fontWithDescriptor:size:): the descriptor's font, at `size` (0 keeps its size). */
  static fontWithDescriptor(descriptor: NCFontDescriptor, size = 0): NCFont {
    const t = descriptor.symbolicTraits;
    let f = descriptor.font;
    if (size && size !== f.pointSize) f = f.withSize(size);
    if (t.includes('traitBold') && !f.symbolicTraitsOf().includes('traitBold')) f = f.bold();
    if (t.includes('traitMonoSpace') && f.design !== 'monospaced') f = f.withDesign('monospaced');
    f = f.#derive(f);
    f.italic = t.includes('traitItalic');
    return f;
  }
  /** @internal The symbolic traits this font has. */
  symbolicTraitsOf(): NCFontDescriptorSymbolicTrait[] {
    const out: NCFontDescriptorSymbolicTrait[] = [];
    if (this.emphasized || ['semibold', 'bold', 'heavy', 'black'].includes(this.weight)) out.push('traitBold');
    if (this.italic) out.push('traitItalic');
    if (this.design === 'monospaced') out.push('traitMonoSpace');
    return out;
  }
  /** The same font with monospaced digits (NCFontDescriptor's monospaced-number feature). */
  withMonospacedDigits(): NCFont { const f = this.#derive(this.withSize(this.pointSize)); f.monospacedDigits = true; return f; }

  /** +[NCFont preferredFontForTextStyle:compatibleWithTraitCollection:] */
  static preferredFont(textStyle: NCFontTextStyle, traits: NCTraitCollection = NCTraitCollection.current): NCFont {
    const m = preferredFontMetrics(textStyle);
    const f = new NCFont(m.pointSize, m.weight, textStyle, false, 'default', m.lineHeight, m.ascender, m.descender, m.tracking);
    f.leading = m.leading;
    return f;
  }

  /** +[NCFont systemFontOfSize:weight:] */
  static systemFont(size: number, weight: NCFontWeightName = 'regular'): NCFont {
    const m = systemFontMetrics(size, weight);
    return new NCFont(size, weight, null, false, 'default', m.lineHeight, m.ascender, m.descender, m.tracking);
  }
  static boldSystemFont(size: number) { return NCFont.systemFont(size, 'bold'); }
  /** +[NCFont monospacedSystemFontOfSize:weight:] */
  static monospacedSystemFont(size: number, weight: NCFontWeightName = 'regular') {
    const f = NCFont.systemFont(size, weight);
    return new NCFont(size, weight, null, false, 'monospaced', f.lineHeight, f.ascender, f.descender, 0);
  }
  /** +[NCFont monospacedDigitSystemFontOfSize:weight:] */
  static monospacedDigitSystemFont(size: number, weight: NCFontWeightName = 'regular') {
    const f = NCFont.systemFont(size, weight);
    f.monospacedDigits = true;
    return f;
  }
  static get labelFontSize() { return 17; }
  static get buttonFontSize() { return 18; }
  static get smallSystemFontSize() { return 12; }
  static get systemFontSize() { return 14; }

  /** Applying NCFontDescriptor.SymbolicTraits.traitBold to a text style (HIG "emphasized"). */
  bold(): NCFont {
    if (!this.textStyle) return NCFont.systemFont(this.pointSize, 'bold');
    const m = preferredFontMetrics(this.textStyle, true);
    return this.#derive(new NCFont(this.pointSize, m.weight, this.textStyle, true, this.design, this.lineHeight, this.ascender, this.descender, this.tracking));
  }
  withWeight(weight: NCFontWeightName): NCFont {
    return this.#derive(new NCFont(this.pointSize, weight, this.textStyle, this.emphasized, this.design, this.lineHeight, this.ascender, this.descender, this.tracking));
  }
  withDesign(design: NCFontDescriptorSystemDesign): NCFont {
    // Each design's font has its own 'trak' table (SF Mono has none).
    return this.#derive(new NCFont(this.pointSize, this.weight, this.textStyle, this.emphasized, design, this.lineHeight, this.ascender, this.descender, trackingFor(this.pointSize, design)));
  }
  /** -[NCFont fontWithSize:] */
  withSize(size: number): NCFont {
    const m = systemFontMetrics(size, this.weight);
    return this.#derive(new NCFont(size, this.weight, null, this.emphasized, this.design, m.lineHeight, m.ascender, m.descender, trackingFor(size, this.design)));
  }

  /** The bundled face, weight and axis values CoreText uses for this font (tokens/typography.ts). */
  get variation(): SystemFontVariation { return systemFontVariation(this.design, this.weight, this.italic); }
  /** CSS `font` shorthand (static values). */
  get css(): string {
    const v = this.variation;
    // NCLabel heights are lineHeight rounded up to whole device pixels.
    return `${v.style === 'italic' ? 'italic ' : ''}${v.weight} ${this.pointSize}px/round(up, ${round(this.lineHeight)}px, calc(1px / var(--nc-display-scale, 2))) ${stackFor(this.design)}`;
  }
  /** CSS `letter-spacing` honoring --nc-tracking-scale (plus the open fallback's correction while it is in use). */
  get cssLetterSpacing(): string {
    const d = fallbackTrackingDelta(this.pointSize, this.design);
    return d ? `calc(${round(this.tracking)}px * var(--nc-tracking-scale, 1) + ${d}px * var(--nc-font-fallback, 1))` : `calc(${round(this.tracking)}px * var(--nc-tracking-scale, 1))`;
  }
  /** Declarations for this font; a text-style font uses its text style's CSS variable. */
  get cssDeclarations(): string {
    const v = this.variation;
    const settings = ` font-variation-settings: ${fontVariationSettings(v)};`;
    if (this.textStyle && this.design === 'default') {
      const name = textStyleVar(this.textStyle) + (this.emphasized ? '-emphasized' : '');
      // The text-style variable carries the upright weight; an italic takes its own instance (wght and YAXS).
      const italic = v.style === 'italic' ? ` font-style: italic; font-weight: ${v.weight};` : '';
      return `font: var(--nc-font-${name}); letter-spacing: calc(var(--nc-tracking-${textStyleVar(this.textStyle)}) * var(--nc-tracking-scale, 1));${settings}${this.monospacedDigits ? ' font-variant-numeric: tabular-nums;' : ''}${italic}`;
    }
    // Rounded has no italic face, and UIKit draws it upright: no synthesized oblique either.
    const synthesis = this.italic && v.style === 'normal' ? ' font-synthesis-style: none;' : '';
    return `font: ${this.css}; letter-spacing: ${this.cssLetterSpacing};${settings}${this.monospacedDigits ? ' font-variant-numeric: tabular-nums;' : ''}${synthesis}`;
  }
}

export function stackFor(design: NCFontDescriptorSystemDesign): string {
  switch (design) {
    case 'rounded': return SYSTEM_FONT_STACK_ROUNDED;
    case 'monospaced': return SYSTEM_FONT_STACK_MONO;
    case 'serif': return SYSTEM_FONT_STACK_SERIF;
    default: return SYSTEM_FONT_STACK;
  }
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** CSS for a fixed-size system font, e.g. bar button items. */
export function systemFontCSS(size: number, weight: NCFontWeightName = 'regular'): string {
  return NCFont.systemFont(size, weight).cssDeclarations;
}

/** CSS for a text style (fixed at the default text size). */
export function textStyleCSS(style: NCFontTextStyle, emphasized = false): string {
  const v = textStyleVar(style);
  return `font: var(--nc-font-${v}${emphasized ? '-emphasized' : ''}); letter-spacing: calc(var(--nc-tracking-${v}) * var(--nc-tracking-scale, 1));`;
}

/** NCFontDescriptor.SymbolicTraits */
export type NCFontDescriptorSymbolicTrait = 'traitBold' | 'traitItalic' | 'traitMonoSpace' | 'traitCondensed' | 'traitExpanded' | 'traitTightLeading' | 'traitLooseLeading';

/** NCFontDescriptor: a font's description; withSymbolicTraits(_:) adds bold / italic / monospace. */
export class NCFontDescriptor {
  constructor(readonly font: NCFont, readonly symbolicTraits: NCFontDescriptorSymbolicTrait[] = font.symbolicTraitsOf()) {}
  get pointSize() { return this.font.pointSize; }
  /** withSymbolicTraits(_:) — a descriptor with exactly these traits (null when unsupported, as in UIKit). */
  withSymbolicTraits(traits: NCFontDescriptorSymbolicTrait[]): NCFontDescriptor | null {
    const supported: NCFontDescriptorSymbolicTrait[] = ['traitBold', 'traitItalic', 'traitMonoSpace'];
    if (traits.some((t) => !supported.includes(t))) return null;
    return new NCFontDescriptor(this.font, [...new Set(traits)]);
  }
}
