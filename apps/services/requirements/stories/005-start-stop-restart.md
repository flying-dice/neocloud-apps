---
type: story
importance: "Must have"
---

# Start, stop and restart a service

As a person managing the machine, I want to start, stop or restart a service, so that I can react without a terminal.

## Acceptance criteria

- Stopping a running, starting or paused service, or starting any other, takes one step and asks nothing first; so does restarting.
- While the operating system works on a service, the person can still tell which service it is, sees that it is changing and waiting for the operating system, and can't start another change on it.
- Once it answers, the service shows its new state and the manager's detail; no other service changes.
- A service that can't start ends Failed, and the person is told it started and stopped straight away.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Refusals are told, not passing](../decisions/003-refusals-are-told.md)
