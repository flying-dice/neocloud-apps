---
type: story
importance: "Must have"
---

# Set notes, a due day and a flag

As a person using VOS, I want to add notes, a due day and a flag to a todo, so that it shows up when it matters.

## Acceptance criteria

- The details show Notes, Due, Flagged and the todo's list. The list is shown, not changed.
- Notes of up to 2,000 characters are kept at once; longer notes are refused with one sentence.
- Due opens a sheet with Today, Tomorrow and Next Week, a month of days and Clear Date. Save keeps the chosen day; Cancel keeps nothing.
- A due day is a calendar day with no time, shown as Today, Tomorrow, Yesterday or a date like 9 Jun 2026.
- An open todo whose day has passed shows its day in red and semibold in the list and the details.
- Flagging adds the todo to Flagged; clearing the flag while in Flagged closes its details.
- Changing the day so the todo leaves the open list closes its details.
