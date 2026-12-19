/**
 * NCTraitCollection (NCTraitCollection.h / UIInterface.h, iOS 18.6 SDK).
 *
 * Traits flow down the element tree exactly as they flow down UIKit's view hierarchy:
 * every NCView consumes its parent's collection, applies `traitOverrides`, and provides
 * the result to its descendants. Elements whose overrides change appearance-affecting
 * traits re-declare the CSS custom properties that dynamic colors, fonts and metrics
 * resolve through — the web equivalent of UIKit re-resolving dynamic providers.
 */
import { createContext } from '@lit/context';

export type NCUserInterfaceIdiom = 'unspecified' | 'phone' | 'pad' | 'tv' | 'carPlay' | 'mac' | 'vision';
export type NCUserInterfaceStyle = 'unspecified' | 'light' | 'dark';
export type NCUserInterfaceSizeClass = 'unspecified' | 'compact' | 'regular';
export type NCUserInterfaceLevel = 'unspecified' | 'base' | 'elevated';
export type NCTraitEnvironmentLayoutDirection = 'unspecified' | 'leftToRight' | 'rightToLeft';
export type NCUserInterfaceActiveAppearance = 'unspecified' | 'inactive' | 'active';
export type NCDisplayGamut = 'unspecified' | 'SRGB' | 'P3';

export interface NCTraitValues {
  userInterfaceIdiom: NCUserInterfaceIdiom;
  userInterfaceStyle: NCUserInterfaceStyle;
  horizontalSizeClass: NCUserInterfaceSizeClass;
  verticalSizeClass: NCUserInterfaceSizeClass;
  userInterfaceLevel: NCUserInterfaceLevel;
  layoutDirection: NCTraitEnvironmentLayoutDirection;
  activeAppearance: NCUserInterfaceActiveAppearance;
  displayGamut: NCDisplayGamut;
  displayScale: number;
}

const DEFAULTS: NCTraitValues = {
  userInterfaceIdiom: 'pad',
  userInterfaceStyle: 'light',
  horizontalSizeClass: 'regular',
  verticalSizeClass: 'regular',
  userInterfaceLevel: 'base',
  layoutDirection: 'leftToRight',
  activeAppearance: 'active',
  displayGamut: 'P3',
  displayScale: 2,
};

export class NCTraitCollection implements Readonly<NCTraitValues> {
  readonly userInterfaceIdiom!: NCUserInterfaceIdiom;
  readonly userInterfaceStyle!: NCUserInterfaceStyle;
  readonly horizontalSizeClass!: NCUserInterfaceSizeClass;
  readonly verticalSizeClass!: NCUserInterfaceSizeClass;
  readonly userInterfaceLevel!: NCUserInterfaceLevel;
  readonly layoutDirection!: NCTraitEnvironmentLayoutDirection;
  readonly activeAppearance!: NCUserInterfaceActiveAppearance;
  readonly displayGamut!: NCDisplayGamut;
  readonly displayScale!: number;

  /** NCTraitCollection(_ values) or, as in Swift's NCTraitCollection { traits in … }, a mutations closure. */
  constructor(values: Partial<NCTraitValues> | ((traits: Partial<NCTraitValues>) => void) = {}) {
    let v: Partial<NCTraitValues>;
    if (typeof values === 'function') { v = {}; values(v); } else v = values;
    Object.assign(this, DEFAULTS, v);
    Object.freeze(this);
  }

  /** NCTraitCollection(traitsFrom:) — later collections win. */
  static traitsFrom(collections: Array<NCTraitCollection | Partial<NCTraitValues>>): NCTraitCollection {
    return new NCTraitCollection(Object.assign({}, ...collections.map((c) => ({ ...c }))));
  }

  /** -[NCTraitCollection traitCollectionByModifyingTraits:] */
  modifyingTraits(mutations: Partial<NCTraitValues>): NCTraitCollection {
    const clean = Object.fromEntries(Object.entries(mutations).filter(([, v]) => v !== undefined && v !== 'unspecified'));
    return new NCTraitCollection({ ...this, ...clean });
  }

  /** -[NCTraitCollection containsTraitsInCollection:] */
  containsTraits(other: Partial<NCTraitValues>): boolean {
    return Object.entries(other).every(([k, v]) => v === 'unspecified' || this[k as keyof NCTraitValues] === v);
  }

  /** -[NCTraitCollection hasDifferentColorAppearanceComparedToTraitCollection:] */
  hasDifferentColorAppearance(other?: NCTraitCollection): boolean {
    if (!other) return true;
    return this.userInterfaceStyle !== other.userInterfaceStyle
      || this.userInterfaceLevel !== other.userInterfaceLevel;
  }

  /** Whether CSS variables must be re-declared for `other` → `this`. */
  hasDifferentResolvedAppearance(other?: NCTraitCollection): boolean {
    if (!other) return true;
    return this.hasDifferentColorAppearance(other)
      || this.userInterfaceIdiom !== other.userInterfaceIdiom
      || this.horizontalSizeClass !== other.horizontalSizeClass
      || this.verticalSizeClass !== other.verticalSizeClass
      || this.displayScale !== other.displayScale;
  }

  get isDark() { return this.userInterfaceStyle === 'dark'; }
  get isElevated() { return this.userInterfaceLevel === 'elevated'; }
  get isRTL() { return this.layoutDirection === 'rightToLeft'; }
  /** UIKit metric tables exist for phone and pad; everything else maps to the closer one. */
  get metricIdiom(): 'phone' | 'pad' { return this.userInterfaceIdiom === 'phone' ? 'phone' : 'pad'; }

  static readonly default = new NCTraitCollection();
  /** NCTraitCollection.current — set while resolving a dynamic provider. */
  static current: NCTraitCollection = NCTraitCollection.default;
}

/** Payload carried down the tree: traits plus the inherited NCView.tintColor. */
export interface TraitEnvironment {
  traitCollection: NCTraitCollection;
  /** CSS color expression for the inherited tint (NCView.tintColor inherits through superviews). */
  tintColor: string | null;
  tintAdjustmentMode: 'automatic' | 'normal' | 'dimmed';
}

export const traitEnvironmentContext = createContext<TraitEnvironment>(Symbol('nc-trait-environment'));

export const rootTraitEnvironment: TraitEnvironment = {
  traitCollection: NCTraitCollection.default,
  tintColor: null,
  tintAdjustmentMode: 'automatic',
};
