---
type: decision
decided_on: 2026-12-20
---

# A refused title or name says why under its field

When a todo's title or a list's name is refused (blank, too long, a list name already used), one sentence says why,
directly under the field, in red at footnote size, inside the field's own row. The action that would keep it (Done
while adding, Add in New Todo, Done in New List and List Info) is off while the sentence shows, so nothing typed is lost
and nothing refused is kept. In Details, where changes are kept at once (decision 002), a blank title is not kept: the
title from before comes back and the sentence stays under it until the title is changed.

| Where | Sentence | What turns off | Spec id |
| --- | --- | --- | --- |
| Adding in place (story 002) | A title can have at most 500 characters. | Done; Return adds nothing | `adding-refused` |
| New Todo sheet (story 002) | A title can have at most 500 characters. | Add | (as `new-todo`) |
| Details' Title (story 004) | A todo needs a title. / A title can have at most 500 characters. | nothing to turn off: the old title is kept | `details-title-refused` |
| Details' Notes (story 005) | Notes can have at most 2,000 characters. | nothing: the notes before are kept | |
| New List, List Info (stories 007, 015) | There's already a list called Work. / A list name can have at most 60 characters. | Done | `new-list-refused` |

## Rationale

Style guide rule 18: show the result where it happened, and no toasts. An alert would interrupt typing for something
the person can fix in place, and a group's footer sits below every row of the group (in Details, under the notes, far
from the title the stories ask it to be beside). The sentence inside the row stays beside the field however long the
group is, and reads the same in the plain checklist (where the adding row is a row like any other, with no footer)
and in the grouped sheets and Details. Judgement: iOS 18 Reminders refuses none of these (it takes any title and any
list name), so there is no iOS 18 screen to copy; the house has no rule for it yet, so it is proposed to the user
(design, Known limits 7).

## Related

- Story: [Capture a todo](../stories/002-add-a-todo.md)
- Story: [Reword a todo](../stories/004-rename-a-todo.md)
- Story: [Start a list](../stories/007-add-a-list.md)
- Story: [Rename a list or change its colour](../stories/015-change-a-list.md)
- Design: [Todos](../designs/001-todos.md)
