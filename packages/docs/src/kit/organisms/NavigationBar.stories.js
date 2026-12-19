import { html } from 'lit';
import { panel, screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-navigation-bar>`: NCNavigationBar with its navigation item: the bar at the top of a screen, with the screen's
 * title in the middle, a back button (or leading items) at the leading edge and the screen's actions at the trailing
 * edge.
 *
 * **In an app, use the shell:** every `<nc-screen>` in an `<nc-stack>` gets this bar in the house look. Its `title` is
 * the bar's title, the screen below it in the stack gives the back button, and its `<nc-bar-item>`s are the items
 * (trailing by default, `placement="leading"` for the leading edge). Write the bar yourself only outside a stack.
 *
 * The house look (see the style guide):
 *
 * - **One bar style**: a solid bar of one fixed colour (`--nc-bar-background`: #F9F9F9 light, #1C1C1E dark), not a
 *   material, with a small centred title, the same at the top of the content as when content scrolls under it. No
 *   large titles.
 * - **Actions live in the bar.** The primary action (compose, add) is the outermost item at the trailing edge; secondary
 *   actions sit to its left, with a ⋯ menu for the rest. The first trailing item is the outermost: write it first.
 * - **The search field is not part of the bar**: it sits below it on the page's ground (`<nc-search>`).
 *
 * | Attribute | |
 * | --- | --- |
 * | `title` | the screen's title, short |
 * | `back-button-title` | shows the back button, titled with the previous screen's title |
 * | `back-button-display-mode` | `default`, `generic` ("Back") or `minimal` (the chevron alone) |
 * | `hides-back-button` | hides it |
 * | `appearance` | `default` (the translucent material and its hairline), `opaque` (one colour: `--nc-bar-background`, else the system background; the house bar) or `transparent` |
 * | `scroll-edge-appearance` / `at-scroll-edge` | the appearance used while the content is at the top (transparent unless set) |
 * | `prompt` | a line of text above the bar |
 * | `prefers-large-titles` / `large-title-display-mode` | the large title (not the house look) |
 * | `item-style` | `navigator` (the default), `browser` or `editor` (title at the leading edge) |
 *
 * Slots: `leading` and `trailing` (`<nc-bar-button-item>`s; the first in each is the outermost), `title-view`,
 * `search`, `bottom`. Event: `backButtonTapped` when the back button is tapped.
 */
export default {
  title: 'NC Kit/Organisms/Navigation Bar',
  tags: ['autodocs'],
};

/** A bar at the top of a phone-width window, with a strip of the screen's grey ground below it. */
const bar = (content, context) => panel(html`${content}<div style="height:12px"></div>`,
  { appearance: appearanceOf(context), padding: 0, ground: 'grouped', align: 'stretch' });

/** A title on its own. */
export const Title = {
  render: (args, context) => bar(html`<nc-navigation-bar title="Server Notes"></nc-navigation-bar>`, context),
};

/** A pushed screen: the back button carries the previous screen's title. */
export const BackButton = {
  render: (args, context) => bar(html`<nc-navigation-bar title="Server Notes" back-button-title="Folders"></nc-navigation-bar>`, context),
};

/** Trailing items: the primary action (New Note) outermost, written first, with the ⋯ menu to its left. */
export const TrailingItems = {
  render: (args, context) => bar(html`
    <nc-navigation-bar title="Server Notes" back-button-title="Folders">
      <nc-bar-button-item slot="trailing" system-item="compose" aria-label="New Note"></nc-bar-button-item>
      <nc-bar-button-item slot="trailing" image="ellipsis.circle" aria-label="More"></nc-bar-button-item>
    </nc-navigation-bar>`, context),
};

/** A leading item instead of a back button (a root screen), and Done as the prominent trailing action. */
export const LeadingAndDone = {
  render: (args, context) => bar(html`
    <nc-navigation-bar title="Edit Folders">
      <nc-bar-button-item slot="leading" system-item="cancel"></nc-bar-button-item>
      <nc-bar-button-item slot="trailing" system-item="done" item-style="done"></nc-bar-button-item>
    </nc-navigation-bar>`, context),
};

/** The solid bar, the house look: `opaque` in one fixed colour (`--nc-bar-background`), at the top of the content as when it scrolls. */
export const Solid = {
  render: (args, context) => bar(html`
    <nc-navigation-bar title="Server Notes" appearance="opaque" scroll-edge-appearance="opaque" at-scroll-edge
      style="--nc-bar-background: light-dark(#f9f9f9, #1c1c1e)">
      <nc-bar-button-item slot="trailing" system-item="compose" aria-label="New Note"></nc-bar-button-item>
    </nc-navigation-bar>`, context),
};

/** The opaque appearance: the system background, with no translucency. */
export const Opaque = {
  render: (args, context) => bar(html`
    <nc-navigation-bar title="Server Notes" appearance="opaque">
      <nc-bar-button-item slot="trailing" system-item="compose" aria-label="New Note"></nc-bar-button-item>
    </nc-navigation-bar>`, context),
};

/** The house way: an `nc-screen` in an `nc-stack` gives its bar a title, the back button and its `nc-bar-item`s. */
export const InAScreen = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="Folders"></nc-screen>
    <nc-screen title="Server Notes">
      <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
      <nc-bar-item image="ellipsis.circle" aria-label="More">
        <nc-action title="Select Notes" symbol="checkmark.circle"></nc-action>
        <nc-action title="View as Gallery" symbol="square.grid.2x2"></nc-action>
      </nc-bar-item>
      <nc-search placeholder="Search"></nc-search>
      <nc-list>
        <nc-section header="Today">
          <nc-row text="Migration plan" subtitle="09:41  Move the DNS zone before the mail records" accessory="chevron"></nc-row>
          <nc-row text="Backup schedule" subtitle="08:12  Nightly at 02:00, kept for 30 days" accessory="chevron"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};
