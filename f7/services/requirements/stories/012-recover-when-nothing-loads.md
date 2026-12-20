---
type: story
importance: "Must have"
---

# Recover when nothing loads

As a person opening Services, I want to know why the list is empty, so that I do not mistake a missing manager for a clean machine.

## Acceptance criteria

- While the first answer is awaited the list says “Asking the service manager”.
- A machine with no usable service manager shows “No Service Manager” with the reason; this is an answer, not an error, and the plus button is disabled.
- A host that does not answer shows “Services Didn’t Load” with Try Again.
- A machine with a manager and no services shows “No Services” with Add Service….
