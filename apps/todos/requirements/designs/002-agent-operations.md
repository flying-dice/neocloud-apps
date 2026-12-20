---
type: design
---

# Todos for agents

The operations Todos shares with agents (stories 011–013), as a catalogue. An agent can read the person's todos, add
one and complete one. It can never restore, edit or delete a todo, or add, change or delete a list: those stay the
person's. Every change an agent makes shows in the app without the person doing anything (story 010).

## The domain

| Type | Fields |
| --- | --- |
| Todo | `id` (number), `title` (1–500 characters), `list` (the list's name), `notes` (0–2,000 characters), `due` (a day, `2026-06-09`, or null), `flagged` (true or false), `done` (true or false) |

A list is named, not numbered: the name matches in any letter case and ignores surrounding spaces.

## API proposal

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_todos` | `{}`, or `{ "list": "work" }`, or `{ "completed": true }` | `{ "todos": [{ "id": 2, "title": "Review the rollout checklist", "list": "Work", "notes": "…", "due": "2026-12-20", "flagged": false, "done": false }] }`: open todos in the order added; with `completed`, done todos, most recent first, at most 500. Changes nothing | `{ "list": "Garden" }` → "There is no list called Garden." |
| `add_todo` | `{ "title": "Book the return train", "list": "Personal", "due": "2026-12-21", "flagged": true, "notes": "" }`; only `title` is required, the list defaults to the first | `{ "id": 10, "list": "Personal" }` | blank title → "A todo needs a title."; unknown list → "There is no list called X."; a bad or impossible day → "A day is written like 2026-06-09."; a title over 500 → "A title can have at most 500 characters."; notes over 2,000 → "Notes can have at most 2,000 characters." A refused call changes nothing |
| `complete_todo` | `{ "id": 2 }` | `{ "id": 2, "title": "Review the rollout checklist", "done": true }`; an already done todo succeeds and changes nothing | unknown id → "There is no such todo." |

## Related

- Story: [List todos as an agent](../stories/011-list-todos-as-an-agent.md)
- Story: [Add a todo as an agent](../stories/012-add-a-todo-as-an-agent.md)
- Story: [Complete a todo as an agent](../stories/013-complete-a-todo-as-an-agent.md)
- Story: [Follow changes an agent makes](../stories/010-follow-agent-changes.md)
- Design: [Todos](001-todos.md)
