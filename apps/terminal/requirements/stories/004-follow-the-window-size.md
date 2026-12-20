---
type: story
importance: "Must have"
---

# Follow the window size

As a person with a resizable window or a rotating iPad, I want the shell to know how much room it has, so that full-screen programs and long lines fit.

## Acceptance criteria

- The shell is told the number of columns and rows that fit when it starts, and again within a quarter of a second of any change to the room it has: a resize, a rotation, the keyboard coming or going, or text changing size.
- The size is never below 2 columns × 2 rows or above 500 columns × 200 rows, however small or large the window is.
- The person can find out the current size in columns and rows (story 014).

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Check what I am running in](014-check-what-i-am-running-in.md)
