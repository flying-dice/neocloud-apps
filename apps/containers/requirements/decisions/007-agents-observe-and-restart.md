---
type: decision
decided_on: 2026-12-20
---

# Agents observe and restart, nothing more

Agents can list containers, images, volumes and networks, read logs, and start, stop and restart containers and stacks.
They never create, edit, remove, prune, pull or build anything.

## Rationale

Observing and restarting is what an agent needs to answer questions and recover a service; everything that destroys or
changes a setup stays with the person, who sees the confirmation. Carried over from the earlier stories (021, 022, 024).

## Related

- Design: [Containers API](../designs/002-containers-api.md)
- Story: [Observe as an agent](../stories/021-observe-as-an-agent.md)
- Story: [Start, stop and restart as an agent](../stories/022-control-as-an-agent.md)
- Story: [Restart a stack as an agent](../stories/024-agents-restart-a-stack.md)
