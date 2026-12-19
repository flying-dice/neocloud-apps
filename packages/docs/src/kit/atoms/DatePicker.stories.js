import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/** A fixed date, so the docs read the same whenever they are opened. */
const DUE = new Date(2026, 11, 19);

/**
 * `<ui-date-picker>`: UIDatePicker in date mode, for a date in a form (a to-do's due date, a backup's start). The
 * compact style (the default) is a capsule with the date; a tap opens the calendar in a popover, and a day tap picks
 * and closes it. The inline style shows the calendar in place. For a calendar that is the screen's content, with
 * several days or decorations, use `<ui-calendar-view>`.
 *
 * The dates are properties (Date objects), not attributes:
 *
 * | Attribute or property | |
 * | --- | --- |
 * | `preferred-date-picker-style` | `automatic` (compact, the default), `compact` or `inline` |
 * | `.date` | the picked date (today by default) |
 * | `.minimumDate`, `.maximumDate` | the earliest and latest days that can be picked |
 * | `disabled` | doesn't respond (also `is-enabled="false"`) |
 *
 * Event: `valueChanged` ({ date }) when the person picks a day.
 */
export default {
  title: 'UI Kit/Atoms/DatePicker',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<ui-date-picker preferred-date-picker-style=${args.style} .date=${DUE} ?disabled=${args.disabled}></ui-date-picker>`,
    { appearance: appearanceOf(context), align: args.style === 'inline' ? 'stretch' : 'start', ground: args.style === 'inline' ? 'plain' : 'grouped' }),
  args: { style: 'compact', disabled: false },
  argTypes: { style: { control: 'inline-radio', options: ['compact', 'inline'] } },
};

export const Compact = {};

/** The calendar in place, as in a sheet that is only for choosing a date. */
export const Inline = { args: { style: 'inline' } };

/** Only the next two weeks can be picked; days outside are dimmed and the month arrows stop at the range. */
export const WithRange = {
  render: (args, context) => panel(html`<ui-date-picker preferred-date-picker-style="inline" .date=${DUE}
    .minimumDate=${new Date(2026, 11, 15)} .maximumDate=${new Date(2026, 11, 31)}></ui-date-picker>`, { appearance: appearanceOf(context), align: 'stretch', ground: 'plain' }),
};

/** In a form, beside its label. */
export const WithLabel = {
  render: (args, context) => panel(html`<div style="display:flex;align-items:center;justify-content:space-between;width:100%">
    <ui-label text="Due"></ui-label><ui-date-picker .date=${DUE}></ui-date-picker></div>`, { appearance: appearanceOf(context), align: 'stretch' }),
};

export const Disabled = { args: { disabled: true } };
