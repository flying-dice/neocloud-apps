---
type: story
importance: "Must have"
---

# End only the program I chose

As a person ending a program, I want to be sure that only the program I looked at is ended, so that a busy machine can
never make me stop the wrong thing.

## Acceptance criteria

- Ending reaches only the exact program that was chosen, even if its PID has since been given to another program.
- If the PID now belongs to another program, nothing is stopped and the person is told so.
- If the program has already quit, nothing is stopped and the person is told so.
- Each window has one chosen program; the node holds at most 64 chosen programs across windows and lets go of the oldest.
- Choosing another program lets go of the previous choice. If another window's choices push this window's out, ending
  becomes unavailable at once, rather than being refused afterwards.
- A chosen program the node no longer holds (for example after it restarted) stays open, ending is unavailable, and the
  person is told to choose it again.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [End only the exact program chosen](../decisions/003-end-the-exact-program.md)
