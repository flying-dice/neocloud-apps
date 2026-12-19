import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-search-tab>`: UISearchTab, the tab that searches the whole app, as iOS 18 gives it: titled "Search" with a
 * magnifying glass, identified `com.apple.UIKit.Search` (the system's identifier). Write it last, so it sits at the
 * trailing end of the tab bar; in the iPad's floating bar it shows as its symbol alone. Its first child is its screen:
 * a navigation stack whose screen has a search bar.
 *
 * **In an app** add one to a `<ui-tab-bar-controller>` when search spans every tab (Chats and Assistants together).
 * Search inside one list belongs on that list's screen instead: `<nc-search>` in its `<nc-screen>`.
 *
 * Attributes: as `<ui-tab>` (`badge-value`, `is-enabled`, `is-hidden`…); its `title`, `image` and `identifier` are
 * set for you. Select it with `selected-tab="com.apple.UIKit.Search"`. Property: `viewControllerProvider`.
 */
export default {
  title: 'UI Kit/Templates/SearchTab',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (title, content) => html`
  <ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
    <ui-view-controller title=${title} view-background-color="systemGroupedBackground" style="--ui-search-lift:0px;--ui-search-after:-10px">${content}</ui-view-controller>
  </ui-navigation-controller>`;

const chats = stack('Chats', html`
  <ui-collection-view list-appearance="insetGrouped" scrolls="false"><ui-list-section>
    <ui-collection-view-list-cell text="Deploy assistant" accessories="disclosureIndicator" separator-hidden></ui-collection-view-list-cell>
  </ui-list-section></ui-collection-view>`);
const assistants = stack('Assistants', html`
  <ui-collection-view list-appearance="insetGrouped" scrolls="false"><ui-list-section>
    <ui-collection-view-list-cell text="Claude" image="person.crop.circle" accessories="disclosureIndicator" separator-hidden></ui-collection-view-list-cell>
  </ui-list-section></ui-collection-view>`);
const search = stack('Search', html`
  <ui-search-bar slot="search" placeholder="Chats and Assistants"></ui-search-bar>
  <ui-collection-view list-appearance="insetGrouped" scrolls="false">
    <ui-list-section header="Recent">
      <ui-collection-view-list-cell text="release notes" image="clock"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="dns" image="clock" separator-hidden></ui-collection-view-list-cell>
    </ui-list-section>
  </ui-collection-view>`);

/** The search tab selected: its own screen, with the search bar and recent searches. */
export const Selected = {
  render: (args, context) => screen(html`
    <ui-tab-bar-controller selected-tab="com.apple.UIKit.Search">
      <ui-tab identifier="chats" title="Chats" image="message">${chats}</ui-tab>
      <ui-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</ui-tab>
      <ui-search-tab>${search}</ui-search-tab>
    </ui-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** Another tab selected: the search tab waits at the trailing end of the bar. */
export const InTheBar = {
  render: (args, context) => screen(html`
    <ui-tab-bar-controller selected-tab="chats">
      <ui-tab identifier="chats" title="Chats" image="message">${chats}</ui-tab>
      <ui-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</ui-tab>
      <ui-search-tab>${search}</ui-search-tab>
    </ui-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
