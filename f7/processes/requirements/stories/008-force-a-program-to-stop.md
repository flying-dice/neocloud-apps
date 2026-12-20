---
type: story
importance: "Must have"
---

# Force a program to stop

As a person whose program ignores a polite request, I want to stop it at once, so that it releases the machine.

## Acceptance criteria

- Force Terminate is offered next to Terminate, with a line that says it stops the program at once and it cannot save.
- Choosing Force Terminate asks for confirmation that says the program cannot save its work and the action cannot be undone; Cancel sends nothing.
- On confirmation the program is stopped and the result is stated, for example "Stopped postgres."
- On a system that can only stop a program at once, only Force Terminate is offered and the line says so.
