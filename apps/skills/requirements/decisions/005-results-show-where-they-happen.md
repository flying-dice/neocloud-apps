---
type: decision
decided_on: 2026-12-20
---

# Results show where they happen: no toasts, no banners

Copy shows nothing passing; a refused save is an alert that keeps the editor and every character; a refusal to a name or
path is one red sentence under its field; the skills not loading is the list's own message with Try Again, in place of its rows (see decision 007).

## Rationale

STYLE-GUIDE rule 18 and iOS 18 itself. The Framework7-era stories asked for a "short confirmation" after Copy and a
banner for a refused save; both are replaced. A refused save is something the person must know before going on, so it
is an alert.

## Related

- Story: [Copy a file's text](../stories/013-copy-skill-text.md)
- Story: [Recover from a failure](../stories/008-recover-from-a-failure.md)
- Decision: [A failure changes the list, not the screen](007-a-failure-changes-the-list-not-the-screen.md)
- Design: [Skills](../designs/001-skills.md)
