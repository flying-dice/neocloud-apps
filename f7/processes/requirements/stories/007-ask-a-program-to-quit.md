---
type: story
importance: "Must have"
---

# Ask a program to quit

As a person with a program that has hung or is no longer wanted, I want to ask it to quit politely, so that it can save its work first.

## Acceptance criteria

- Terminate is offered under the inspector's header with a line that says it asks the program to quit and that it may save or ignore the request.
- Choosing Terminate asks for confirmation, naming the program; Cancel, or Escape, sends nothing.
- On confirmation exactly one request to quit is sent, and the result is stated, for example "Asked postgres to quit."
- A program that ignores the request stays running and stays listed.
- A Terminate that cannot be delivered is never turned into Force Terminate.
