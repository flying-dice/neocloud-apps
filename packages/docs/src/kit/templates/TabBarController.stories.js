import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-tab-bar-controller>`: UITabBarController with iOS 18's tab API, the app's top-level sections, one tab each:
 * `<ui-tab>`s (each holding its screen, usually a `<ui-navigation-controller>`), `<ui-tab-group>`s and a
 * `<ui-search-tab>`. At compact width (a phone) the tabs sit in a bar at the bottom; at regular width on an iPad
 * they float in the navigation bar's row, and with `mode="tabSidebar"` a sidebar lists them and their groups.
 *
 * **In an app** the shell has no tab element yet: use this one as the window's root, with an `<nc-stack>` (or a
 * `<ui-navigation-controller>`) in each tab, for an app whose sections are peers (Notes, Servers, Settings). An app
 * that is one list of places drilling down needs no tab bar: use one `<nc-stack>`. Keep the house look inside each
 * tab: small titles, actions in the bar.
 *
 * | Attribute | |
 * | --- | --- |
 * | `selected-tab` | the selected tab's `identifier` |
 * | `mode` | automatic (default), tabBar or tabSidebar |
 * | `tab-bar-hidden` | no tab bar |
 * | `sidebar-hidden` | the sidebar starts hidden (iPad, tabSidebar) |
 * | `sidebar-preferred-layout` | automatic, overlap or tile |
 *
 * Properties: `tabs`, `selectedTab`, `compactTabIdentifiers` (the tabs a phone's bar shows, in order), `delegate`
 * (UITabBarControllerDelegate: `shouldSelectTab`, `didSelectTab`…), `sidebar`.
 *
 * Event: `didSelectTab` ({ identifier, tab }) when the person picks a tab.
 */
export default {
  title: 'UI Kit/Templates/TabBarController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (content) => html`<ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">${content}</ui-navigation-controller>`;

const notes = stack(html`
  <ui-view-controller title="Notes" view-background-color="systemGroupedBackground">
    <ui-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></ui-bar-button-item>
    <ui-collection-view list-appearance="insetGrouped" scrolls="false">
      <ui-list-section header="iCloud">
        <ui-collection-view-list-cell text="Notes" image="folder" accessories="label:24 disclosureIndicator"></ui-collection-view-list-cell>
        <ui-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8 disclosureIndicator" separator-hidden></ui-collection-view-list-cell>
      </ui-list-section>
    </ui-collection-view>
  </ui-view-controller>`);

const servers = stack(html`
  <ui-view-controller title="Servers" view-background-color="systemGroupedBackground">
    <ui-bar-button-item slot="trailing-items" system-item="add" accessibility-label="Add Server"></ui-bar-button-item>
    <ui-collection-view list-appearance="insetGrouped" scrolls="false">
      <ui-list-section>
        <ui-collection-view-list-cell configuration="valueCell" text="vos-dev" image="server.rack" secondary-text="Running" accessories="disclosureIndicator"></ui-collection-view-list-cell>
        <ui-collection-view-list-cell configuration="valueCell" text="vos-staging" image="server.rack" secondary-text="Running" accessories="disclosureIndicator" separator-hidden></ui-collection-view-list-cell>
      </ui-list-section>
    </ui-collection-view>
  </ui-view-controller>`);

const settings = stack(html`
  <ui-view-controller title="Settings" view-background-color="systemGroupedBackground">
    <ui-collection-view list-appearance="insetGrouped" scrolls="false">
      <ui-list-section>
        <ui-collection-view-list-cell configuration="valueCell" text="Account" secondary-text="Signed in" accessories="disclosureIndicator" separator-hidden></ui-collection-view-list-cell>
      </ui-list-section>
    </ui-collection-view>
  </ui-view-controller>`);

/** Three sections of an app, Notes selected. Each tab holds its own navigation stack. */
export const Default = {
  render: (args, context) => screen(html`
    <ui-tab-bar-controller selected-tab="notes">
      <ui-tab identifier="notes" title="Notes" image="text.document">${notes}</ui-tab>
      <ui-tab identifier="servers" title="Servers" image="server.rack">${servers}</ui-tab>
      <ui-tab identifier="settings" title="Settings" image="gearshape">${settings}</ui-tab>
    </ui-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** `selected-tab` picks which tab shows first: here Servers. */
export const SecondTabSelected = {
  render: (args, context) => screen(html`
    <ui-tab-bar-controller selected-tab="servers">
      <ui-tab identifier="notes" title="Notes" image="text.document">${notes}</ui-tab>
      <ui-tab identifier="servers" title="Servers" image="server.rack">${servers}</ui-tab>
      <ui-tab identifier="settings" title="Settings" image="gearshape">${settings}</ui-tab>
    </ui-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
