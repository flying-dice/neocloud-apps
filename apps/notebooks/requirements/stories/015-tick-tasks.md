---
type: story
importance: "Could have"
---

# Tick tasks while reading

As a person keeping notes on VOS, I want to tick a task in a note while reading it, so that I don't have to switch to writing.

## Acceptance criteria

- While reading, each `- [ ]` and `- [x]` item can be ticked or unticked in one step, and the change is saved.
- Tasks inside code blocks are text, not tasks.
- Assistive technology reads each task's words and whether it is done.
- When the save fails, the task keeps its old state and the person is told why.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
