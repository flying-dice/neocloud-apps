---
type: story
importance: "Must have"
---

# Ask a program to quit

As a person with a program that has hung or is no longer wanted, I want to ask it to quit politely, so that it can save
its work first.

## Acceptance criteria

- Before asking, the person can read that the program is asked to quit and may save its work or ignore the request.
- Nothing is sent until the person confirms, in a question that names the program; backing out (Cancel, or Escape on a
  keyboard) sends nothing.
- On confirmation exactly one request to quit is sent, and the person can read what happened where they asked, for
  example "Asked postgres to quit."
- A program that ignores the request stays running and stays listed.
- A request that can't be delivered is never turned into a forced stop.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [End only the exact program chosen](../decisions/003-end-the-exact-program.md)
