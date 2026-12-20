---
type: story
importance: "Must have"
---

# Force a program to stop

As a person whose program ignores a polite request, I want to stop it at once, so that it releases the machine.

## Acceptance criteria

- Forcing a stop is offered beside asking to quit, and before choosing it the person can read that it stops the program
  at once and the program can't save its work.
- Nothing is sent until the person confirms, in a question that says the program can't save its work and it can't be
  undone; backing out sends nothing.
- On confirmation the program is stopped, and the person can read what happened where they asked, for example "Stopped
  postgres."
- On a system that can only stop a program at once, only the forced stop is offered, and the person is told why.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [End only the exact program chosen](../decisions/003-end-the-exact-program.md)
