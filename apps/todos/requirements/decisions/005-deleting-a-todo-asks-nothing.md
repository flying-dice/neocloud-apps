---
type: decision
decided_on: 2026-12-20
---

# Deleting a todo asks nothing, and can be undone

Deleting a todo takes one step and asks no question, as in iOS 18 Reminders (measured: swipe, Delete, gone). The
deletion can be undone straight after with the system's Undo (⌘Z, or shaking an iPhone, which asks "Undo Delete"). No
passing message announces it: style guide rule 18, no toasts.

Deleting a list does ask, because it takes the list's todos with it (story 008).

## Rationale

The earlier design confirmed a deletion with a short-lived Undo banner, which is a toast. Reminders has none: the row
going is the result, and Undo is where it always is.

The web app can offer ⌘Z but not shake: undo on a touch screen in the web app is an open question in the index.

## Related

- Story: [Delete a todo](../stories/006-delete-a-todo.md)
