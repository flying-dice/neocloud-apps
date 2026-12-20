---
type: story
importance: "Should have"
---

# Check what I am running in

As a person unsure what the terminal is, I want to see the shell, folder, terminal type and size, so that I know what environment my commands run in.

## Acceptance criteria

- For any session the person can read the shell, the folder it started in, the terminal type, the size as columns and rows (for example "123 columns, 32 rows"), how many lines are kept, and its status.
- The status uses the same words everywhere it appears: Starting, Running, Connection away, Shell exited, Session ended, Could not start.
- The person is told that closing Terminal ends its sessions.
- Nothing there can be changed.

## Related

- Design: [Terminal](../designs/001-terminal.md)
