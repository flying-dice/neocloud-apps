// The two frames every example is shown in, so components are seen as they are in an app: with the window's traits
// (phone metrics, light or dark) and on the screen's ground.
import { html, render } from 'lit';
import { ref } from 'lit/directives/ref.js';

/** Sizes a panel's window to its content (a window keeps the size it is given), following the content as it changes. */
const fitWindow = (content) => {
  if (!content) return;
  const window = content.parentElement;
  const fit = () => { window.style.height = content.offsetHeight + 'px'; };
  new ResizeObserver(fit).observe(content);
  requestAnimationFrame(fit);
};

/**
 * A component on its own: a phone-width window on the grouped (grey) or plain (white) ground, the content padded as a
 * screen's is. It is as tall as its content unless `height` is given (for a component that fills its container).
 */
export const panel = (content, { appearance = 'light', height, ground = 'grouped', padding = 16, width = 402, align = 'start' } = {}) => html`
  <div style="width:${width}px">
    <nc-window user-interface-idiom="phone" user-interface-style=${appearance} shows-status-bar="false" shows-home-indicator="false"
      style="${height ? `height:${height}px;` : ''}background:var(--nc-color-${ground === 'plain' ? 'system-background' : 'system-grouped-background'})">
      <div ${height ? null : ref(fitWindow)} style="padding:${padding}px;display:grid;gap:12px;justify-items:${align};${height ? 'height:100%;box-sizing:border-box' : ''}">${content}</div>
    </nc-window>
  </div>`;

/**
 * A whole screen, as the app runs. On a story's own canvas it is the app's window (<nc-app>) filling the story's
 * viewport, which `screenGlobals` sets to a phone's size. On a docs page, where a window filling the page would cover
 * it, the same screens are drawn in a plain phone-sized window. Never a device frame, status bar or home indicator: on
 * a phone the app sits under the system's own.
 *
 * `idiom`, `width` and `height` make it an iPad's (`idiom: 'pad'`, 1194 × 834) where a story needs one.
 *
 * `content` is a lit template, or a function `(update) => template` for a live example that redraws itself on
 * `update()` (its state kept in the closure).
 */
export const screen = (content, { appearance = 'light', idiom = 'phone', width = 402, height = 874 } = {}) =>
  html`<docs-screen .content=${content} .appearance=${appearance} .idiom=${idiom} .size=${[width, height]}></docs-screen>`;

class DocsScreen extends HTMLElement {
  content = null;
  appearance = 'light';
  idiom = 'phone';
  size = [402, 874];
  connectedCallback() {
    const inDocs = !!this.closest('#storybook-docs, .sb-story');
    const window = inDocs
      // In a docs page: a phone-sized window of its own, its bar at the top as on a page (no simulated status bar).
      ? Object.assign(document.createElement('nc-window'), {})
      : document.createElement('nc-app');
    window.setAttribute('user-interface-idiom', this.idiom);
    window.setAttribute('user-interface-style', this.appearance);
    if (inDocs) {
      window.setAttribute('shows-status-bar', 'false');
      window.setAttribute('shows-home-indicator', 'false');
      window.style.cssText = `display:block;width:${this.size[0]}px;height:${this.size[1]}px;margin:0 auto;border-radius:12px;box-shadow:0 0 0 1px rgb(0 0 0 / 0.08);--nc-m-navigation-bar-top:${this.idiom === 'phone' ? '-5.67px' : '0px'}`;
    }
    this.replaceChildren(window);
    const update = () => render(typeof this.content === 'function' ? this.content(update) : this.content, window);
    update();
  }
}
if (!customElements.get('docs-screen')) customElements.define('docs-screen', DocsScreen);

/** The phone viewport stories of whole screens use (an iPhone 16 Pro's points). */
export const MOBILE = { name: 'Mobile (402 × 874)', styles: { width: '402px', height: '874px' }, type: 'mobile' };

/** A story's parameters for a whole screen: the app fills the story's (mobile) viewport. */
export const screenStory = { layout: 'fullscreen' };
export const screenGlobals = { viewport: { value: 'mobile', isRotated: false } };

/** The toolbar's appearance, for a story's frame. */
export const appearanceOf = (context) => context.globals.appearance ?? 'light';
