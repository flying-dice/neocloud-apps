---
type: story
importance: "Should have"
---

# Give another app a password it needs

As a person whose agents and chats sign in to other services, I want the apps I allow to take a password from the
keychain, so that I keep each password once, here, instead of in every app.

## Acceptance criteria

- Only the apps this node allows (Agents and Chats) can ask for a password, by service and account; any other app is
  refused.
- An allowed app gets the password, or one sentence saying the item isn't there or the keychain can't be reached.
- An allowed app can list services and accounts, never passwords, and can't add, change or delete an item.
- Asking changes nothing in the keychain.

## Related

- [List items as an agent](011-list-items-as-an-agent.md)
