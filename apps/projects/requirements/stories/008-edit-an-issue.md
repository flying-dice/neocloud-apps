---
type: story
importance: "Must have"
---

# Edit an issue

As a person refining an issue, I want to change its title, status, type, priority and description, so that it says what
I mean.

## Acceptance criteria

- The title, status, type, priority and description can each be changed. A status is To Do, In Progress or Done; a type
  is Task, Bug or Story; a priority is Low, Medium or High.
- Each change is kept as soon as it is made; there is nothing else to save. A blank title goes back to the one before.
- Only what changed is written, and the issue's last-updated time, which the person can see, moves only when something
  changed.
- A title stops at 200 characters and a description at 5,000.
- The key names the issue throughout, and never changes.
- A long title or description wraps in full, a long word or address included; it is never cut or scrolled sideways.

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [An issue is kept as it is changed](../decisions/005-when-changes-are-kept.md)
