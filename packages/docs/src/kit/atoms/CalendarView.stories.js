import { html } from 'lit';
import { NCCalendarSelectionSingleDate, NCCalendarSelectionMultiDate, DateInterval } from '@neocloud/kit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), ground: 'plain', align: 'stretch', padding: 0 });
/** The month every example shows, so the docs read the same whenever they are opened. */
const DECEMBER = { year: 2026, month: 12 };

/**
 * `<nc-calendar-view>`: NCCalendarView, a month calendar the person picks days from, with dots or symbols under the
 * days that have something on them (deploys, due to-dos). Use it when the calendar is the content of a screen or
 * sheet; for a date in a form use `<nc-date-picker>`, whose compact style opens the same calendar in a popover.
 *
 * It is configured with properties, not attributes:
 *
 * | Property | |
 * | --- | --- |
 * | `selectionBehavior` | `new NCCalendarSelectionSingleDate(delegate)` (one day), `new NCCalendarSelectionMultiDate(delegate)` (several), or `null` (none, the default) |
 * | `visibleDateComponents` | the month shown, `{ year, month }` |
 * | `availableDateRange` | a `DateInterval(start, end)`: days outside it are dimmed and can't be picked |
 * | `decorationFor` | `(dateComponents) => decoration or null`: `{ kind: 'default', color?, size? }` (a dot), `{ kind: 'image', image }` (a symbol, drawn in the tint), or `{ kind: 'customView', render }` |
 *
 * Call `reloadDecorations()` when the data behind `decorationFor` changes.
 *
 * Selection is reported to the selection's delegate, as in UIKit: `dateSelection(didSelectDate)` for a single date,
 * `multiDateSelection(didSelectDate)` and `multiDateSelection2(didDeselectDate)` for several, and `canSelectDate` to
 * refuse a day. A single-date pick also fires `valueChanged` ({ date }).
 */
export default {
  title: 'NC Kit/Atoms/CalendarView',
  tags: ['autodocs'],
};

/** One day picked. */
export const SingleDate = {
  render: (args, context) => {
    const selection = new NCCalendarSelectionSingleDate({ dateSelection: (dateComponents) => { /* show that day's deploys */ } });
    selection.setSelected({ year: 2026, month: 12, day: 19 });
    return frame(html`<nc-calendar-view .selectionBehavior=${selection} .visibleDateComponents=${DECEMBER}></nc-calendar-view>`, context);
  },
};

/** Several days picked, as for an on-call rota. */
export const MultipleDates = {
  render: (args, context) => {
    const selection = new NCCalendarSelectionMultiDate({ multiDateSelection: () => {}, multiDateSelection2: () => {} });
    selection.setSelectedDates([7, 8, 14, 15, 21].map((day) => ({ year: 2026, month: 12, day })));
    return frame(html`<nc-calendar-view .selectionBehavior=${selection} .visibleDateComponents=${DECEMBER}></nc-calendar-view>`, context);
  },
};

/** Days with something on them: a dot for deploys, a coloured dot for a failure, a symbol (in the tint) for a release. */
export const Decorations = {
  render: (args, context) => {
    const deploys = new Set([3, 9, 10, 17]);
    const decorationFor = ({ day }) => day === 12 ? { kind: 'image', image: 'star.fill' }
      : day === 16 ? { kind: 'default', color: 'var(--nc-color-system-red)', size: 'large' }
      : deploys.has(day) ? { kind: 'default' } : null;
    return frame(html`<nc-calendar-view .selectionBehavior=${new NCCalendarSelectionSingleDate({ dateSelection: () => {} })}
      .visibleDateComponents=${DECEMBER} .decorationFor=${decorationFor}></nc-calendar-view>`, context);
  },
};

/** Only the days in `availableDateRange` can be picked: here, the next two weeks. */
export const AvailableRange = {
  render: (args, context) => {
    const selection = new NCCalendarSelectionSingleDate({ dateSelection: () => {} });
    selection.setSelected({ year: 2026, month: 12, day: 21 });
    return frame(html`<nc-calendar-view .selectionBehavior=${selection} .visibleDateComponents=${DECEMBER}
      .availableDateRange=${new DateInterval(new Date(2026, 11, 19), new Date(2027, 0, 2))}></nc-calendar-view>`, context);
  },
};
