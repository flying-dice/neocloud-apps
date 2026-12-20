---
type: decision
decided_on: 2026-12-20
---

# Delete asks first, as iOS 18 Passwords

Delete Item opens an action sheet (a popover at the row on iPad) titled with the service, saying the password of that
account is deleted from this node's keychain for every app that uses it, with Delete Item in red and Cancel.

## Rationale

Measured on iOS 18.6: Passwords' Delete asks in an action sheet with a message and "Delete Password"; Contacts' Delete
Contact asks in an action sheet too. Keychain deletes at once and for every app (there is no Recently Deleted), so the
sheet names the service and says so (story 009).

## Related

- Story: [Delete an item](../stories/009-delete-an-item.md)
- Decision: [Keychain is designed after iOS 18 Passwords](001-nearest-ios-app-is-passwords.md)
