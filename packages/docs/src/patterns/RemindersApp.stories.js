import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { NCCellAccessory } from '@neocloud/kit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * A to-do app, as iOS 18's Reminders is built and as NeoCloud builds it: the lists › a list of reminders › a reminder's
 * details. Its own patterns are **checkable rows** (a circle to complete the reminder, the rest of the row to edit
 * it), **editing in place** (a new reminder is a row with a text field) and **lists with colours**.
 *
 * | Screen | iOS 18 Reminders | NeoCloud |
 * | --- | --- | --- |
 * | **Lists** | the smart lists (Today, Scheduled, All, Completed) as tiles with counts; My Lists, each with its colour and count | two `nc-section`s of `nc-row symbol tile value accessory="chevron"`; the add button in the bar |
 * | **A list** | its name in the list's colour; reminders edge to edge on white, each with a circle; New Reminder at the foot | `nc-list appearance="plain"` on `ground="plain"`, the list's colour as the screen's `tint-color`, the add button in the bar |
 * | **Adding or editing** | the row becomes a text field, with ⓘ for the details and Done in the bar | an `nc-row` holding an `nc-text-field`; Done replaces add while it is focused |
 * | **Details** | a sheet: title and notes, Date and Time switches, Priority, List | Patterns/Sheets, alerts and confirmations › Details Sheet |
 * | **List Info** | a sheet: the list's name, its colour and symbol | a sheet with a text field and an `nc-color-well` |
 *
 * **The checkable row.** In SwiftUI you'd write
 * `HStack { Button { done.toggle() } label: { Image(systemName: done ? "largecircle.fill.circle" : "circle") }; TextField("", text: $title) }`.
 * Here the circle is the row's leading accessory, a custom view with its own action, so tapping it completes the
 * reminder and tapping the rest of the row still fires `select`:
 *
 * ```js
 * import { NCCellAccessory } from '@neocloud/kit';
 *
 * // `{@attach checkable(reminder)}` in Svelte: the row's leading circle, which completes the reminder.
 * export const checkable = (reminder) => (row) => {
 *   const circle = document.createElement('nc-image-view');
 *   circle.image = reminder.done ? 'checkmark.circle.fill' : 'circle';
 *   circle.setAttribute('tint-color', reminder.done ? 'tintColor' : 'tertiaryLabel');
 *   circle.setAttribute('point-size', '22');
 *   // Set once the row has drawn: nc-row sets its own accessories from `accessory` as it first draws.
 *   row.updateComplete.then(() => {
 *     row.accessories = [NCCellAccessory.customView(circle, { placement: 'leading', accessibilityLabel: 'Completed', actionHandler: () => toggle(reminder.id) })];
 *   });
 * };
 * ```
 *
 * A completed reminder dims and leaves the list a moment later unless Show Completed is on. Swipe actions (Details,
 * Delete) are as Patterns/Swipe actions and context menus shows them.
 *
 * **Where NeoCloud differs on purpose**: the add button is the outermost item in the bar, not a New Reminder button at
 * the foot; the list's name is a small title in the bar, not a large one in the list's colour (its colour tints the
 * circles and buttons instead); Add List is in the ⋯ menu.
 *
 * **Not yet in the shell or kit**: the smart lists' grid of tiles (they are rows here), round list icons (`tile` is
 * Settings' rounded square), the colour-swatch grid of List Info (a colour well here), the ring-and-dot completed circle
 * (`largecircle.fill.circle`) and the flag symbol, an event for the ⓘ button (it is an accessory with an
 * `actionHandler`, set as the circle is), and `accessories` on `nc-row` without waiting for its first draw.
 */
export default {
  title: 'Patterns/Reminders app',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const lists = [
  { title: 'Reminders', colour: 'systemBlue', count: 3 },
  { title: 'Releases', colour: 'systemOrange', count: 5 },
  { title: 'On Call', colour: 'systemRed', count: 1 },
];

const listsScreen = html`
  <nc-screen title="Lists" data-screen="lists">
    <nc-bar-item system-item="add" aria-label="New Reminder"></nc-bar-item>
    <nc-bar-item image="ellipsis.circle" aria-label="More">
      <nc-action title="Add List" symbol="plus.circle"></nc-action>
      <nc-action title="Edit Lists" symbol="pencil"></nc-action>
    </nc-bar-item>
    <nc-search placeholder="Search"></nc-search>
    <nc-list>
      <nc-section>
        <nc-row text="Today" symbol="calendar" tile="systemBlue" value="2" accessory="chevron"></nc-row>
        <nc-row text="Scheduled" symbol="calendar" tile="systemRed" value="4" accessory="chevron"></nc-row>
        <nc-row text="All" symbol="tray.fill" tile="systemGray" value="9" accessory="chevron"></nc-row>
        <nc-row text="Completed" symbol="checkmark" tile="systemGray" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section header="My Lists">
        ${lists.map((list) => html`<nc-row text=${list.title} symbol="list.bullet" tile=${list.colour} value=${String(list.count)} accessory="chevron"></nc-row>`)}
      </nc-section>
    </nc-list>
  </nc-screen>`;

/** The lists: the smart lists first, then the person's own, each in its colour with its count. */
export const Lists = {
  render: (args, context) => screen(html`<nc-stack>${listsScreen}</nc-stack>`, { appearance: appearanceOf(context) }),
};

/** A reminder's leading circle: it completes the reminder, and the rest of the row still opens it for editing. */
const checkable = (done, { details = false } = {}) => ref((row) => {
  if (!row || row.dataset.checkable) return;
  row.dataset.checkable = 'yes';
  const circle = document.createElement('nc-image-view');
  const draw = () => {
    circle.image = done ? 'checkmark.circle.fill' : 'circle';
    circle.setAttribute('tint-color', done ? 'tintColor' : 'tertiaryLabel');
  };
  circle.setAttribute('point-size', '22');
  draw();
  row.updateComplete.then(() => {
    row.accessories = [
      NCCellAccessory.customView(circle, { placement: 'leading', accessibilityLabel: 'Completed', actionHandler: () => { done = !done; draw(); } }),
      // The ⓘ of the row being edited opens the reminder's details (here it does nothing).
      ...(details ? [NCCellAccessory.detail({ accessibilityLabel: 'Details', actionHandler: () => {} })] : []),
    ];
  });
});

const reminders = [
  { title: 'Freeze the release branch', due: 'Today, 17:00' },
  { title: 'Write the release notes', due: 'Tomorrow' },
  { title: 'Tag 2.4.0 and deploy to vos-dev' },
];

/** Bar items of a list: add outermost, the ⋯ menu beside it. */
const listBar = html`
  <nc-bar-item system-item="add" aria-label="New Reminder"></nc-bar-item>
  <nc-bar-item image="ellipsis.circle" aria-label="More">
    <nc-action title="Show List Info" symbol="info.circle"></nc-action>
    <nc-action title="Select Reminders" symbol="checkmark.circle"></nc-action>
    <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single subtitle="Manual">
      <nc-action title="Manual" checked></nc-action>
      <nc-action title="Due Date"></nc-action>
      <nc-action title="Title"></nc-action>
    </nc-action>
    <nc-action title="Show Completed" symbol="checkmark.circle"></nc-action>
    <nc-action inline><nc-action title="Delete List" symbol="trash" destructive></nc-action></nc-action>
  </nc-bar-item>`;

/** A list: its reminders on white, each with its circle (tap one to complete it); its colour tints the screen. */
export const List = {
  render: (args, context) => screen(html`<nc-stack>
    ${listsScreen}
    <nc-screen title="Releases" ground="plain" tint-color="systemOrange" data-screen="list">
      ${listBar}
      <nc-list appearance="plain">
        <nc-section>
          ${reminders.map((r, i) => html`<nc-row text=${r.title} subtitle=${r.due ?? ''} ${checkable(i === 1)}></nc-row>`)}
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/**
 * Adding a reminder in place: a new row holding a text field, with ⓘ for its details; Done ends the editing, and Return
 * adds the next one. In SwiftUI, a `TextField` in the `List` with `.focused($focus)` and `.onSubmit`.
 */
export const Adding = {
  render: (args, context) => screen(html`<nc-stack>
    ${listsScreen}
    <nc-screen title="Releases" ground="plain" tint-color="systemOrange" data-screen="list">
      <nc-bar-item system-item="done" prominent></nc-bar-item>
      <nc-list appearance="plain">
        <nc-section>
          ${reminders.map((r, i) => html`<nc-row text=${r.title} subtitle=${r.due ?? ''} ${checkable(i === 1)}></nc-row>`)}
          <nc-row ${checkable(false, { details: true })}>
            <nc-text-field style="width:100%" placeholder="New Reminder" .text=${'Announce the release'} return-key-type="next"></nc-text-field>
          </nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** List Info, as a sheet: the list's name and its colour, Cancel and Done. */
export const ListInfo = {
  render: (args, context) => screen(html`<nc-stack>${listsScreen}</nc-stack>
    <nc-sheet detents="large" presented>
      <nc-stack>
        <nc-screen title="List Info" tint-color="systemOrange">
          <nc-bar-item system-item="cancel" placement="leading"></nc-bar-item>
          <nc-bar-item system-item="done" prominent></nc-bar-item>
          <nc-list>
            <nc-section>
              <nc-row><nc-text-field style="width:100%" .text=${'Releases'} text-alignment="center" aria-label="List Name"></nc-text-field></nc-row>
            </nc-section>
            <nc-section footer="The colour tints the list's circles and buttons, and its icon in Lists.">
              <nc-row text="Colour"><nc-color-well slot="accessory" selected-color="systemOrange" title="List Colour"></nc-color-well></nc-row>
              <nc-row text="Icon" symbol="list.bullet" value="List" accessory="chevron"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </nc-sheet>`, { appearance: appearanceOf(context) }),
};
