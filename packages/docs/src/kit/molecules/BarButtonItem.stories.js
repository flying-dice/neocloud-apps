import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { menu, action } from '@neocloud/kit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-bar-button-item>`: NCBarButtonItem, a button in a navigation bar or toolbar: a system item (add, compose, edit,
 * done…), a title, or an SF Symbol. Bar items use fixed 17 pt text and symbols, whatever the text size.
 *
 * **In an app, use `<nc-bar-item>`** in an `<nc-screen>`: it is this element, placed in the screen's bar for you
 * (`placement` trailing, leading or toolbar), with `prominent` for the Done style, `<nc-action>` children for a ⋯
 * pull-down, and a plain `click` event. Write the primary action (compose, add) first, so it is the outermost item at
 * the trailing edge. Reach for the raw element only when you assemble bars yourself: a view controller written in
 * code (`navigationItem.rightBarButtonItems = [...]`), or `slot="trailing-items"` on a raw `<nc-view-controller>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `system-item` | done, cancel, edit, save, add, compose, reply, action, organize, bookmarks, search, refresh, stop, camera, trash, play, pause, rewind, fastForward, undo, redo, close, flexibleSpace, fixedSpace |
 * | `title` | the item's text (wins over the system item's) |
 * | `image` | an SF Symbol name, shown when there is no title |
 * | `item-style` | plain (default) or done (semibold: the confirming action) |
 * | `disabled` | dimmed, doesn't respond |
 * | `selected` | drawn selected (a filled rounded rect in the tint) |
 * | `changes-selection-as-primary-action` | a tap toggles `selected` (a formatting toggle) |
 * | `width` | a fixed width in points (for `fixedSpace`, the space's width) |
 * | `is-hidden` | takes no space |
 * | `tint-color` | the item's colour (the window's tint by default) |
 *
 * Properties: `menu` (a NCMenu: with no `primaryAction` a tap shows it; with one, a long press does), `primaryAction`
 * (a NCMenuAction), `customView` (an element shown in place of the button).
 *
 * Events: `primaryActionTriggered` when tapped (with `touchDown`, `touchUpInside` and the other NCControl events), and
 * `menuActionTriggered` when an action is chosen from its menu.
 */
export default {
  title: 'NC Kit/Molecules/BarButtonItem',
  tags: ['autodocs'],
};

/** A bar's row of items, at a bar's height. */
const bar = (items) => html`<div style="display:flex;align-items:center;gap:8px;height:44px">${items}</div>`;

/** The system items most screens use. Their symbols and titles are UIKit's own. */
export const SystemItems = {
  render: (args, context) => panel(bar(html`
    <nc-bar-button-item system-item="compose" accessibility-label="New Note"></nc-bar-button-item>
    <nc-bar-button-item system-item="add" accessibility-label="New Folder"></nc-bar-button-item>
    <nc-bar-button-item system-item="trash" accessibility-label="Delete"></nc-bar-button-item>
    <nc-bar-button-item system-item="action" accessibility-label="Share"></nc-bar-button-item>
    <nc-bar-button-item system-item="edit"></nc-bar-button-item>
    <nc-bar-button-item system-item="done"></nc-bar-button-item>`), { appearance: appearanceOf(context), ground: 'plain' }),
};

/** A title item, and the same with `item-style="done"`: semibold, for the action that confirms (Save, Done). */
export const Title = {
  render: (args, context) => panel(bar(html`
    <nc-bar-button-item title="Cancel"></nc-bar-button-item>
    <nc-bar-button-item title="Save" item-style="done"></nc-bar-button-item>`), { appearance: appearanceOf(context), ground: 'plain' }),
};

/** An SF Symbol item: `image` names any bundled symbol. */
export const Image = {
  render: (args, context) => panel(bar(html`
    <nc-bar-button-item image="ellipsis.circle" accessibility-label="More"></nc-bar-button-item>
    <nc-bar-button-item image="folder" accessibility-label="Move to Folder"></nc-bar-button-item>
    <nc-bar-button-item image="pin" accessibility-label="Pin Note"></nc-bar-button-item>`), { appearance: appearanceOf(context), ground: 'plain' }),
};

/** `disabled`: there is nothing to act on yet (Done with an empty title, Delete with nothing selected). */
export const Disabled = {
  render: (args, context) => panel(bar(html`
    <nc-bar-button-item system-item="trash" disabled accessibility-label="Delete"></nc-bar-button-item>
    <nc-bar-button-item system-item="done" disabled></nc-bar-button-item>`), { appearance: appearanceOf(context), ground: 'plain' }),
};

/** `selected`, as a toggle in a toolbar draws it (a checklist or bold button that is on). */
export const Selected = {
  render: (args, context) => panel(bar(html`
    <nc-bar-button-item image="list.bullet" selected changes-selection-as-primary-action accessibility-label="Checklist"></nc-bar-button-item>
    <nc-bar-button-item image="bold" changes-selection-as-primary-action accessibility-label="Bold"></nc-bar-button-item>`), { appearance: appearanceOf(context), ground: 'plain' }),
};

const sortMenu = menu({
  title: '',
  children: [
    menu({ title: 'Sort By', options: ['singleSelection'], children: [
      action({ title: 'Date Edited', state: 'on' }),
      action({ title: 'Date Created' }),
      action({ title: 'Title' }),
    ] }),
    action({ title: 'Pin Note', image: 'pin' }),
    action({ title: 'Delete', image: 'trash', attributes: ['destructive'] }),
  ],
});

/** Opens the item's menu once it is on screen, as a tap does, so the story shows it. */
const openMenu = (item) => { if (item) setTimeout(() => item.sendActions('primaryActionTriggered'), 300); };

/**
 * A ⋯ item with a `menu` property: a tap opens it (shown open here). In an app, write `<nc-action>` children in an
 * `<nc-bar-item>` instead of building the menu in code.
 */
export const WithMenu = {
  render: (args, context) => panel(html`<div style="display:flex;justify-content:flex-end;width:370px">${bar(html`
    <nc-bar-button-item image="ellipsis.circle" accessibility-label="More" .menu=${sortMenu} ${ref(openMenu)}></nc-bar-button-item>`)}</div>`, { appearance: appearanceOf(context), ground: 'plain', height: 320 }),
};
