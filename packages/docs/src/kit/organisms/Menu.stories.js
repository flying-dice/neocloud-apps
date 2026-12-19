import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { presentMenu } from '@neocloud/kit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-menu>`: a NCMenu presented as a pull-down, as a bar button or button with a `menu` shows it: a translucent
 * platter under its source, rows with a trailing symbol, gaps between groups, a leading checkmark on the chosen item of
 * a choice, destructive items in red, and submenus that open in place. A tap outside, or Esc, closes it.
 *
 * Use a pull-down for a screen's secondary commands (Mail's and Notes' ⋯ menu: select, view, sort, share, delete), so
 * the bar keeps one or two buttons. Keep the primary action (compose, add) as its own button, the outermost at the
 * trailing edge, with the ⋯ menu to its left.
 *
 * **In an app, use the shell:** an `<nc-bar-item>` with `<nc-action>` children is a pull-down; the shell builds the
 * menu and presents this element when it's tapped. Each `<nc-action>` takes `title`, `symbol`, `subtitle`, `checked`,
 * `destructive` and `disabled`, and fires `select` when chosen. An `<nc-action>` with `<nc-action>` children is a
 * submenu: add `single` for a choice of one (its row shows the chosen item under its title), or `inline` to set its items
 * into the menu itself as a group. `menu-title` on the bar item titles the menu.
 *
 * Outside the shell, build the menu with the kit's `menu({ title, options, children })` and
 * `action({ title, image, state, attributes, handler })`, and present it with `presentMenu(menu, sourceElement)`, or give it to a
 * `<nc-bar-button-item>` or `<nc-button>` as `.menu`.
 *
 * | `<nc-menu>` | |
 * | --- | --- |
 * | `menu` (property) | the NCMenu shown |
 * | `source` (property) | the element it opens from |
 * | `preferred-edge` | `top`, `bottom` or `auto` (below the source unless it's low on the screen) |
 * | `presented` | shown |
 *
 * | NCMenu option / NCMenuAction | |
 * | --- | --- |
 * | `options: ['displayInline']` | a group set into its parent menu, between gaps |
 * | `options: ['singleSelection']` | a choice of one: the chosen action has `state: 'on'` |
 * | `attributes: ['destructive']` | red |
 * | `attributes: ['disabled']` | dimmed |
 * | `attributes: ['keepsMenuPresented']` | the menu stays open when it's chosen |
 *
 * Events: `menuActionTriggered` ({ identifier, title }) when an action is chosen (the action's `handler` runs too;
 * `nc-action` fires `select`), `didDismiss` when it closes.
 */
export default {
  title: 'NC Kit/Organisms/Menu',
  tags: ['autodocs'],
};

/** A Notes folder whose ⋯ menu holds `actions`; New Note is the primary action, the outermost item. */
const folder = (actions, context, { menuTitle = '', expand } = {}) => screen(html`<nc-stack>
  <nc-screen title="Server Notes">
    <nc-bar-item system-item="compose" aria-label="New Note"></nc-bar-item>
    <nc-bar-item image="ellipsis.circle" aria-label="More" menu-title=${menuTitle} ${opensMenu(expand)}>${actions}</nc-bar-item>
    <nc-list>
      <nc-section header="Pinned">
        <nc-row text="Migration plan" subtitle="09:41  Move the DNS zone before the mail records" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section header="Today">
        <nc-row text="Backup schedule" subtitle="08:12  Nightly at 02:00, kept for 30 days" accessory="chevron"></nc-row>
        <nc-row text="Certificates to renew" subtitle="07:55  api, mail and the status page" accessory="chevron"></nc-row>
        <nc-row text="Container limits" subtitle="Yesterday  Raise the build runner to 4 GB" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>`, { appearance: appearanceOf(context) });

const opened = new WeakSet();
/**
 * Opens the ⋯ item's menu once it's on the page, as a tap does, so the story shows it; `expand` opens the submenu with
 * that title in place. (An app doesn't do this: the bar item presents its menu when it's tapped.)
 */
const opensMenu = (expand) => ref((item) => {
  if (!item || opened.has(item)) return;
  opened.add(item);
  setTimeout(() => openMenu(item, expand), 200);
});
const openMenu = async (item, expand) => {
  const app = item.closest('nc-app, nc-window');
  if (!app || !item.menu) return;
  const view = presentMenu(item.menu, item);
  if (!view) return;
  if (!expand) return;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const submenu = view.menu.children.flatMap((child) => (child.kind === 'menu' && child.displaysInline ? child.children : [child]))
    .find((child) => child.kind === 'menu' && child.title === expand);
  if (submenu) view.expanded = new Set([submenu.identifier]);
};

/** A pull-down of commands, each with its symbol. */
export const PullDown = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => folder(html`
    <nc-action title="Select Notes" symbol="checkmark.circle"></nc-action>
    <nc-action title="View as Gallery" symbol="square.grid.2x2"></nc-action>
    <nc-action title="Share Folder" symbol="square.and.arrow.up"></nc-action>
    <nc-action title="Move This Folder" symbol="folder"></nc-action>`, context),
};

/** A submenu for a choice of one (`single`): its row shows the current choice, and opened it ticks it. */
export const SubmenuWithChoice = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => folder(html`
    <nc-action title="Select Notes" symbol="checkmark.circle"></nc-action>
    <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single>
      <nc-action title="Date Edited" checked></nc-action>
      <nc-action title="Date Created"></nc-action>
      <nc-action title="Title"></nc-action>
    </nc-action>
    <nc-action title="View as Gallery" symbol="square.grid.2x2"></nc-action>`, context, { expand: 'Sort By' }),
};

/** Inline groups (`inline`), set apart by gaps; the middle one a choice of one, ticked in the menu itself. */
export const InlineGroups = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => folder(html`
    <nc-action inline>
      <nc-action title="Select Notes" symbol="checkmark.circle"></nc-action>
      <nc-action title="View as Gallery" symbol="square.grid.2x2"></nc-action>
    </nc-action>
    <nc-action inline single>
      <nc-action title="Date Edited" checked></nc-action>
      <nc-action title="Date Created"></nc-action>
      <nc-action title="Title"></nc-action>
    </nc-action>
    <nc-action inline>
      <nc-action title="Share Folder" symbol="square.and.arrow.up"></nc-action>
      <nc-action title="Add Folder" symbol="plus" disabled></nc-action>
    </nc-action>`, context, { menuTitle: 'Server Notes' }),
};

/** A destructive action, in red, in its own group at the end of the menu. */
export const Destructive = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => folder(html`
    <nc-action inline>
      <nc-action title="Share Folder" symbol="square.and.arrow.up"></nc-action>
      <nc-action title="Move This Folder" symbol="folder"></nc-action>
      <nc-action title="Rename" symbol="pencil"></nc-action>
    </nc-action>
    <nc-action inline>
      <nc-action title="Delete Folder" symbol="trash" destructive></nc-action>
    </nc-action>`, context),
};
