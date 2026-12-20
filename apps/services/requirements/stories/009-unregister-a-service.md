---
type: story
importance: "Must have"
---

# Unregister a service

As a person retiring a service, I want to remove it from the service manager, so that it no longer starts.

## Acceptance criteria

- Unregistering asks first, naming the service and saying it is removed from the service manager and no longer starts, and that the program it ran is kept.
- Cancelling is the easy answer; the destructive one is marked as such.
- Once done, the service is gone from every list, it is no longer open and the counts change.
- A refusal leaves the service in place and says why.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Questions follow iOS 18 Contacts](../decisions/006-questions-follow-contacts.md)
