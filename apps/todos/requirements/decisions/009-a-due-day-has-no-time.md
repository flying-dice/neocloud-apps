---
type: decision
decided_on: 2026-12-20
---

# A due day is a day, with no time

A todo is due on a calendar day, never at a time. Reminders' Time, Location, Repeat and Priority are not offered.

## Rationale

The backend keeps a day (`2026-06-09`) and agents write one. A time would need reminders that fire, which NeoCloud
doesn't send.

## Related

- Story: [Add notes, a day and a flag](../stories/005-set-notes-due-and-flag.md)
