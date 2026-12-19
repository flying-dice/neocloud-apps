import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), ...options });

/**
 * `<nc-segmented-control>`: NCSegmentedControl, two to five mutually exclusive choices shown together, such as how a
 * list is shown (List, Board) or which part of a screen is showing. Keep titles short and the same kind (all text or
 * all symbols). For more choices, or ones that aren't seen together, use a pop-up button (`<nc-button indicator="popup">`
 * with a menu).
 *
 * | Attribute | |
 * | --- | --- |
 * | `items` | comma-separated titles (`"List,Board"`), or set the `items` property to segments: `[{ title }, { image: 'list.bullet' }, { title, enabled: false }]` |
 * | `selected-segment-index` | the selected segment, from 0; -1 for none (the default) |
 * | `selected-segment-tint-color` | the selected segment's colour |
 * | `is-momentary` | segments don't stay selected (each tap is an action) |
 * | `apportions-segment-widths-by-content` | segments as wide as their titles, rather than equal |
 * | `disabled` | doesn't respond |
 *
 * Event: `valueChanged` ({ selectedSegmentIndex }) when the person picks a segment.
 */
export default {
  title: 'NC Kit/Atoms/SegmentedControl',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<nc-segmented-control items=${args.items} selected-segment-index=${args.selectedSegmentIndex} ?disabled=${args.disabled}
    aria-label="View"></nc-segmented-control>`, context),
  args: { items: 'List,Board,Calendar', selectedSegmentIndex: 0, disabled: false },
};

export const Default = {};

/** Full width, as under a navigation bar's title. */
export const FullWidth = {
  render: (args, context) => frame(html`<nc-segmented-control items="All,Running,Stopped" selected-segment-index="1" style="width:100%" aria-label="Filter"></nc-segmented-control>`, context, { align: 'stretch' }),
};

/** Symbols instead of titles: give the control an `aria-label`. */
export const WithSymbols = {
  render: (args, context) => frame(html`<nc-segmented-control selected-segment-index="0" aria-label="Layout"
    .items=${[{ image: 'list.bullet' }, { image: 'square.grid.2x2' }, { image: 'calendar' }]}></nc-segmented-control>`, context),
};

export const NoSelection = { args: { selectedSegmentIndex: -1 } };

/** One segment that can't be chosen right now. */
export const DisabledSegment = {
  render: (args, context) => frame(html`<nc-segmented-control selected-segment-index="0" aria-label="Range"
    .items=${[{ title: 'Day' }, { title: 'Week' }, { title: 'Month', enabled: false }]}></nc-segmented-control>`, context),
};
