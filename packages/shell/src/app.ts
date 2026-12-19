import { NCWindow, NCNavigationController } from '@neocloud/kit';
import type { PropertyValues } from 'lit';
import { deviceIdiom } from '@neocloud/kit/patterns/idiom.js';
import { define } from './define.js';

/**
 * <nc-app>: the app's window, the one element every app starts from. It fills the page (wherever the framework
 * mounted it), takes the phone's or the iPad's metrics from the device, tints with systemBlue unless told otherwise,
 * and keeps the system's bars in the colours of the app's own bar (the status bar strip, Safari's tint), the keyboard
 * and the safe areas in hand. Attributes: `tint-color`, `user-interface-idiom` (phone or pad), as nc-window.
 */
export class NCApp extends NCWindow {
  override connectedCallback() {
    if (!this.hasAttribute('device')) this.toggleAttribute('page', true);
    if (!this.hasAttribute('user-interface-idiom')) this.setAttribute('user-interface-idiom', deviceIdiom());
    if (!this.hasAttribute('tint-color')) this.setAttribute('tint-color', 'systemBlue');
    super.connectedCallback();
  }
}

/**
 * <nc-stack>: a navigation stack of <nc-screen>s. The last child is on top; adding a screen pushes it, taking it away
 * pops it (with UIKit's slide), whichever framework does it. The back button and the edge swipe pop by themselves and
 * then fire `pop` ({ screen }: the screen now on top), so the app updates its state to match; the framework's own
 * removal of the popped screen afterwards is then a no-op.
 *
 * The house look: every bar is the bar material with its hairline and a small title, at the top of the content as
 * when it scrolls (iOS 12's bar). `bar="large"` gives the large-title look instead (a screen asks with `large-title`).
 * `toolbar` shows the screens' toolbar items (<nc-bar-item placement="toolbar">).
 */
export class NCStack extends NCNavigationController {
  static override properties = { ...NCNavigationController.properties, bar: {}, toolbar: { type: Boolean } };
  bar: 'solid' | 'large' = 'solid';
  toolbar = false;
  constructor() {
    super();
    // The app's framework owns the screens: a screen popped by the back button or a swipe waits, hidden, for the app
    // to take it away in answer to `pop`.
    this.keepsPopped = true;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('didShow', this.#popped);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('didShow', this.#popped);
  }
  #popped = (event: Event) => {
    const screen = (event as CustomEvent).detail?.viewController ?? null;
    this.dispatchEvent(new CustomEvent('pop', { bubbles: true, composed: true, detail: { screen } }));
  };

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('bar')) {
      const large = this.bar === 'large';
      this.prefersLargeTitles = large;
      // The solid bar: one fixed colour, no material (STYLE-GUIDE.md, rule 1). The large-title bar keeps iOS's material.
      this.standardAppearance = large ? 'default' : 'opaque';
      this.scrollEdgeAppearance = large ? null : 'opaque';
      if (large) this.style.removeProperty('--nc-bar-background');
      else this.style.setProperty('--nc-bar-background', 'light-dark(#f9f9f9, #1c1c1e)');
    }
    if (changed.has('toolbar')) this.isToolbarHidden = !this.toolbar;
    super.willUpdate(changed);
  }
}

define('nc-app', NCApp);
define('nc-stack', NCStack);
