import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-navigation-controller>`: NCNavigationController, a stack of view controllers (its `<nc-view-controller>`
 * children; the last is on top) with a navigation bar that shows the top one's title, its bar items and a back button
 * to the one under it. Adding a controller pushes it with UIKit's slide; removing the top one pops it. The back
 * button and an edge swipe pop by themselves.
 *
 * **In an app, use `<nc-stack>` with `<nc-screen>`s.** It is this element in the house look: the solid bar with a
 * small title at every scroll position (it sets both bar appearances to `default`), screens the framework owns (a
 * screen popped by the back button waits for the app to remove it, and `pop` tells the app), and no toolbar unless
 * asked. Use the raw element when you write view controllers in code, as in Swift (`pushViewController(vc, true)`),
 * or need its UIKit API directly.
 *
 * | Attribute | |
 * | --- | --- |
 * | `standard-appearance` | the bar once content scrolls under it: default (the material), opaque or transparent |
 * | `scroll-edge-appearance` | the bar with content at its top: `default` keeps the material (the house look); unset, it is transparent |
 * | `prefers-large-titles` | large titles that collapse as the content scrolls (not the house look) |
 * | `navigation-bar-hidden` | no bar |
 * | `toolbar-hidden` | `toolbar-hidden="false"` shows the bottom toolbar with the top controller's `slot="toolbar-items"` |
 * | `keeps-popped` | a controller popped by the back button or a swipe stays in the DOM, hidden, until its owner removes it |
 *
 * Methods: `pushViewController(vc, animated)`, `popViewController(animated)`, `popToRootViewController(animated)`,
 * `popToViewController(vc, animated)`, `setViewControllers(vcs, animated)`; `viewControllers`, `topViewController`.
 *
 * Events: `didShow` ({ viewController }) after the back button or a swipe pops, with the controller now on top;
 * `navigationDidChange` when the stack changes.
 */
export default {
  title: 'NC Kit/Templates/NavigationController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const folders = html`
  <nc-collection-view list-appearance="insetGrouped" scrolls="false">
    <nc-list-section header="iCloud">
      <nc-collection-view-list-cell text="Notes" image="folder" accessories="label:24 disclosureIndicator"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8 disclosureIndicator"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell text="Recently Deleted" image="trash" accessories="label:3 disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>
  </nc-collection-view>`;

const notes = html`
  <nc-collection-view list-appearance="insetGrouped" scrolls="false">
    <nc-list-section header="Pinned">
      <nc-collection-view-list-cell configuration="subtitleCell" text="Release checklist" secondary-text="Yesterday  Tag the build and write the notes" secondary-text-color="secondaryLabel" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>
    <nc-list-section header="December">
      <nc-collection-view-list-cell configuration="subtitleCell" text="Standup" secondary-text="12/12/2026  DNS answers through the native module" secondary-text-color="secondaryLabel"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell configuration="subtitleCell" text="Design review" secondary-text="10/12/2026  Compose goes in the bar" secondary-text-color="secondaryLabel" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>
  </nc-collection-view>`;

/** One screen: the root of the stack, its title and its primary action (compose) at the trailing edge. */
export const Default = {
  render: (args, context) => screen(html`
    <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <nc-view-controller title="Folders" view-background-color="systemGroupedBackground">
        <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="New Folder"></nc-bar-button-item>
        ${folders}
      </nc-view-controller>
    </nc-navigation-controller>`, { appearance: appearanceOf(context) }),
};

/**
 * Two controllers: the second is on top, and the back button names the one under it. The primary action (compose)
 * is first in the trailing items, so it is outermost; the ⋯ menu sits to its left.
 */
export const Pushed = {
  render: (args, context) => screen(html`
    <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <nc-view-controller title="Folders" view-background-color="systemGroupedBackground">${folders}</nc-view-controller>
      <nc-view-controller title="Notes" view-background-color="systemGroupedBackground">
        <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
        <nc-bar-button-item slot="trailing-items" image="ellipsis.circle" accessibility-label="More"></nc-bar-button-item>
        ${notes}
      </nc-view-controller>
    </nc-navigation-controller>`, { appearance: appearanceOf(context) }),
};
