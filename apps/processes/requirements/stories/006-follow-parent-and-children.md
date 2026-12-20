---
type: story
importance: "Should have"
---

# Follow a program's parent and children

As a person tracing where a program came from, I want to move from a program to its parent and its children, so that I
can see what started it and what it started.

## Acceptance criteria

- The person can see the program's parent, when it is running, and every child, ordered by PID.
- Following the parent or a child opens it in the program's place.
- A program with no parent (the first program on the machine) says it has none; a parent that is no longer running says
  so and can't be followed.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [Following a parent or child opens it in place](../decisions/005-following-opens-in-place.md)
