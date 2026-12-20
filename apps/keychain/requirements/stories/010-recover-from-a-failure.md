---
type: story
importance: "Must have"
---

# Recover from a failure

As a person using NeoCloud, I want to know why something didn't work and what to do next, so that I am never left with
a blank window or a lost entry.

## Acceptance criteria

- When the items can't be loaded because the node didn't answer, the person is told so and can try again in one step.
- When a single request doesn't get through (showing, adding or deleting), the person is told so beside what they
  asked for and can try that again, without losing what is on screen.
- A refusal (the item is here already, the keychain is locked, the password is gone) is told beside what it is about,
  in one sentence with a next step.
- After any failure, nothing the person typed is lost.

## Related

- [Know whether this node can keep passwords](014-check-keychain-availability.md)
- Decision: [Results show where they happen](../decisions/004-results-where-they-happen.md)
