---
type: decision
decided_on: 2026-12-20
---

# Questions before losing work follow iOS 18 Contacts

Unregistering asks with an action sheet (a popover from the row on iPad) whose destructive answer is red; leaving a touched New Service asks "Are you sure you want to discard this new service?" with Discard Changes and Keep Editing.

## Rationale

Proven on the iOS 18.6 simulator: Contacts' Delete Contact asks with an action sheet with a red Delete Contact and Cancel, and Cancel on a New Contact with a name typed asks "Are you sure you want to discard this new contact?" with a red Discard Changes and Keep Editing. Services uses the same words and placement.

## Related

- Story: [Keep or discard an unfinished registration](../stories/008-keep-or-discard-a-registration.md)
- Story: [Unregister a service](../stories/009-unregister-a-service.md)
- Design: [Services](../designs/001-services.md)
