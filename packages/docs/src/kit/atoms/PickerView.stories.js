import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch', ground: 'plain' });

/** Wires a picker to its data, as an app does: a data source for the counts, a delegate for the titles. */
const picker = (components, selected = []) => ref((el) => {
  if (!el || el.dataSource) return;
  el.dataSource = { numberOfComponents: () => components.length, numberOfRowsInComponent: (c) => components[c].length };
  el.delegate = { titleForRow: (row, c) => components[c][row], didSelectRow: () => {} };
  selected.forEach((row, c) => el.selectRow(row, c, false));
});

const FOLDERS = ['Inbox', 'Work', 'Personal', 'Servers', 'Recipes', 'Archive'];

/**
 * `<ui-picker-view>`: UIPickerView, spinning wheels for choosing from a short, ordered set (an interval, a time, a
 * unit). For a date use `<ui-date-picker>`; for a few options shown together, a `<ui-segmented-control>`; for a long or
 * searchable list, a list screen of rows.
 *
 * It is set up from code, as in UIKit:
 *
 * | Property or method | |
 * | --- | --- |
 * | `dataSource` | `{ numberOfComponents(), numberOfRowsInComponent(component) }` |
 * | `delegate` | `{ titleForRow(row, component), didSelectRow(row, component), rowHeightForComponent?(c), widthForComponent?(c) }` |
 * | `selectRow(row, component, animated)` | turn a wheel to a row |
 * | `selectedRow(component)` | the row a wheel rests on |
 * | `reloadAllComponents()`, `reloadComponent(c)` | after the data changes |
 *
 * Event: `didSelectRow` ({ row, component }) when a wheel comes to rest on a new row (the delegate's `didSelectRow`
 * runs too).
 */
export default {
  title: 'UI Kit/Atoms/PickerView',
  tags: ['autodocs'],
};

/** One wheel: the folder a note moves to. */
export const OneComponent = {
  render: (args, context) => frame(html`<ui-picker-view ${picker([FOLDERS], [3])} aria-label="Folder"></ui-picker-view>`, context),
};

/** Two wheels: how often a backup runs. */
export const TwoComponents = {
  render: (args, context) => frame(html`<ui-picker-view ${picker([
    Array.from({ length: 24 }, (_, i) => String(i + 1)),
    ['Minutes', 'Hours', 'Days', 'Weeks'],
  ], [5, 1])} aria-label="Backup interval"></ui-picker-view>`, context),
};
