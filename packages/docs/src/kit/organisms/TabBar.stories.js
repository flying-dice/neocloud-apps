import { html } from 'lit';
import { panel, screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-tab-bar>` and `<nc-tab-bar-item>`: NCTabBar and NCTabBarItem, the bar of tabs at the foot of an iPhone app
 * that moves between its top-level sections. Each tab shows its symbol over a small title, the selected one in the
 * tint; symbols take their filled form (`folder` draws `folder.fill`).
 *
 * Use tabs when an app has two to five sections of equal weight that the person moves between all the time (Servers,
 * Activity, Settings). An app with one list of things and its details doesn't need them: one `<nc-stack>` is enough.
 * Tabs switch sections; they are never actions (put actions in the bar).
 *
 * An app rarely places a tab bar itself: `<nc-tab-bar-controller>` with a `<nc-tab>` per section draws it at the foot
 * of the window, keeps each section's stack, and on an iPad shows the floating tab bar instead
 * (see AtTheFootOfAScreen). Use `<nc-tab-bar>` directly only for a layout of your own.
 *
 * | `<nc-tab-bar>` | |
 * | --- | --- |
 * | `selected-index` | the selected item (0 by default) |
 * | `unselected-item-tint-color` | the other items' colour (systemGray by default) |
 * | `item-positioning` | `automatic` (the default), `fill` or `centered` |
 * | `appearance` | `default` (the bar material), `opaque` or `transparent` |
 * | `at-scroll-edge` | transparent, as when the content's end is above the bar |
 *
 * | `<nc-tab-bar-item>` | |
 * | --- | --- |
 * | `title` | the label under the symbol |
 * | `image` | an SF Symbol name (or an image URL) |
 * | `selected-image` | the symbol when selected, if not the filled form of `image` |
 * | `badge-value` | a badge on the symbol (a count) |
 * | `badge-color` | the badge's colour (systemRed by default) |
 * | `is-enabled="false"` | dimmed, can't be chosen |
 *
 * Event: `didSelectItem` ({ index, item }) on the bar when the person taps a tab.
 */
export default {
  title: 'NC Kit/Organisms/TabBar',
  tags: ['autodocs'],
};

/**
 * A bar at the foot of a portrait window, as on an iPhone held upright. A tab bar lays its items out from the window's
 * size class: in a window wider than it is tall (a phone on its side) each symbol sits beside its title.
 */
const atFoot = (bar, context) => panel(html`<div style="height:100%;display:flex;flex-direction:column;justify-content:flex-end">${bar}</div>`,
  { appearance: appearanceOf(context), padding: 0, ground: 'plain', height: 440 });

/** Four sections, the first selected. */
export const Default = {
  render: (args, context) => atFoot(html`<nc-tab-bar style="width:402px">
      <nc-tab-bar-item title="Servers" image="server.rack"></nc-tab-bar-item>
      <nc-tab-bar-item title="Activity" image="clock"></nc-tab-bar-item>
      <nc-tab-bar-item title="Alerts" image="bell"></nc-tab-bar-item>
      <nc-tab-bar-item title="Settings" image="gearshape"></nc-tab-bar-item>
    </nc-tab-bar>`, context),
};

/** A badge counts what is new in a section. */
export const WithBadge = {
  render: (args, context) => atFoot(html`<nc-tab-bar style="width:402px" selected-index="1">
      <nc-tab-bar-item title="Servers" image="server.rack"></nc-tab-bar-item>
      <nc-tab-bar-item title="Activity" image="clock"></nc-tab-bar-item>
      <nc-tab-bar-item title="Alerts" image="bell" badge-value="3"></nc-tab-bar-item>
      <nc-tab-bar-item title="Settings" image="gearshape"></nc-tab-bar-item>
    </nc-tab-bar>`, context),
};

/** A section that isn't available yet is dimmed. */
export const DisabledItem = {
  render: (args, context) => atFoot(html`<nc-tab-bar style="width:402px">
      <nc-tab-bar-item title="Servers" image="server.rack"></nc-tab-bar-item>
      <nc-tab-bar-item title="Activity" image="clock"></nc-tab-bar-item>
      <nc-tab-bar-item title="Alerts" image="bell" is-enabled="false"></nc-tab-bar-item>
      <nc-tab-bar-item title="Settings" image="gearshape"></nc-tab-bar-item>
    </nc-tab-bar>`, context),
};

/**
 * The way an app gets its tab bar: a `<nc-tab-bar-controller>` in the window, one `<nc-tab>` per section, each holding
 * that section's `<nc-stack>`. The controller draws the tab bar at the foot of the screen.
 */
export const AtTheFootOfAScreen = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`<nc-tab-bar-controller selected-tab="servers">
      <nc-tab identifier="servers" title="Servers" image="server.rack">
        <nc-stack>
          <nc-screen title="Servers">
            <nc-bar-item system-item="add"></nc-bar-item>
            <nc-list>
              <nc-section header="eu-west">
                <nc-row text="web-01" symbol="server.rack" value="Running" accessory="chevron"></nc-row>
                <nc-row text="web-02" symbol="server.rack" value="Running" accessory="chevron"></nc-row>
                <nc-row text="db-01" symbol="cpu" value="Stopped" accessory="chevron"></nc-row>
              </nc-section>
            </nc-list>
          </nc-screen>
        </nc-stack>
      </nc-tab>
      <nc-tab identifier="activity" title="Activity" image="clock">
        <nc-stack><nc-screen title="Activity"></nc-screen></nc-stack>
      </nc-tab>
      <nc-tab identifier="alerts" title="Alerts" image="bell" badge-value="3">
        <nc-stack><nc-screen title="Alerts"></nc-screen></nc-stack>
      </nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">
        <nc-stack><nc-screen title="Settings"></nc-screen></nc-stack>
      </nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
