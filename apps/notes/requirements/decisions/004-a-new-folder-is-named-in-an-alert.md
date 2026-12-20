---
type: decision
decided_on: 2026-12-20
---

# A new folder is named in an alert

New Folder asks for the name in an alert with one field, Cancel and Save (Save unavailable while the name is blank). A name that clashes is refused by a second alert that names the clash, and OK returns to the first with the name kept. The field takes at most 60 characters, so a longer name can't be typed.

## Rationale

The docs' pattern for a new name is the alert (Patterns › Sheets, alerts and confirmations › Name In Alert, "Notes' New Folder"). The Framework7 build's sheet with a sentence under the field is a form for one field. An alert can't show a sentence under its field, so the clash is a second alert, as Files on the iOS 18.6 simulator refuses a name already taken. Limiting the field prevents an over-long name instead of refusing it after.

## Related

- Story: [Add and delete folders](../stories/005-organise-in-folders.md)
- Design: [Notes](../designs/001-notes.md)
