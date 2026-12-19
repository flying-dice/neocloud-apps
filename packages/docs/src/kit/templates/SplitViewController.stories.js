import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-split-view-controller>`: NCSplitViewController, columns side by side on an iPad: a sidebar (`primary`), an
 * optional middle list (`supplementary`) and the content (`secondary`). Each column is usually a
 * `<nc-navigation-controller>`. **On a phone it collapses:** at compact width only one column shows, the `compact`
 * child if there is one, else the primary, so give phones their own stack in `slot="compact"`.
 *
 * **In an app** the shell has no split view yet (it is phones only so far; see the style guide's open questions). Use
 * this element for an iPad layout, with the house look inside each column (solid bars, small titles, the grey
 * sidebar ground), and an `<nc-stack>` in the `compact` slot for phones.
 *
 * | Attribute | |
 * | --- | --- |
 * | `split-style` | doubleColumn (default) or tripleColumn |
 * | `preferred-display-mode` | automatic, secondaryOnly, oneBesideSecondary, oneOverSecondary, twoBesideSecondary, twoOverSecondary, twoDisplaceSecondary |
 * | `preferred-split-behavior` | automatic, tile, overlay or displace |
 * | `primary-background-style` | sidebar (default) or none |
 * | `preferred-primary-column-width`, `preferred-supplementary-column-width` | points |
 * | `preferred-primary-column-width-fraction`, `minimum-primary-column-width`, `maximum-primary-column-width` | and the same three for the supplementary column |
 * | `display-mode-button-visibility` | automatic, never or always |
 * | `primary-edge` | leading (default) or trailing |
 * | `presents-with-gesture` | `"false"`: no swipe to show the sidebar |
 *
 * Columns are children with `slot="primary"`, `"supplementary"`, `"secondary"` or `"compact"`. Methods:
 * `showColumn(column)`, `hideColumn(column)`; `isCollapsed`, `displayMode`.
 *
 * Events: `willChangeToDisplayMode` ({ displayMode }), `didCollapse`, `didExpand`.
 */
export default {
  title: 'NC Kit/Templates/SplitViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

/** An 11-inch iPad Pro in landscape, wide enough for the columns to sit side by side. */
const IPAD = { name: 'iPad (1194 × 834)', styles: { width: '1194px', height: '834px' }, type: 'tablet' };
const ipadStory = { ...screenStory, viewport: { options: { ipad: IPAD } } };
const ipadGlobals = { viewport: { value: 'ipad', isRotated: false } };

/**
 * The app's window on an iPad: as `screen()`, with the pad idiom, so a regular-width window expands the split view.
 * (An app's `<nc-app>` takes its idiom from the device by itself.)
 */
const padScreen = (content, { appearance = 'light' } = {}) => screen(content, { appearance, idiom: 'pad', width: 1194, height: 834 });

/** A column: a navigation stack in the house look, in one of the split view's slots. */
const column = (slot, content) => html`<nc-navigation-controller slot=${slot} standard-appearance="default" scroll-edge-appearance="default">${content}</nc-navigation-controller>`;

const sidebar = html`
  <nc-view-controller title="Folders">
    <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="New Folder"></nc-bar-button-item>
    <nc-collection-view list-appearance="sidebar" scrolls="false">
      <nc-list-section header="iCloud">
        <nc-collection-view-list-cell text="Notes" image="folder" accessories="label:24"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell text="Meeting Notes" image="folder" accessories="label:8" selected></nc-collection-view-list-cell>
        <nc-collection-view-list-cell text="Recently Deleted" image="trash" accessories="label:3"></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`;

const notes = html`
  <nc-view-controller title="Meeting Notes" view-background-color="systemGroupedBackground">
    <nc-bar-button-item slot="trailing-items" system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section header="December">
        <nc-collection-view-list-cell configuration="subtitleCell" text="Standup" secondary-text="12/12/2026  DNS answers through the native module" secondary-text-color="secondaryLabel"></nc-collection-view-list-cell>
        <nc-collection-view-list-cell configuration="subtitleCell" text="Design review" secondary-text="10/12/2026  Compose goes in the bar" secondary-text-color="secondaryLabel" separator-hidden></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`;

const note = html`
  <nc-view-controller title="Standup" view-background-color="systemBackground">
    <nc-bar-button-item slot="trailing-items" system-item="action" accessibility-label="Share"></nc-bar-button-item>
    <div style="padding:8px 20px;display:grid;gap:12px;max-width:680px">
      <nc-label font="footnote" text-color="secondaryLabel" text="12 December 2026 at 09:30" text-alignment="center"></nc-label>
      <nc-label font="body" number-of-lines="0" text="DNS now answers through the native module. The board query no longer passes a nil parameter."></nc-label>
    </div>
  </nc-view-controller>`;

/** Two columns on an iPad: the folders sidebar beside the selected folder's notes. */
export const DoubleColumn = {
  parameters: ipadStory,
  globals: ipadGlobals,
  render: (args, context) => padScreen(html`
    <nc-split-view-controller preferred-display-mode="oneBesideSecondary">
      ${column('primary', sidebar)}
      ${column('secondary', notes)}
    </nc-split-view-controller>`, { appearance: appearanceOf(context) }),
};

/** Three columns on an iPad: folders, the folder's notes, and the note. */
export const TripleColumn = {
  parameters: ipadStory,
  globals: ipadGlobals,
  render: (args, context) => padScreen(html`
    <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="twoBesideSecondary">
      ${column('primary', sidebar)}
      ${column('supplementary', notes)}
      ${column('secondary', note)}
    </nc-split-view-controller>`, { appearance: appearanceOf(context) }),
};

/**
 * The same split view on a phone: compact width collapses it to its `compact` column, one stack (here the notes
 * list, with the folders under it to go back to).
 */
export const CollapsedOnPhone = {
  render: (args, context) => screen(html`
    <nc-split-view-controller preferred-display-mode="oneBesideSecondary">
      ${column('primary', sidebar)}
      ${column('secondary', notes)}
      ${column('compact', html`${sidebar}${notes}`)}
    </nc-split-view-controller>`, { appearance: appearanceOf(context) }),
};
