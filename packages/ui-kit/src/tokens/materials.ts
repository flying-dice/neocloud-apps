/**
 * UIBlurEffect.Style → web material recipe.
 *
 * UIKit composes a material from a CABackdropLayer (gaussianBlur + colorSaturate filters)
 * plus tint/overlay sublayers with compositing filters. The probe reads those filter
 * parameters off `UIVisualEffectView`'s private subviews via KVC and writes
 * `generated/materials.json`, which replaces these EST recipes.
 *
 * CSS mapping:  backdrop-filter: blur(<blurRadius>px) saturate(<saturation>);
 *               then each overlay painted on top with its mix-blend-mode.
 */
import generated from './generated/materials.js';

export const blurEffectStyles = [
  'extraLight', 'light', 'dark', 'extraDark', 'regular', 'prominent',
  'systemUltraThinMaterial', 'systemThinMaterial', 'systemMaterial', 'systemThickMaterial', 'systemChromeMaterial',
  'systemUltraThinMaterialLight', 'systemThinMaterialLight', 'systemMaterialLight', 'systemThickMaterialLight', 'systemChromeMaterialLight',
  'systemUltraThinMaterialDark', 'systemThinMaterialDark', 'systemMaterialDark', 'systemThickMaterialDark', 'systemChromeMaterialDark',
] as const;
export type UIBlurEffectStyle = (typeof blurEffectStyles)[number];

export interface MaterialOverlay { color: string; blendMode: string }
export interface MaterialRecipe {
  blurRadius: number;
  saturation: number;
  /** colorBrightness.inputAmount (additive) */
  brightness?: number;
  /** luminanceCurveMap.inputValues — curve knots at luminance 0, ⅓, ⅔, 1 */
  luminanceCurve?: number[];
  /** luminanceCurveMap.inputAmount — blend of the curve with the identity */
  luminanceAmount?: number;
  overlays: MaterialOverlay[];
  source: string;
}
interface MaterialPair { light: MaterialRecipe; dark: MaterialRecipe }

const r = (blurRadius: number, saturation: number, ...overlays: [string, string?][]): MaterialRecipe => ({
  blurRadius, saturation, overlays: overlays.map(([color, blendMode = 'normal']) => ({ color, blendMode })), source: 'EST',
});

const base: Record<'ultraThin' | 'thin' | 'regular' | 'thick' | 'chrome', MaterialPair> = {
  ultraThin: { light: r(20, 1.8, ['rgba(255,255,255,0.3)']), dark: r(20, 1.8, ['rgba(28,28,30,0.35)']) },
  thin: { light: r(25, 1.8, ['rgba(255,255,255,0.5)']), dark: r(25, 1.8, ['rgba(28,28,30,0.55)']) },
  regular: { light: r(30, 1.8, ['rgba(255,255,255,0.72)']), dark: r(30, 1.8, ['rgba(28,28,30,0.72)']) },
  thick: { light: r(30, 1.8, ['rgba(255,255,255,0.86)']), dark: r(30, 1.8, ['rgba(28,28,30,0.88)']) },
  chrome: { light: r(20, 1.8, ['rgba(249,249,249,0.94)']), dark: r(20, 1.8, ['rgba(29,29,29,0.94)']) },
};

const pairFor = (s: UIBlurEffectStyle): MaterialPair => {
  if (s.includes('UltraThin')) return base.ultraThin;
  if (s.includes('Thin')) return base.thin;
  if (s.includes('Thick')) return base.thick;
  if (s.includes('Chrome')) return base.chrome;
  if (s.startsWith('systemMaterial') || s === 'regular') return base.regular;
  if (s === 'prominent' || s === 'extraLight') return base.thick;
  return base.regular;
};

type Gen = Partial<Record<UIBlurEffectStyle, Partial<MaterialPair>>>;
const gen = generated as Gen;

/** Resolve a blur style for a userInterfaceStyle, honoring the fixed Light/Dark variants. */
export function materialRecipe(style: UIBlurEffectStyle, dark: boolean): MaterialRecipe {
  const g = gen[style];
  const forced: 'light' | 'dark' | null =
    style.endsWith('Light') || style === 'light' || style === 'extraLight' ? 'light'
      : style.endsWith('Dark') || style === 'dark' || style === 'extraDark' ? 'dark' : null;
  const variant = forced ?? (dark ? 'dark' : 'light');
  return (g?.[variant] as MaterialRecipe | undefined) ?? pairFor(style)[variant];
}

/**
 * CSS for a material. UIKit's chain is luminanceCurveMap → colorSaturate → colorBrightness →
 * gaussianBlur. The luminance remap is fitted (least squares over L ∈ [0, 1]) to an affine
 * map L′ = a·L + b, realised as contrast(c)·brightness(k) with k·c = a, k·(½ − ½c) = b; the
 * chroma that contrast/brightness scale away is restored by saturate(S / (c·k)), since
 * luminanceCurveMap preserves chroma. CSS blur σ = inputRadius × BLUR_SIGMA_PER_RADIUS
 * (EST — calibrated by the pixel harness).
 */
export const BLUR_SIGMA_PER_RADIUS = 1;

/**
 * Weighted least squares: the curve is not monotonic, so the affine fit is anchored where the
 * material is actually used — near white for light variants (anchor = 1), near black for dark (anchor = 0).
 */
export function fitLuminanceCurve(curve: number[], amount: number, add = 0, anchor = 0.5, spread = 0.3): { a: number; b: number } {
  if (curve.length < 2) return { a: 1, b: add };
  const knots = curve.map((v, i) => [i / (curve.length - 1), v] as const);
  const f = (L: number) => {
    for (let i = 1; i < knots.length; i++) if (L <= knots[i][0]) {
      const [x0, y0] = knots[i - 1]; const [x1, y1] = knots[i];
      return y0 + ((y1 - y0) * (L - x0)) / (x1 - x0);
    }
    return knots[knots.length - 1][1];
  };
  const n = 64; let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i <= n; i++) {
    const L = i / n;
    const w = Math.exp(-(((L - anchor) / spread) ** 2));
    const y = (1 - amount) * L + amount * f(L) + add;
    sw += w; sx += w * L; sy += w * y; sxx += w * L * L; sxy += w * L * y;
  }
  const a = (sw * sxy - sx * sy) / (sw * sxx - sx * sx);
  return { a, b: (sy - a * sx) / sw };
}

/**
 * `contrast(c) brightness(k) saturate(s)`, kept within standard dynamic range. The chain maps a grey L to a·L + b
 * (a = c·k, b = k·(1 − c)/2); fitted to UIKit, a light material's map often ends above 1 (the bars' chrome at 1.08).
 * An SDR screen, a screenshot and a screen recording clip that to white, but Safari on an HDR iPhone draws the overshoot
 * brighter than the page's white. So a map that overshoots is replaced by the line through (1, 1) nearest to what an SDR
 * screen shows, min(1, a·L + b), by least squares over L: identical where the whole range clipped (the bars: pure white);
 * the fitted effect-view materials move by up to 17 of 255, behind mid greys. The saturation is rescaled so the chroma
 * the map passes through stays the same.
 */
export function standardRangeChain(c: number, k: number, sat: number): string {
  const f = (x: number) => Math.round(x * 1000) / 1000;
  let a = c * k; const b = k * (1 - c) / 2;
  if (a + b > 1.0005) {
    const a0 = a;
    if (b >= 1) a = 0;
    else {
      let num = 0, den = 0;
      for (let i = 0; i <= 64; i++) { const L = i / 64; const g = Math.min(1, a * L + b); num += (1 - g) * (1 - L); den += (1 - L) ** 2; }
      a = Math.max(0, num / den);
    }
    // a·L + (1 − a): brightness k = 2 − a, contrast c = a / k (contrast 0 is a flat grey, then white).
    k = 2 - a; c = a / k;
    sat = a > 0 ? Math.min(12, (sat * a0) / a) : 1;
  }
  return `contrast(${f(c)}) brightness(${f(k)}) saturate(${f(sat)})`;
}

export function materialCSS(style: UIBlurEffectStyle, dark: boolean): { backdrop: string; background: string } {
  const m = materialRecipe(style, dark);
  const parts = [`blur(${Math.round(m.blurRadius * BLUR_SIGMA_PER_RADIUS * 10) / 10}px)`];
  if (m.luminanceCurve && m.luminanceCurve.length >= 2) {
    const { a, b } = fitLuminanceCurve(m.luminanceCurve, m.luminanceAmount ?? 1, m.brightness ?? 0, dark ? 0 : 1);
    const k = Math.max(0.01, 2 * b + a);
    const c = Math.max(0.01, a / k);
    const sat = Math.min(12, m.saturation / (c * k));
    parts.push(standardRangeChain(c, k, sat));
  } else {
    parts.push(`saturate(${m.saturation})`);
    if (m.brightness) parts.push(`brightness(${1 + m.brightness})`);
  }
  const normal = m.overlays.filter((o) => o.blendMode === 'normal').map((o) => o.color);
  const background = normal.length ? normal.reverse().map((c) => `linear-gradient(${c}, ${c})`).join(', ') : 'transparent';
  return { backdrop: parts.join(' '), background };
}
