---
type: story
importance: "Won't have"
---

# Keep Processes out of the agent tool catalog

This is a constraint the product keeps, not a feature to build, so it is marked Won't have.

As an owner of this machine, I want process management to stay outside the registered agent tools, so that Processes
does not give agents a way to inspect or end programs.

## Acceptance criteria

- Processes registers no agent tool or agent operation for listing, inspecting or ending programs.
- Anything that can reach the app's own requests can read what the window reads, and the node still decides which
  programs are visible and which may be ended. Ending a program always needs an explicit confirmation from the app.

## Related

- Decision: [No agent operations](../decisions/004-no-agent-operations.md)
