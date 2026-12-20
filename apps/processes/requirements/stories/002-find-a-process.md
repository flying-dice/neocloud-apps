---
type: story
importance: "Must have"
---

# Find a process

As a person looking for one program, I want to find it by its name or its PID, so that I can reach it without
scrolling through every program.

## Acceptance criteria

- Text matches a program when its name contains the text, ignoring case.
- Digits match a program when its PID starts with them.
- Clearing the search brings every program back.
- A search that matches nothing says so and repeats the text searched for; it reads differently from a machine with no
  programs.
- The matches keep the order the person chose.
- The program the person has open stays in view while a search would hide it, so what is open is never lost.

## Related

- Design: [Processes](../designs/001-processes.md)
