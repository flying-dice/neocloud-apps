/**
 * NCColor (NCColor.h / UIInterface.h). Dynamic colors are resolved two ways:
 *  - in CSS, through `--nc-color-*` custom properties re-declared on trait boundaries;
 *  - in JS, through `resolvedColor(with:)` for code that needs a literal value.
 */
import { colors, colorVar, resolveColorSpec, type NCColorName, colorNames } from '../tokens/colors.js';
import { NCTraitCollection } from './trait-collection.js';

type Provider = (traits: NCTraitCollection) => NCColor | string;

class NCColorClass {
  private constructor(
    readonly systemName: NCColorName | null,
    private readonly literal: string | null,
    private readonly provider: Provider | null,
    private readonly alphaMultiplier = 1,
  ) {}

  static named(name: NCColorName) { return new NCColorClass(name, null, null); }
  /** NCColor(red:green:blue:alpha:) with components 0–1 */
  static rgba(red: number, green: number, blue: number, alpha = 1) {
    const f = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 255);
    return new NCColorClass(null, `rgba(${f(red)},${f(green)},${f(blue)},${alpha})`, null);
  }
  /** NCColor(white:alpha:) (`NCColor.white` is the system colour, as in Swift) */
  static withWhite(white: number, alpha = 1) { return NCColorClass.rgba(white, white, white, alpha); }
  /** Any CSS color literal. */
  static css(value: string) { return new NCColorClass(null, value, null); }
  /** NCColor(dynamicProvider:) */
  static dynamic(provider: Provider) { return new NCColorClass(null, null, provider); }

  /** -[NCColor colorWithAlphaComponent:] */
  withAlphaComponent(alpha: number) {
    return new NCColorClass(this.systemName, this.literal, this.provider, alpha);
  }

  /** -[NCColor resolvedColorWithTraitCollection:] → CSS color string */
  resolvedColor(traits: NCTraitCollection = NCTraitCollection.current): string {
    let value: string;
    if (this.systemName) {
      value = resolveColorSpec(colors[this.systemName], traits.isDark, traits.isElevated);
    } else if (this.provider) {
      const prev = NCTraitCollection.current;
      NCTraitCollection.current = traits;
      try {
        const r = this.provider(traits);
        value = typeof r === 'string' ? r : r.resolvedColor(traits);
      } finally {
        NCTraitCollection.current = prev;
      }
    } else {
      value = this.literal ?? 'transparent';
    }
    return this.alphaMultiplier === 1 ? value : applyAlpha(value, this.alphaMultiplier);
  }

  /** CSS expression that stays dynamic (resolves through custom properties). */
  get cssValue(): string {
    // NCColor.tintColor resolves to the tint of the view it is set on.
    if (this.systemName === 'tintColor' && this.alphaMultiplier === 1) return 'var(--nc-tint)';
    if (this.systemName && this.alphaMultiplier === 1) return `var(${colorVar(this.systemName)})`;
    if (this.systemName) return `color-mix(in srgb, var(${colorVar(this.systemName)}) ${this.alphaMultiplier * 100}%, transparent)`;
    if (this.provider) return this.resolvedColor();
    return this.alphaMultiplier === 1 ? (this.literal ?? 'transparent') : applyAlpha(this.literal ?? 'transparent', this.alphaMultiplier);
  }

  toString() { return this.cssValue; }

  /** -[NCColor setFill]: the fill colour for drawing in a NCGraphicsImageRenderer. */
  setFill() { colorSetHook?.(this, 'fill'); }
  /** -[NCColor setStroke] */
  setStroke() { colorSetHook?.(this, 'stroke'); }
  /** -[NCColor set] */
  set() { this.setFill(); this.setStroke(); }
}

let colorSetHook: ((color: NCColor, kind: 'fill' | 'stroke') => void) | null = null;
/** @internal Drawing (graphics.ts) receives setFill / setStroke. */
export function registerColorSetHook(hook: (color: NCColor, kind: 'fill' | 'stroke') => void) { colorSetHook = hook; }


function applyAlpha(color: string, alpha: number): string {
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 1000) / 10}%, transparent)`;
}

// Static accessors mirroring `NCColor.systemBlue`, `NCColor.label`, `NCColor.white`, …
type ColorStatics = { readonly [K in NCColorName]: NCColor };
for (const name of colorNames) {
  Object.defineProperty(NCColorClass, name, { get: () => NCColorClass.named(name), enumerable: true, configurable: true });
}
export type NCColor = NCColorClass;
export const NCColor = NCColorClass as typeof NCColorClass & ColorStatics;
export interface NCColorConstructor extends ColorStatics {}
/** @deprecated NCColor carries the system colours (NCColor.systemBlue). */
export const SystemColor = NCColor;

/**
 * Turn an attribute value into a CSS color expression:
 *   "systemBlue" / "secondaryLabel" → var(--nc-color-…)   (any NCColor name)
 *   "tint"                         → inherited tint color
 *   anything else                  → passed through as a CSS color
 */
export function cssColor(value: string | NCColor | null | undefined, fallback = 'transparent'): string {
  if (value == null || value === '') return fallback;
  if (value instanceof NCColor) return value.cssValue;
  if (value === 'tint' || value === 'tintColor') return 'var(--nc-tint)';
  if ((colorNames as string[]).includes(value)) return `var(${colorVar(value)})`;
  return value;
}

export { colorVar };
