import { NCAlertController } from '@neocloud/kit';

/**
 * <notebooks-alert>: the kit's alert (nc-alert-controller, the same attributes and events) with two things UIKit's
 * alert does that the kit's doesn't yet:
 *
 * - Two actions sit side by side only while each title fits on one line in half the alert. When one doesn't ("Save as
 *   New Note"), UIKit stacks them, the cancel action last (iOS 18, proven in the prototype's “Pricing” Was Deleted).
 * - The dialog is the card, named by its title, not the whole window: assistive technology reads the alert, and its
 *   frame is the card's.
 *
 * Both belong in the kit (reported); the app's own until a second app needs them.
 */
const sheet = new CSSStyleSheet();
sheet.replaceSync(`
  :host(:not([stacked])) .actions.row .action { white-space: nowrap; }
  :host([stacked]) .actions.row { flex-direction: column-reverse; }
  :host([stacked]) .actions.row .action + .action::after { display: none; }
`);

export class NotebooksAlert extends NCAlertController {
  override connectedCallback() {
    super.connectedCallback();
    const root = this.renderRoot as ShadowRoot;
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }

  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed);
    this.removeAttribute('role');
    const card = this.renderRoot.querySelector<HTMLElement>('.card');
    if (card) {
      card.setAttribute('role', 'alertdialog');
      card.setAttribute('aria-modal', 'true');
      card.setAttribute('aria-label', this.title);
    }
    this.#fit();
  }

  /** Side by side while both titles fit on one line in half the alert, less a button's padding; stacked otherwise. */
  #fit() {
    const row = this.renderRoot.querySelector<HTMLElement>('.actions');
    const buttons = [...this.renderRoot.querySelectorAll<HTMLElement>('.actions .action')];
    if (!row || buttons.length !== 2) { this.removeAttribute('stacked'); return; }
    // Measured on one line (the unstacked rule), scale-free: the card grows in from 1.2x.
    this.removeAttribute('stacked');
    const scale = row.getBoundingClientRect().width / (row.offsetWidth || 1) || 1;
    const fits = (button: HTMLElement) => {
      const range = document.createRange();
      range.selectNodeContents(button);
      const style = getComputedStyle(button);
      const room = row.offsetWidth / 2 - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
      return range.getBoundingClientRect().width / scale <= room + 0.5;
    };
    this.toggleAttribute('stacked', !buttons.every(fits));
  }
}

customElements.define('notebooks-alert', NotebooksAlert);

declare global {
  interface HTMLElementTagNameMap { 'notebooks-alert': NotebooksAlert }
}
