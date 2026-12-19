/**
 * <nc-input-accessory-bar> — an inputAccessoryView (NCResponder.inputAccessoryView) as a formatting bar: a NCToolbar docked
 * to the bottom of the window, above where the keyboard would sit. The kit has no functional keyboard, so the bar rests at the
 * window's bottom edge (UIKit's hardware-keyboard layout) and shows while its `responder`
 * (NCResponderInputAccessory, src/foundation/input-assistant.ts) is first responder. Slot <nc-bar-button-item>s.
 * Visuals are the toolbar's, measured against UIKit's inputAccessoryView fixture (input-accessory-bar).
 */
import { html, css } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import type { NCResponderInputAccessory } from '../../foundation/input-assistant.js';
import './toolbar.js';

export class NCInputAccessoryBar extends NCView {
  static override properties = { ...NCView.properties, active: { type: Boolean, reflect: true } };
  /** Shown whenever true; with a `responder`, whenever it is first responder. */
  active = true;
  #responder: NCResponderInputAccessory | null = null;
  get responder() { return this.#responder; }
  set responder(r: NCResponderInputAccessory | null) { this.#responder = r; this.requestUpdate(); }
  get isShown() { return this.#responder ? this.#responder.isFirstResponder : this.active; }

  static override styles = [NCView.baseStyles, css`
    :host { display: block; position: absolute; left: 0; right: 0; bottom: 0; z-index: 20; }
    :host([hidden]) { display: none; }
    /* An accessory view sits at the screen's edge: the 44 pt bar itself, not padded by the home indicator. */
    nc-toolbar { display: block; }
    /* probe (input-accessory-bar): image items sit 26.7 pt apart centre to centre, closer than a navigation toolbar's. */
    ::slotted(nc-bar-button-item[image-only]) { margin-inline-end: -6.6px; }
  `];

  protected override render() {
    this.toggleAttribute('hidden', !this.isShown);
    return html`<nc-toolbar bar-position="bottom" style="--nc-safe-area-bottom:0px"><slot></slot></nc-toolbar>`;
  }
}
define('nc-input-accessory-bar', NCInputAccessoryBar);
declare global { interface HTMLElementTagNameMap { 'nc-input-accessory-bar': NCInputAccessoryBar } }
