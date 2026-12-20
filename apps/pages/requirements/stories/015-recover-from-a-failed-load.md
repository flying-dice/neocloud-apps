---
type: story
importance: "Should have"
---

# Recover from a failed load

As a person using VOS, I want to be told when Pages cannot load, so that I can try again.

## Acceptance criteria

- When the host does not answer, the list says "Pages Didn't Load" with a reason and Try Again.
- Try Again loads again and shows the sites if the host answers.
- Docker being unreachable is not a failed load: the sites are shown and a warning explains (see Docker unreachable).
