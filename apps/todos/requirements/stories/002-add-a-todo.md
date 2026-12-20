---
type: story
importance: "Must have"
---

# Capture a todo

As a person using NeoCloud, I want to write a todo down the moment I think of it, so that I capture it before I forget.

## Acceptance criteria

- A todo can be added from any list and gathering except Completed, and from the overview of all lists.
- Adding takes a title and nothing else; a blank title adds nothing.
- Several todos can be added one after another without starting again for each.
- A todo added in one of the person's lists goes into that list. Added in a gathering, or from the overview, it goes
  into the first list unless the person chooses another.
- A todo added in Today or Scheduled is due today; one added in Flagged is flagged, so it stays where it was added.
- A title of 500 characters is accepted; a longer one is refused, and one sentence says so.
- If adding fails, what the person typed is kept.

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [A new todo lands where it was added](../decisions/004-a-new-todo-lands-where-it-was-added.md)
