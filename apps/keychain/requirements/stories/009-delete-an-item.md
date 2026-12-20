---
type: story
importance: "Must have"
---

# Delete an item

As a person retiring a login, I want to delete an item and its password, so that the node no longer keeps it.

## Acceptance criteria

- Deleting asks first, naming the service and saying the password of that account is deleted from this node's keychain
  for every app that uses it. Cancelling deletes nothing.
- Confirming removes the item from the keychain and the list, forgets any password shown, and leaves the person on the
  list.
- While the keychain answers, the person can tell the delete is under way and can't start it again.
- A refused delete keeps the item and says why, next to the item.

## Related

- [Know when the keychain is waiting](013-know-when-the-keychain-is-waiting.md)
- Decision: [Delete asks first, as iOS 18 Passwords](../decisions/005-delete-asks-first.md)
