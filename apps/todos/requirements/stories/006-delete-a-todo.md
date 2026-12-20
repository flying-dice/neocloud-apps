---
type: story
importance: "Should have"
---

# Delete a todo

As a person using NeoCloud, I want to delete a todo I no longer need, so that my lists stay honest.

## Acceptance criteria

- Deleting a todo takes one step, from where it is listed or from the todo itself, and asks nothing first.
- The todo goes at once wherever it was listed, and closes if it was open.
- Straight after, the person can undo the deletion: the todo comes back where it was, with its notes, day and flag.
- Nothing passing appears on screen to announce the deletion.

## Open questions

- Undo on a touch screen in the web app: iOS 18 undoes by shaking the phone or with ⌘Z; a web page can offer ⌘Z but
  not shake. See the index.

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [Deleting a todo asks nothing](../decisions/005-deleting-a-todo-asks-nothing.md)
