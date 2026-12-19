/**
 * NCCalendarView selection behaviours and decorations (NCCalendarView.h, UICalendarSelection.h), without the DOM.
 */
import type { DateComponents } from './calendar.js';

export const dcKey = (c: DateComponents) => `${c.year}-${c.month}-${c.day}`;
export const dcFromDate = (d: Date): DateComponents => ({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
export const dateFromDC = (c: DateComponents) => new Date(c.year ?? 1970, (c.month ?? 1) - 1, c.day ?? 1);

/** NCCalendarView.Decoration: a dot (default, optionally coloured), a symbol image, or a custom view. */
export type NCCalendarViewDecoration =
  | { kind: 'default'; color?: string; size?: 'small' | 'medium' | 'large' }
  | { kind: 'image'; image: string; color?: string; size?: 'small' | 'medium' | 'large' }
  | { kind: 'customView'; render: () => HTMLElement };

export interface NCCalendarSelectionSingleDateDelegate { dateSelection(didSelectDate: DateComponents | null): void; canSelectDate?(date: DateComponents | null): boolean }
export interface NCCalendarSelectionMultiDateDelegate {
  multiDateSelection(didSelectDate: DateComponents): void;
  multiDateSelection2?(didDeselectDate: DateComponents): void;
  canSelectDate?(date: DateComponents): boolean;
  canDeselectDate?(date: DateComponents): boolean;
}

/** NCCalendarSelectionSingleDate: at most one selected date; tapping the selected date does not deselect it. */
export class NCCalendarSelectionSingleDate {
  selectedDate: DateComponents | null = null;
  delegate: NCCalendarSelectionSingleDateDelegate | null;
  constructor(delegate: NCCalendarSelectionSingleDateDelegate | null = null) { this.delegate = delegate; }
  setSelected(date: DateComponents | null) { this.selectedDate = date; }
  /** A tap on `date`: returns whether the selection changed. */
  tap(date: DateComponents): boolean {
    if (this.delegate?.canSelectDate && !this.delegate.canSelectDate(date)) return false;
    if (this.selectedDate && dcKey(this.selectedDate) === dcKey(date)) return false;
    this.selectedDate = date;
    this.delegate?.dateSelection(date);
    return true;
  }
}

/** NCCalendarSelectionMultiDate: several selected dates; tapping a selected date deselects it. */
export class NCCalendarSelectionMultiDate {
  #selected = new Map<string, DateComponents>();
  delegate: NCCalendarSelectionMultiDateDelegate | null;
  constructor(delegate: NCCalendarSelectionMultiDateDelegate | null = null) { this.delegate = delegate; }
  get selectedDates(): DateComponents[] { return [...this.#selected.values()]; }
  setSelectedDates(dates: DateComponents[]) { this.#selected = new Map(dates.map((d) => [dcKey(d), d])); }
  isSelected(date: DateComponents) { return this.#selected.has(dcKey(date)); }
  tap(date: DateComponents): boolean {
    const k = dcKey(date);
    if (this.#selected.has(k)) {
      if (this.delegate?.canDeselectDate && !this.delegate.canDeselectDate(date)) return false;
      this.#selected.delete(k);
      this.delegate?.multiDateSelection2?.(date);
    } else {
      if (this.delegate?.canSelectDate && !this.delegate.canSelectDate(date)) return false;
      this.#selected.set(k, date);
      this.delegate?.multiDateSelection(date);
    }
    return true;
  }
}

/** NCCalendarView.availableDateRange: a closed range of dates; dates outside it cannot be shown or selected. */
export class DateInterval {
  constructor(readonly start: Date, readonly end: Date) {}
  contains(d: Date) { return d >= this.start && d <= this.end; }
}
