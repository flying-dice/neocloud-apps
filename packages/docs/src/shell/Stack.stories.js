import { html, nothing } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-stack>`: a navigation stack of `nc-screen`s. The last child is on top, with a back button to the one before.
 * Add a screen to push it (it slides in from the right); take it away to pop it. The back button and a swipe from the
 * left edge pop by themselves and fire `pop` ({ screen }: the screen now on top): set your state to match, and your
 * framework's own removal of the popped screen is then a no-op.
 *
 * Every screen's bar is the house bar: one fixed colour (no material), a small centred title, the screen's actions, the
 * same at the top of the content as when it scrolls under (Guidelines/Style guide). Screens don't overscroll.
 *
 * | Attribute | |
 * | --- | --- |
 * | `bar` | `solid` (the house bar, the default) or `large` (large titles, for an app whose design asks for them) |
 * | `toolbar` | shows the screens' toolbar items (`nc-bar-item placement="toolbar"`): only for several actions on a selection |
 *
 * Event: `pop` ({ screen }).
 */
export default { title: 'Shell/Stack', tags: ['autodocs'], parameters: screenStory, globals: screenGlobals };

/** Push and pop: tap a row to push its screen; go back with the back button or a swipe from the left edge. */
export const PushAndPop = {
  render: (args, context) => {
    let open = [];
    return screen((update) => html`
      <nc-stack @pop=${(event) => { open = open.slice(0, Number(event.detail.screen?.dataset.depth ?? 0)); update(); }}>
        <nc-screen title="Servers" data-depth="0">
          <nc-list><nc-section header="This node">
            ${['Containers', 'Services', 'DNS'].map((name) => html`<nc-row text=${name} symbol="server.rack" accessory="chevron" @select=${() => { open = [name]; update(); }}></nc-row>`)}
          </nc-section></nc-list>
        </nc-screen>
        ${open[0] ? html`<nc-screen title=${open[0]} data-depth="1">
          <nc-list><nc-section>
            ${['Running', 'Stopped'].map((name) => html`<nc-row text=${name} accessory="chevron" @select=${() => { open = [open[0], name]; update(); }}></nc-row>`)}
          </nc-section></nc-list>
        </nc-screen>` : nothing}
        ${open[1] ? html`<nc-screen title=${open[1]} ground="plain" data-depth="2"><nc-content><p>${open[0]} that are ${open[1].toLowerCase()} would be listed here.</p></nc-content></nc-screen>` : nothing}
      </nc-stack>`, { appearance: appearanceOf(context) });
  },
};

/** `bar="large"`: large titles that collapse into the bar on scroll, for an app whose design asks for them. */
export const LargeTitles = {
  render: (args, context) => screen(html`<nc-stack bar="large"><nc-screen title="Servers" large-title><nc-list><nc-section>
    <nc-row text="Containers" symbol="server.rack" accessory="chevron"></nc-row><nc-row text="Services" symbol="server.rack" accessory="chevron"></nc-row>
  </nc-section></nc-list></nc-screen></nc-stack>`, { appearance: appearanceOf(context) }),
};
