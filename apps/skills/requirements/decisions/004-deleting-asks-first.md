---
type: decision
decided_on: 2026-12-20
---

# Deleting a skill or a file asks first

Deleting a skill or a file is the last item of its ⋯ menu, in red, and asks with a confirmation (an action sheet on
iPhone, a popover from ⋯ on iPad) that names it and says agents given it earlier keep their copy and that it can't be
undone.

## Rationale

Files deletes without asking because it keeps a Recently Deleted folder (measured on the iOS 18.6 simulator: the folder
went at once). Skills has no such folder: deletion is for good, so it asks, as Contacts asks before deleting a contact
and as Assistants already does. The question is anchored on ⋯ on iPad so it points at what was chosen.

## Related

- Story: [Delete a skill](../stories/007-delete-a-skill.md)
- Story: [Rename a skill or a file, and remove a file](../stories/005-edit-a-skill.md)
- Design: [Skills](../designs/001-skills.md)
