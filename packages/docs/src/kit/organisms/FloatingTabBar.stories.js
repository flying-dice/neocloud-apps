import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-floating-tab-bar>`: the floating tab bar iPadOS 18 shows at the top of a tab bar controller in regular width
 * (UIKit's private _UIFloatingTabBar): a capsule of tab titles, the selected one on a raised pill. It is the iPad's
 * form of the tab bar; on an iPhone the same tabs are a `<nc-tab-bar>` at the foot of the screen.
 *
 * An app doesn't place it: `<nc-tab-bar-controller>` shows it, from its `<nc-tab>`s, when the window is wide. Use it
 * directly only for a layout of your own.
 *
 * | Attribute or property | |
 * | --- | --- |
 * | `tabs` (property) | the tabs: `{ identifier, title, image, badgeValue, iconOnly }` each; `iconOnly` shows the symbol alone (a search tab) |
 * | `selected-identifier` | the selected tab's identifier |
 * | `shows-sidebar-button` | the sidebar button first in the capsule (the tab bar controller's `tabSidebar` mode) |
 *
 * Events: `didSelectTab` ({ identifier }) when the person taps a tab; `sidebarButtonTapped` from the sidebar button.
 */
export default {
  title: 'NC Kit/Organisms/FloatingTabBar',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-floating-tab-bar .tabs=${tabs} selected-identifier=${args.selected} ?shows-sidebar-button=${args.sidebar}></nc-floating-tab-bar>`,
    { appearance: appearanceOf(context), align: 'center', width: 600 }),
  args: { selected: 'servers', sidebar: false },
  argTypes: { selected: { control: 'inline-radio', options: ['servers', 'activity', 'alerts', 'search'] } },
};

const tabs = [
  { identifier: 'servers', title: 'Servers', image: 'server.rack' },
  { identifier: 'activity', title: 'Activity', image: 'clock' },
  { identifier: 'alerts', title: 'Alerts', image: 'bell', badgeValue: '3' },
  { identifier: 'search', title: 'Search', image: 'magnifyingglass', iconOnly: true },
];

/** Three sections and search, Servers selected. */
export const Default = {};

/** With the sidebar button, for an app that also has a sidebar. */
export const WithSidebarButton = { args: { sidebar: true } };
