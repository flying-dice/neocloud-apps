---
type: story
importance: "Must have"
---

# Know whether this node can keep passwords

As a person opening Keychain on a NeoCloud node, I want to know whether the node can reach a credential store, and why
not when it can't, so that I don't try to keep a password where it can't be kept.

## Acceptance criteria

- While Keychain checks, the person can tell it is opening the keychain, from the first moment the window shows.
- A node with no usable credential store says so, with the node's own reason, as an answer rather than an error; it
  offers nothing that needs the store, and shows no item, count or password.
- A check that fails (the node didn't answer, or answered something Keychain can't read) says so and lets the person
  check again in one step; a check under way can't be started twice.
- Keychain works at every window size from 320 points wide, in light and dark, by touch and by keyboard.

## Related

- [Recover from a failure](010-recover-from-a-failure.md)
- Decision: [Results show where they happen](../decisions/004-results-where-they-happen.md)
