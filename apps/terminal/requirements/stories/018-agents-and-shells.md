---
type: story
importance: "Won't have"
---

# Let agents use the terminal

As an agent working for a person, I want to open and type into a shell, so that I can run commands myself.

## Acceptance criteria

- Terminal registers no agent tools or MCP operations.
- Clients that can reach the app can use its HTTP routes. The provider scopes each session to the Terminal page that opened it.
- Requests from another browser origin cannot start, read, change or end a session. Each newly opened Terminal has its own identity.

## Related

- Design: [Terminal](../designs/001-terminal.md)
