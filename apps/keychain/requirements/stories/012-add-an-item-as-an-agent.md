---
type: story
importance: "Must have"
---

# Add an item as an agent

As an agent that was given a credential to keep, I want to store it in the person's keychain, so that they have it
without typing it.

## Acceptance criteria

- Adding takes a service, an account and a password of 1 to 4,000 characters; service and account are at most 200.
- The answer repeats the service and account as given, never the password.
- The item appears for a person who has Keychain open, without them reopening it, and they can show its password there.
- An item that is already listed, or a password the keychain already holds, is refused with a sentence telling the agent
  what to do ("Ask the person to add it in Keychain."); limits and blank fields are refused with the same sentences the
  person reads; nothing is overwritten.
- An agent can't read a password, delete an item, or list an item the keychain already holds without its password.

## Related

- [List items as an agent](011-list-items-as-an-agent.md)
