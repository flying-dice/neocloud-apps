import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-tab-bar-controller>`: NCTabBarController with iOS 18's tab API, the app's top-level sections, one tab each:
 * `<nc-tab>`s (each holding its screen, usually a `<nc-navigation-controller>`), `<nc-tab-group>`s and a
 * `<nc-search-tab>`. At compact width (a phone) the tabs sit in a bar at the bottom; at regular width on an iPad
 * they float in the navigation bar's row, and with `mode="tabSidebar"` a sidebar lists them and their groups.
 *
 * **In an app** the shell has no tab element yet: use this one as the window's root, with an `<nc-stack>` (or a
 * `<nc-navigation-controller>`) in each tab, for an app whose sections are peers (Notes, Servers, Settings). An app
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
 * (NCTabBarControllerDelegate: `shouldSelectTab`, `didSelectTab`…), `sidebar`.
 *
 * Event: `didSelectTab` ({ identifier, tab }) when the person picks a tab.
 */
export default {
  title: 'NC Kit/Templates/TabBarController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (content) => html`<nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">${content}</nc-navigation-controller>`;

const notes = stack(html`
  <nc-view-controller title="Notes" view-background-color="systemGroupedBackground">
    <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section header="iCloud">
        <nc-collection-view-list-cell text="Notes" image="folder" accessories="label:24 disclosureIndicator"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8 disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`);

const servers = stack(html`
  <nc-view-controller title="Servers" view-background-color="systemGroupedBackground">
    <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="Add Server"></nc-bar-button-item>
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section>
        <nc-collection-view-list-cell configuration="valueCell" text="vos-dev" image="server.rack" secondary-text="Running" accessories="disclosureIndicator"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="valueCell" text="vos-staging" image="server.rack" secondary-text="Running" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`);

const settings = stack(html`
  <nc-view-controller title="Settings" view-background-color="systemGroupedBackground">
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section>
        <nc-collection-view-list-cell configuration="valueCell" text="Account" secondary-text="Signed in" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`);

/** Three sections of an app, Notes selected. Each tab holds its own navigation stack. */
export const Default = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="notes">
      <nc-tab identifier="notes" title="Notes" image="text.document">${notes}</nc-tab>
      <nc-tab identifier="servers" title="Servers" image="server.rack">${servers}</nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">${settings}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** `selected-tab` picks which tab shows first: here Servers. */
export const SecondTabSelected = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="servers">
      <nc-tab identifier="notes" title="Notes" image="text.document">${notes}</nc-tab>
      <nc-tab identifier="servers" title="Servers" image="server.rack">${servers}</nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">${settings}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
