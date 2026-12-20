---
type: story
importance: "Must have"
---

# Add notes, a day and a flag

As a person using NeoCloud, I want to add notes, a due day and a flag to a todo, so that it shows up when it matters
and carries what I need to do it.

## Acceptance criteria

- A todo's notes, day, flag and list can be seen together; the list is shown, not changed.
- Notes of up to 2,000 characters are kept as they are written; longer notes are refused, and one sentence says so.
- A day can be given, changed and cleared. Choosing it shows the days of the month, starting on the todo's day, or on
  today if it has none.
- A day is a calendar day with no time, shown as Today, Tomorrow, Yesterday or a date like 9 Jun 2026.
- An open todo whose day has passed shows its day in red wherever it appears.
- A flagged todo shows its flag wherever it is listed, and is in Flagged.
- If a change takes the todo out of the list the person is looking at (clearing its flag in Flagged, moving its day out
  of Today), the todo closes.

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [Changes are kept at once](../decisions/002-changes-are-kept-at-once.md)
- Decision: [A due day has no time](../decisions/009-a-due-day-has-no-time.md)
