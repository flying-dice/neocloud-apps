---
type: story
importance: "Must have"
---

# Add an item the keychain has

As a person whose keychain already holds a password, I want it listed here without retyping it, so that I can see and
manage it.

## Acceptance criteria

- Adding a service and account with no password lists the item if the keychain holds a password for them.
- Nothing in the keychain changes when an item is listed this way.
- If the keychain holds none, the person is told: "The keychain has no password for this service and account. Type one
  to keep it."
- Before they add, the person can learn that an empty password lists an item the keychain already has.

## Related

- [Add an item](006-add-an-item.md)
