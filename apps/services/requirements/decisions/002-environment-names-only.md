---
type: decision
decided_on: 2026-12-20
---

# Environment values are never shown

Services shows the names of a service's environment variables and never their values, to the person and to agents alike.

## Rationale

Environment variables commonly carry passwords, tokens and keys (`AWS_SECRET_ACCESS_KEY`, `METRICS_TOKEN`). Showing them on a page anyone at the screen can read, or to an agent, would leak them. The names are enough to tell what a service expects. The page says why the values are missing, so their absence doesn't look like a fault. This carries forward what the app already did.

## Related

- Story: [Read a service](../stories/004-read-a-service.md)
- Story: [List services as an agent](../stories/013-list-services-as-an-agent.md)
- Design: [Services](../designs/001-services.md)
