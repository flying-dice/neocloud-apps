import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-tab>`: NCTab, one section of a `<nc-tab-bar-controller>`: its title and symbol in the tab bar (and the iPad's
 * sidebar), and its screen, the tab's first child (usually a navigation stack). The screen is built once and kept,
 * so each tab remembers where the person was.
 *
 * **In an app** use it inside `<nc-tab-bar-controller>` (the shell has no tab element yet), with an `<nc-stack>` or a
 * `<nc-navigation-controller>` as its child. Name tabs for what they hold, in a word, with a symbol that says it.
 *
 * | Attribute | |
 * | --- | --- |
 * | `identifier` | its name for `selected-tab` and `compactTabIdentifiers` |
 * | `title` | the tab's label |
 * | `image` | an SF Symbol name |
 * | `subtitle` | a second line, in the iPad sidebar |
 * | `badge-value` | a badge on the tab (a count of unread items) |
 * | `is-enabled` | `"false"` dims it and it can't be chosen |
 * | `is-hidden` | not shown |
 * | `preferred-placement` | automatic, default, optional, movable, pinned, fixed or sidebarOnly (iPad) |
 *
 * Property: `viewControllerProvider` ((tab) => element), building the tab's screen on first use instead of a child.
 * No events of its own: the tab bar controller fires `didSelectTab`.
 */
export default {
  title: 'NC Kit/Templates/Tab',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const screenOf = (title, rows) => html`
  <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
    <nc-view-controller title=${title} view-background-color="systemGroupedBackground">
      <nc-collection-view list-appearance="insetGrouped" scrolls="false"><nc-list-section>${rows}</nc-list-section></nc-collection-view>
    </nc-view-controller>
  </nc-navigation-controller>`;

const inbox = screenOf('Chats', html`
  <nc-collection-view-list-cell configuration="subtitleCell" text="Deploy assistant" secondary-text="The DNS build is ready to deploy" secondary-text-color="secondaryLabel" accessories="disclosureIndicator"></nc-collection-view-list-cell>
  <nc-collection-view-list-cell configuration="subtitleCell" text="Release notes" secondary-text="Drafted the notes for 1.4.2" secondary-text-color="secondaryLabel" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>`);
const assistants = screenOf('Assistants', html`
  <nc-collection-view-list-cell text="Claude" image="person.crop.circle" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>`);
const settings = screenOf('Settings', html`
  <nc-collection-view-list-cell configuration="valueCell" text="Account" secondary-text="Signed in" accessories="disclosureIndicator" separator-hidden></nc-collection-view-list-cell>`);

/** Tabs, each with a title, a symbol and its screen. */
export const Default = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="chats">
      <nc-tab identifier="chats" title="Chats" image="message">${inbox}</nc-tab>
      <nc-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">${settings}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** `badge-value`: how many chats are unread. */
export const Badge = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="assistants">
      <nc-tab identifier="chats" title="Chats" image="message" badge-value="2">${inbox}</nc-tab>
      <nc-tab identifier="assistants" title="Assistants" image="person.2">${assistants}</nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">${settings}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** `is-enabled="false"`: a tab that can't be chosen yet (no account to chat with). */
export const Disabled = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="settings">
      <nc-tab identifier="chats" title="Chats" image="message" is-enabled="false">${inbox}</nc-tab>
      <nc-tab identifier="assistants" title="Assistants" image="person.2" is-enabled="false">${assistants}</nc-tab>
      <nc-tab identifier="settings" title="Settings" image="gearshape">${settings}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
