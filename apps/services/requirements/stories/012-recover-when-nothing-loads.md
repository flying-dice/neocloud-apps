---
type: story
importance: "Must have"
---

# Recover when nothing loads

As a person opening Services, I want to know why there is nothing to show, so that I don't mistake a missing manager for a clean machine.

## Acceptance criteria

- While the first answer is awaited, the person is told Services is asking the service manager.
- A machine with no usable service manager says so with the manager's own reason; this is an answer, not an error, and nothing can be added.
- A machine that doesn't answer says the services didn't load, and the person can try again.
- A machine with a manager and no services says so, and the person can add one there and then.

## Related

- Design: [Services](../designs/001-services.md)
