---
type: decision
decided_on: 2026-12-20
---

# Changes to a todo are kept at once

A todo's title, notes, day and flag are kept as the person changes them. There is no Save, Done or Cancel for a todo.
Making or renaming a list does ask for confirmation, because a list's name has rules that can refuse it.

## Rationale

Reminders keeps edits made in a list's rows at once. Its details sheet has Cancel and Done, but in Todos the details are
a page beside the list (on iPad, the third column), where Cancel and Done would mean nothing once the person moves to
another todo. Keeping changes at once makes a page that can be left at any time safe.

## Related

- Story: [Reword a todo](../stories/004-rename-a-todo.md)
- Story: [Add notes, a day and a flag](../stories/005-set-notes-due-and-flag.md)
- Decision: [A todo's details are a page](008-details-are-a-page.md)
