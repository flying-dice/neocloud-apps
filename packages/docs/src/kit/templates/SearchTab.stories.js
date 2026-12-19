import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-search-tab>`: NCSearchTab, the tab that searches the whole app, as iOS 18 gives it: titled "Search" with a
 * magnifying glass, identified `com.apple.UIKit.Search` (the system's identifier). Write it last, so it sits at the
 * trailing end of the tab bar; in the iPad's floating bar it shows as its symbol alone. Its first child is its screen:
 * a navigation stack whose screen has a search bar.
 *
 * **In an app** add one to a `<nc-tab-bar-controller>` when search spans every tab (Chats and Assistants together).
 * Search inside one list belongs on that list's screen instead: `<nc-search>` in its `<nc-screen>`.
 *
 * Attributes: as `<nc-tab>` (`badge-value`, `is-enabled`, `is-hidden`…); its `title`, `image` and `identifier` are
 * set for you. Select it with `selected-tab="com.apple.UIKit.Search"`. Property: `viewControllerProvider`.
 */
export default {
  title: 'NC Kit/Templates/SearchTab',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (title, content) => html`
  <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
    <nc-view-controller title=${title} view-background-color="systemGroupedBackground" style="--nc-search-lift:0px;--nc-search-after:-10px">${content}</nc-view-controller>
  </nc-navigation-controller>`;

const chats = stack('Chats', html`
  <nc-collection-view list-appearance="insetGrouped" scrolls="false"><nc-list-section>
    <nc-collection-view-list-cell text="Deploy assistant" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
  </nc-list-section></nc-collection-view>`);
const assistants = stack('Assistants', html`
  <nc-collection-view list-appearance="insetGrouped" scrolls="false"><nc-list-section>
    <nc-collection-view-list-cell text="Claude" image="person.crop.circle" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
  </nc-list-section></nc-collection-view>`);
const search = stack('Search', html`
  <nc-search-bar slot="search" placeholder="Chats and Assistants"></nc-search-bar>
  <nc-collection-view list-appearance="insetGrouped" scrolls="false">
    <nc-list-section header="Recent">
      <nc-collection-view-list-cell text="release notes" image="clock"></nc-collection-view-list-cell>
      <nc-collection-view-list-cell text="dns" image="clock" separator-hidden></nc-collection-view-list-cell>
    </nc-list-section>
  </nc-collection-view>`);

/** The search tab selected: its own screen, with the search bar and recent searches. */
export const Selected = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="com.apple.UIKit.Search">
      <nc-tab identifier="chats" title="Chats" image="message">${chats}</nc-tab>
      <nc-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</nc-tab>
      <nc-search-tab>${search}</nc-search-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** Another tab selected: the search tab waits at the trailing end of the bar. */
export const InTheBar = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="chats">
      <nc-tab identifier="chats" title="Chats" image="message">${chats}</nc-tab>
      <nc-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</nc-tab>
      <nc-search-tab>${search}</nc-search-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
