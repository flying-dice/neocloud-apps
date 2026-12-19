/**
 * NCControl (NCControl.h): enabled / selected / highlighted state machine and the
 * NCControl.Event vocabulary, dispatched as DOM events with the Swift case names:
 *   touchDown, touchUpInside, touchUpOutside, touchCancel, valueChanged,
 *   primaryActionTriggered, menuActionTriggered, editingDidBegin, editingChanged,
 *   editingDidEnd, editingDidEndOnExit
 */
import type { PropertyValues } from 'lit';
import { NCView } from './view.js';
import { NCMenuAction } from './menu.js';

export type NCControlEvent =
  | 'touchDown' | 'touchDownRepeat' | 'touchDragInside' | 'touchDragOutside' | 'touchDragEnter' | 'touchDragExit'
  | 'touchUpInside' | 'touchUpOutside' | 'touchCancel' | 'valueChanged' | 'primaryActionTriggered'
  | 'menuActionTriggered' | 'editingDidBegin' | 'editingChanged' | 'editingDidEnd' | 'editingDidEndOnExit';

export type NCControlContentHorizontalAlignment = 'center' | 'left' | 'right' | 'fill' | 'leading' | 'trailing';
export type NCControlContentVerticalAlignment = 'center' | 'top' | 'bottom' | 'fill';

/** NCControl.primaryAction (and NCBarButtonItem.primaryAction): a NCMenuAction, as in UIKit, so `performWithSender` is there. */
export type NCControlPrimaryAction = NCMenuAction;

export class NCControl extends NCView {
  static override properties = {
    ...NCView.properties,
    isEnabled: { type: Boolean, attribute: 'is-enabled', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    disabled: { type: Boolean, reflect: true },
    isSelected: { type: Boolean, attribute: 'selected', reflect: true },
    isHighlighted: { type: Boolean, attribute: 'highlighted', reflect: true },
    contentHorizontalAlignment: { attribute: 'content-horizontal-alignment' },
    contentVerticalAlignment: { attribute: 'content-vertical-alignment' },
    primaryAction: { attribute: false },
  };

  isEnabled = true;
  /** HTML convenience: `disabled` ⇔ !isEnabled */
  disabled = false;
  isSelected = false;
  isHighlighted = false;
  contentHorizontalAlignment: NCControlContentHorizontalAlignment = 'center';
  contentVerticalAlignment: NCControlContentVerticalAlignment = 'center';
  primaryAction: NCControlPrimaryAction | null = null;

  /** NCControl.State bits */
  get state(): { normal: boolean; highlighted: boolean; disabled: boolean; selected: boolean } {
    const disabled = !this.isEnabled || this.disabled;
    return { normal: !disabled && !this.isHighlighted && !this.isSelected, highlighted: this.isHighlighted, disabled, selected: this.isSelected };
  }
  get effectivelyEnabled() { return this.isEnabled && !this.disabled; }

  private _tracking = false;
  private _inside = false;

  constructor() {
    super();
    this.addEventListener('pointerdown', this._onDown);
    this.addEventListener('keydown', this._onKey);
  }

  // ── Target–action (NCControl.h) ──
  #targets: { target: object | null; action: ((sender: never) => void) | NCMenuAction; event: NCControlEvent; listener: EventListener }[] = [];

  /**
   * addTarget(_:action:for:) — `action` (Swift's #selector) is called with the target as `this` and the control as
   * its argument: `textField.addTarget(this, { action: this.nameChanged, for: 'editingChanged' })`.
   */
  addTarget<T extends object | null>(target: T, options: { action: (this: T, sender: never) => void; for: NCControlEvent }) {
    const action = options.action;
    const listener = () => action.call(target, this as never);
    this.#targets.push({ target, action: action as (sender: never) => void, event: options.for, listener });
    this.addEventListener(options.for, listener);
  }
  /** removeTarget(_:action:for:) — null target or action matches all; 'allEvents' matches every event. */
  removeTarget(target: object | null, options: { action: ((sender: never) => void) | null; for: NCControlEvent | 'allEvents' }) {
    this.#targets = this.#targets.filter((t) => {
      if (t.action instanceof NCMenuAction) return true;
      const match = (target === null || t.target === target) && (options.action === null || t.action === options.action) && (options.for === 'allEvents' || t.event === options.for);
      if (match) this.removeEventListener(t.event, t.listener);
      return !match;
    });
  }
  /** addAction(_:for:) — a NCMenuAction run when the event fires. */
  addAction(action: NCMenuAction, options: { for: NCControlEvent }) {
    const listener = () => action.handler?.(action);
    this.#targets.push({ target: null, action, event: options.for, listener });
    this.addEventListener(options.for, listener);
  }
  /** removeAction(_:for:) */
  removeAction(action: NCMenuAction, options: { for: NCControlEvent | 'allEvents' }) {
    this.#targets = this.#targets.filter((t) => {
      const match = t.action === action && (options.for === 'allEvents' || t.event === options.for);
      if (match) this.removeEventListener(t.event, t.listener);
      return !match;
    });
  }

  /** -[NCControl sendActionsForControlEvents:] */
  sendActions(event: NCControlEvent, detail: unknown = undefined) {
    this.dispatchEvent(new CustomEvent(event, { bubbles: true, composed: true, detail }));
    if (event === 'primaryActionTriggered' && this.primaryAction?.handler) (this.primaryAction.handler as (a: unknown) => void)(this.primaryAction);
  }

  /** Whether touchUpInside should also fire primaryActionTriggered (buttons yes, value controls no). */
  protected get firesPrimaryActionOnTouchUp() { return true; }

  /** Subclasses that track drags (NCSlider, NCSwitch) take over pointer handling. */
  protected get handlesOwnTracking() { return false; }

  private _onDown = (e: PointerEvent) => {
    if (!this.effectivelyEnabled || this.handlesOwnTracking || e.button !== 0) return;
    this._tracking = true;
    this._inside = true;
    this.isHighlighted = true;
    this.sendActions('touchDown');
    const move = (ev: PointerEvent) => {
      const r = this.getBoundingClientRect();
      // UIKit keeps a ~70pt slop around controls before treating the touch as outside.
      const slop = 70;
      const inside = ev.clientX >= r.left - slop && ev.clientX <= r.right + slop && ev.clientY >= r.top - slop && ev.clientY <= r.bottom + slop;
      if (inside !== this._inside) {
        this._inside = inside;
        this.isHighlighted = inside;
        this.sendActions(inside ? 'touchDragEnter' : 'touchDragExit');
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      if (!this._tracking) return;
      this._tracking = false;
      this.isHighlighted = false;
      if (this._inside) {
        this.sendActions('touchUpInside');
        if (this.firesPrimaryActionOnTouchUp) this.sendActions('primaryActionTriggered');
      } else this.sendActions('touchUpOutside');
    };
    const cancel = () => { this._tracking = false; this.isHighlighted = false; this.sendActions('touchCancel'); up(); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  private _onKey = (e: KeyboardEvent) => {
    if (!this.effectivelyEnabled || this.handlesOwnTracking) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.sendActions('touchUpInside');
      if (this.firesPrimaryActionOnTouchUp) this.sendActions('primaryActionTriggered');
    }
  };

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has('isEnabled') || changed.has('disabled')) {
      // aria-disabled takes "true" (an empty value means false to assistive technology).
      if (this.effectivelyEnabled) this.removeAttribute('aria-disabled'); else this.setAttribute('aria-disabled', 'true');
      if (!this.hasAttribute('tabindex') || changed.has('disabled') || changed.has('isEnabled')) this.tabIndex = this.effectivelyEnabled ? 0 : -1;
    }
  }
}
