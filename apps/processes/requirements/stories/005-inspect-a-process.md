---
type: story
importance: "Must have"
---

# Inspect a process

As a person who has found a suspicious program, I want to see everything about it, so that I know what it is before I
end it.

## Acceptance criteria

- For the open program the person can read its state, user, processor use, memory, virtual memory, threads, running
  time, full command and executable.
- The person can copy the full command and the executable's path.
- With no program open, the person is told to choose one to see its details and end it.
- The details update with each reading without losing the open program.
- A system program that can't be ended can still be inspected in full.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [Nearest iOS 18 app](../decisions/001-nearest-ios-app.md)
