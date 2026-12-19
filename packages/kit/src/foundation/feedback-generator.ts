/**
 * NCFeedbackGenerator family. The web has no Taptic Engine, so each generator
 *  1. calls `navigator.vibrate` with a short pattern where the Vibration API exists, and
 *  2. dispatches a `uikit-haptic` CustomEvent on `window` so the simulator (or an app) can show a haptic indicator.
 * Patterns are estimates (the Taptic waveforms are not exposed and the simulator has no Taptic Engine); see harness/behaviour-constants.json.
 */
export type NCImpactFeedbackStyle = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';
export type NCNotificationFeedbackType = 'success' | 'warning' | 'error';

export interface NCHapticEventDetail {
  generator: 'impact' | 'selection' | 'notification';
  style?: NCImpactFeedbackStyle;
  type?: NCNotificationFeedbackType;
  intensity?: number;
  /** Vibration pattern in ms (vibrate / pause / vibrate ...). */
  pattern: number[];
}

/** Where haptics are sent; replaceable in tests. */
export const NCHapticOutput = {
  vibrate: (pattern: number[]): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' ? navigator.vibrate(pattern) : false,
  emit: (detail: NCHapticEventDetail) => { if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') window.dispatchEvent(new CustomEvent('uikit-haptic', { detail })); },
};

export class NCFeedbackGenerator {
  /** True between prepare() and the generator going idle (~2 s in UIKit, or on first use). */
  isPrepared = false;
  private idle: ReturnType<typeof setTimeout> | null = null;
  prepare() {
    this.isPrepared = true;
    if (this.idle) clearTimeout(this.idle);
    this.idle = setTimeout(() => { this.isPrepared = false; this.idle = null; }, 2000);
  }
  protected fire(detail: NCHapticEventDetail) {
    NCHapticOutput.vibrate(detail.pattern);
    NCHapticOutput.emit(detail);
  }
}

const impactMs: Record<NCImpactFeedbackStyle, number> = { soft: 6, light: 10, medium: 20, rigid: 14, heavy: 30 };

export class NCImpactFeedbackGenerator extends NCFeedbackGenerator {
  constructor(readonly style: NCImpactFeedbackStyle = 'medium') { super(); }
  /** `intensity` 0…1 scales the pulse (UIKit default 1). */
  impactOccurred(intensity = 1) {
    const i = Math.min(1, Math.max(0, intensity));
    this.fire({ generator: 'impact', style: this.style, intensity: i, pattern: [Math.max(1, Math.round(impactMs[this.style] * (0.5 + 0.5 * i)))] });
  }
}

export class NCSelectionFeedbackGenerator extends NCFeedbackGenerator {
  selectionChanged() { this.fire({ generator: 'selection', pattern: [5] }); }
}

const notificationPatterns: Record<NCNotificationFeedbackType, number[]> = {
  success: [10, 40, 20],
  warning: [20, 60, 20],
  error: [20, 40, 20, 40, 30],
};
export class NCNotificationFeedbackGenerator extends NCFeedbackGenerator {
  notificationOccurred(type: NCNotificationFeedbackType) { this.fire({ generator: 'notification', type, pattern: [...notificationPatterns[type]] }); }
}
