---
type: decision
decided_on: 2026-12-20
---

# Typing stops at a limit instead of being refused

Where a name, key, title or text has a length limit, the person can't type past it: the field stops there. Nothing typed
is refused after the fact for being too long.

## Rationale

A refusal after typing ("A title is at most 200 characters.") costs the person their text or a correction; stopping at
the limit prevents the mistake (prevent, don't patch). Rules that can't be prevented by stopping, such as a key's form or
a key already in use, are still told in one sentence before the person can go on. Agents still get the sentences, since
they don't type into a field.

## Related

- Story: [Create a project](../stories/002-create-a-project.md)
- Story: [Add an issue](../stories/005-add-an-issue.md)
- Story: [Edit an issue](../stories/008-edit-an-issue.md)
- Story: [Read and write a page](../stories/011-write-a-page.md)
