import { html } from 'lit';
import { NCContentUnavailableConfiguration } from '@neocloud/kit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-view-controller>`: NCViewController with its NCNavigationItem, one screen. Its children are its content, which
 * scrolls under the bar; children with a `slot` go into its navigation controller's bar instead. A view controller
 * needs a `<nc-navigation-controller>` (or a tab or split view controller holding one) to show a bar.
 *
 * **In an app, use `<nc-screen>`** in an `<nc-stack>`: it is this element with the house's grounds
 * (`ground="grouped|plain"`), the search field set clear of the bar, `<nc-bar-item>`s that place themselves, and
 * `[autofocus]` focused as it comes on top. Use the raw element (or subclass it) when you write controllers in code as
 * in Swift: `viewDidLoad`, `navigationItem`, `contentUnavailableConfiguration`, presenting sheets and popovers.
 *
 * | Slot | |
 * | --- | --- |
 * | `trailing-items` | bar items at the trailing edge (navigationItem.rightBarButtonItems: the first is outermost) |
 * | `leading-items` | bar items at the leading edge (they replace the back button unless `left-items-supplement-back-button`) |
 * | `title-view` | a view in place of the title |
 * | `center-items` | items beside the title (iPad's editor style) |
 * | `search` | a `<nc-search-bar>` under the bar (navigationItem.searchController's bar) |
 * | `toolbar-items` | the navigation controller's bottom toolbar, when it shows one |
 *
 * | Attribute | |
 * | --- | --- |
 * | `title` | the bar's title, and the back button's under the next screen |
 * | `prompt` | a line of text above the title |
 * | `view-background-color` | the ground: systemGroupedBackground (grey) or systemBackground (white) |
 * | `back-button-title`, `back-button-display-mode` | what the next screen's back button says (default, generic, minimal) |
 * | `hides-back-button`, `left-items-supplement-back-button` | |
 * | `large-title-display-mode` | automatic, always or never (with the stack's `prefers-large-titles`) |
 * | `standard-appearance`, `scroll-edge-appearance` | this screen's bar: default, opaque or transparent |
 * | `hides-search-bar-when-scrolling` | `"false"` keeps the search bar pinned under the bar |
 * | `item-style` | navigator (default), browser or editor |
 * | `scrolls` | `scrolls="false"`: the content fills the screen and doesn't scroll (a board, an editor) |
 *
 * Properties: `navigationItem` (NCNavigationItem: `rightBarButtonItems`, `searchController`, `titleMenuProvider`…),
 * `contentUnavailableConfiguration` (an empty state over the content), `toolbarItems`; methods `present(vc)` and
 * `dismiss()`. Override `viewDidLoad`, `viewWillAppear(animated)`, `viewDidAppear(animated)` as in UIKit.
 *
 * Events: `scrollEdgeChange` ({ atEdge }) and `topEdgeChange` ({ atEdge }) as the content reaches or leaves its edges.
 */
export default {
  title: 'NC Kit/Templates/ViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (content) => html`
  <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">${content}</nc-navigation-controller>`;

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

/**
 * A screen with its title, its primary action (compose) outermost at the trailing edge and a ⋯ menu beside it, on
 * the grey ground.
 */
export const Default = {
  render: (args, context) => screen(stack(html`
    <nc-view-controller title="Notes" view-background-color="systemGroupedBackground">
      <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
      <nc-bar-button-item slot="trailing-items" image="ellipsis.circle" accessibility-label="More"></nc-bar-button-item>
      ${notes}
    </nc-view-controller>`), { appearance: appearanceOf(context) }),
};

/**
 * A search bar in `slot="search"`, under the bar. The two custom properties set it clear of the bar on the page's
 * ground, as `<nc-screen>` does for you.
 */
export const WithSearch = {
  render: (args, context) => screen(stack(html`
    <nc-view-controller title="Notes" view-background-color="systemGroupedBackground" style="--nc-search-lift:0px;--nc-search-after:-10px">
      <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
      <nc-search-bar slot="search" placeholder="Search"></nc-search-bar>
      ${notes}
    </nc-view-controller>`), { appearance: appearanceOf(context) }),
};

const noNotes = (() => {
  const config = NCContentUnavailableConfiguration.empty();
  config.image = 'text.document';
  config.text = 'No Notes';
  config.secondaryText = 'Notes you write in this folder appear here.';
  return config;
})();

/**
 * `contentUnavailableConfiguration`: an empty state over the content, set in code. The compose item stays in the bar,
 * as the way to write the first note.
 */
export const ContentUnavailable = {
  render: (args, context) => screen(stack(html`
    <nc-view-controller title="Meeting Notes" view-background-color="systemGroupedBackground" .contentUnavailableConfiguration=${noNotes}>
      <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
    </nc-view-controller>`), { appearance: appearanceOf(context) }),
};

/** A page of text on the white ground (`view-background-color="systemBackground"`), with Done as the confirming action. */
export const Plain = {
  render: (args, context) => screen(stack(html`
    <nc-view-controller title="Standup" view-background-color="systemBackground">
      <nc-bar-button-item slot="trailing-items" system-item="done"></nc-bar-button-item>
      <div style="padding:8px 20px;display:grid;gap:12px">
        <nc-label font="footnote" text-color="secondaryLabel" text="12 December 2026 at 09:30" text-alignment="center"></nc-label>
        <nc-label font="body" number-of-lines="0" text="DNS now answers through the native module. The board query no longer passes a nil parameter."></nc-label>
        <nc-label font="body" number-of-lines="0" text="Next: move Chats and Assistants onto the shell, so the search field sits clear of the bar."></nc-label>
      </div>
    </nc-view-controller>`), { appearance: appearanceOf(context) }),
};
