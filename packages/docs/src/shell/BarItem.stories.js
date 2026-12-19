import { html } from 'lit';
import { presentMenu } from '@neocloud/kit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-bar-item>`: a button in its screen's bar. The screen's primary action (compose, add) is the outermost item at the
 * trailing edge; secondary actions sit to its left. The first trailing item is the outermost, so write the primary
 * action first.
 *
 * | Attribute | |
 * | --- | --- |
 * | `system-item` | a system button: `add`, `compose`, `edit`, `done`, `cancel`, `save`, `trash`, `action`, …; `flexibleSpace` between toolbar items |
 * | `image` | an SF Symbol name, for a button of your own (`ellipsis.circle` for a ⋯ menu) |
 * | `title` | a text button (`Edit`, `Select`) |
 * | `placement` | `trailing` (the default), `leading`, or `toolbar` (only with several actions on a selection) |
 * | `prominent` | bold, for the confirming action of a sheet (Done, Save) |
 * | `disabled` | dimmed |
 * | `aria-label` | what an icon button does (`New Note`, `More`): always set it for `image` and `system-item` buttons |
 *
 * A tap fires `click`. With `<nc-action>` children it is a pull-down menu instead: a tap opens it.
 *
 * `<nc-action>`: one item of a menu. `title`, `symbol`, `subtitle`; `checked` marks the current choice; `destructive`
 * draws it in red; `disabled`. With `nc-action` children of its own it is a submenu (`single`: one of its items is
 * checked); `inline` sets its items apart by a separator, in the menu itself. Choosing it fires `select`.
 */
export default { title: 'Shell/Bar item and menus', tags: ['autodocs'], parameters: screenStory, globals: screenGlobals };

const bar = (items, context, title = 'Notes') => screen(html`<nc-stack><nc-screen title="Folders"></nc-screen><nc-screen title=${title}>${items}</nc-screen></nc-stack>`, { appearance: appearanceOf(context) });

/** The primary action outermost, a ⋯ menu beside it. */
export const PrimaryAndMenu = { render: (args, context) => bar(html`
  <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
  <nc-bar-item image="ellipsis.circle" aria-label="More"><nc-action title="Select Notes" symbol="checkmark.circle"></nc-action></nc-bar-item>`, context) };

/** A sheet's or an editor's bar: Cancel leading, Done trailing and prominent. */
export const CancelAndDone = { render: (args, context) => bar(html`
  <nc-bar-item system-item="cancel" placement="leading"></nc-bar-item>
  <nc-bar-item system-item="done" prominent></nc-bar-item>`, context, 'Edit Folder') };

/** The menu, open: a submenu with the current choice checked, an inline group, a destructive action at the end. */
export const Menu = {
  render: (args, context) => bar(html`
    <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
    <nc-bar-item image="ellipsis.circle" aria-label="More">
      <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single subtitle="Date Edited">
        <nc-action title="Date Edited" checked></nc-action>
        <nc-action title="Title"></nc-action>
      </nc-action>
      <nc-action inline><nc-action title="View as Gallery" symbol="square.grid.2x2"></nc-action></nc-action>
      <nc-action inline><nc-action title="Delete Folder" symbol="trash" destructive></nc-action></nc-action>
    </nc-bar-item>`, context),
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const item = [...canvasElement.querySelectorAll('nc-bar-item[aria-label=More]')].at(-1);
    if (item?.menu) presentMenu(item.menu, item);
  },
};
