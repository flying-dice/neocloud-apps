---
type: decision
decided_on: 2026-12-20
---

# The editor takes the whole window

Editing a file covers the whole window on iPhone and iPad, with Cancel and Save in its bar, Write and Preview under the
bar for Markdown, and the file's size at its foot.

## Rationale

Skill files are long, fixed-width text: the iPad's form sheet (about 540 points) would wrap most lines. Contacts' edit
form takes the window on iPhone the same way, and a covering editor means no stray tap on the list behind can leave with
unsaved changes (story 006). The size at the foot follows Files, which counts a folder's items at the foot of its
listing. Built and measured in the prototype on both simulators.

## Related

- Story: [Edit a file](../stories/011-edit-a-file.md)
- Story: [Keep or discard unsaved changes](../stories/006-keep-or-discard-changes.md)
- Design: [Skills](../designs/001-skills.md)
