---
type: story
importance: "Must have"
---

# Understand why a program can't be ended

As a person who can't end a program, I want to be told why, so that I know whether to wait, choose again or ask someone.

## Acceptance criteria

- When ending is unavailable, neither way of ending can be started, and the reason is given with them.
- A program that quits while it is open stays open, marked as having quit, with "That program has quit."
- A system program says it belongs to a user with more rights, and to ask an administrator.
- A program that has only just started says Processes can't yet tell it apart from another program, and to choose it
  again in a moment.
- A program that has exited but not been cleared by the program that started it (a zombie) says only its parent can
  clear it, and its parent can be followed.
- The program Processes runs inside says Processes can't stop it.
- Each reason is one or two plain sentences, and none shows a code.

## Related

- Design: [Processes](../designs/001-processes.md)
