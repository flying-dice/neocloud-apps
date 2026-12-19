import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-app>`: the app's window, the one element every app starts from. Put one at the root and an `nc-stack` inside it.
 *
 * It fills the page wherever the framework mounts it (a React root, Vue's `#app`, `<body>`), takes the phone's or the
 * iPad's metrics from the device, follows the system's light and dark as they change, keeps the bars above the
 * keyboard, stops the page zooming, and keeps the strip behind the status bar and Safari's band in the colour of the
 * app's own bar.
 *
 * | Attribute | |
 * | --- | --- |
 * | `tint-color` | the app's tint (buttons, symbols, the selected row): systemBlue by default |
 * | `user-interface-idiom` | `phone` or `pad`; by default from the device's screen |
 * | `user-interface-style` | `light` or `dark` to force one; by default the system's |
 */
export default { title: 'Shell/App', tags: ['autodocs'], parameters: screenStory, globals: screenGlobals };

const content = html`<nc-stack><nc-screen title="Notes"><nc-list><nc-section>
  <nc-row text="All iCloud" symbol="folder" value="8" accessory="chevron"></nc-row>
  <nc-row text="Work" symbol="folder" value="3" accessory="chevron"></nc-row></nc-section></nc-list></nc-screen></nc-stack>`;

export const Default = { render: (args, context) => screen(content, { appearance: appearanceOf(context) }) };
/** A different tint: every tinted thing in the app follows it. */
export const Tinted = {
  render: (args, context) => screen(html`<div style="display:contents" tint-color="systemOrange">${content}</div>`, { appearance: appearanceOf(context) }),
  play: ({ canvasElement }) => canvasElement.querySelector('nc-app, ui-window')?.setAttribute('tint-color', 'systemOrange'),
};
