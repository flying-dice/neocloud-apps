import { html } from 'lit';
import { UIContentUnavailableConfiguration } from '@neocloud/uikit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-view-controller>`: UIViewController with its UINavigationItem, one screen. Its children are its content, which
 * scrolls under the bar; children with a `slot` go into its navigation controller's bar instead. A view controller
 * needs a `<ui-navigation-controller>` (or a tab or split view controller holding one) to show a bar.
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
 * | `search` | a `<ui-search-bar>` under the bar (navigationItem.searchController's bar) |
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
 * Properties: `navigationItem` (UINavigationItem: `rightBarButtonItems`, `searchController`, `titleMenuProvider`…),
 * `contentUnavailableConfiguration` (an empty state over the content), `toolbarItems`; methods `present(vc)` and
 * `dismiss()`. Override `viewDidLoad`, `viewWillAppear(animated)`, `viewDidAppear(animated)` as in UIKit.
 *
 * Events: `scrollEdgeChange` ({ atEdge }) and `topEdgeChange` ({ atEdge }) as the content reaches or leaves its edges.
 */
export default {
  title: 'UI Kit/Templates/ViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const stack = (content) => html`
  <ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">${content}</ui-navigation-controller>`;

const notes = html`
  <ui-collection-view list-appearance="insetGrouped" scrolls="false">
    <ui-list-section header="Pinned">
      <ui-collection-view-list-cell configuration="subtitleCell" text="Release checklist" secondary-text="Yesterday  Tag the build and write the notes" secondary-text-color="secondaryLabel" separator-hidden></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="December">
      <ui-collection-view-list-cell configuration="subtitleCell" text="Standup" secondary-text="12/12/2026  DNS answers through the native module" secondary-text-color="secondaryLabel"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell configuration="subtitleCell" text="Design review" secondary-text="10/12/2026  Compose goes in the bar" secondary-text-color="secondaryLabel" separator-hidden></ui-collection-view-list-cell>
    </ui-list-section>
  </ui-collection-view>`;

/**
 * A screen with its title, its primary action (compose) outermost at the trailing edge and a ⋯ menu beside it, on
 * the grey ground.
 */
export const Default = {
  render: (args, context) => screen(stack(html`
    <ui-view-controller title="Notes" view-background-color="systemGroupedBackground">
      <ui-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></ui-bar-button-item>
      <ui-bar-button-item slot="trailing-items" image="ellipsis.circle" accessibility-label="More"></ui-bar-button-item>
      ${notes}
    </ui-view-controller>`), { appearance: appearanceOf(context) }),
};

/**
 * A search bar in `slot="search"`, under the bar. The two custom properties set it clear of the bar on the page's
 * ground, as `<nc-screen>` does for you.
 */
export const WithSearch = {
  render: (args, context) => screen(stack(html`
    <ui-view-controller title="Notes" view-background-color="systemGroupedBackground" style="--ui-search-lift:0px;--ui-search-after:-10px">
      <ui-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></ui-bar-button-item>
      <ui-search-bar slot="search" placeholder="Search"></ui-search-bar>
      ${notes}
    </ui-view-controller>`), { appearance: appearanceOf(context) }),
};

const noNotes = (() => {
  const config = UIContentUnavailableConfiguration.empty();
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
    <ui-view-controller title="Meeting Notes" view-background-color="systemGroupedBackground" .contentUnavailableConfiguration=${noNotes}>
      <ui-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></ui-bar-button-item>
    </ui-view-controller>`), { appearance: appearanceOf(context) }),
};

/** A page of text on the white ground (`view-background-color="systemBackground"`), with Done as the confirming action. */
export const Plain = {
  render: (args, context) => screen(stack(html`
    <ui-view-controller title="Standup" view-background-color="systemBackground">
      <ui-bar-button-item slot="trailing-items" system-item="done"></ui-bar-button-item>
      <div style="padding:8px 20px;display:grid;gap:12px">
        <ui-label font="footnote" text-color="secondaryLabel" text="12 December 2026 at 09:30" text-alignment="center"></ui-label>
        <ui-label font="body" number-of-lines="0" text="DNS now answers through the native module. The board query no longer passes a nil parameter."></ui-label>
        <ui-label font="body" number-of-lines="0" text="Next: move Chats and Assistants onto the shell, so the search field sits clear of the bar."></ui-label>
      </div>
    </ui-view-controller>`), { appearance: appearanceOf(context) }),
};
