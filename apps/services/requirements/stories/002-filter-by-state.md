---
type: story
importance: "Must have"
---

# Narrow the list by state

As a person looking for a problem, I want to see only the running, stopped or failed services, or only those that start automatically, so that I can go straight to the ones that matter.

## Acceptance criteria

- The person can narrow to All Services, Running, Stopped, Failed or Start Automatically, and sees beside each how many services it holds; each count matches what it shows.
- Running includes services that are starting. Paused, stopping and unknown services appear under All Services only.
- Start Automatically holds only services that report they start automatically; one that doesn't report it is not counted.
- Narrowing closes the open service if it isn't among those left.
- With nothing in it, the narrowed list says so in words about that state ("No service has failed.").

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [The open service stays listed after a change](../decisions/004-open-service-stays-listed.md)
