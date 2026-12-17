---
type: story
importance: "Must have"
---

# Recover from a failure

As a person using VOS, I want to know when a change did not go through and to try again, so that I never think something saved when it did not.

## Acceptance criteria

- A change the host refuses or cannot reach shows a banner with one sentence and Retry above the todos.
- Retry reloads the lists; the banner also clears when I move to another list.
- If the first load fails, the window shows "Todos Didn’t Load" with Try Again.
- What I had typed in a field is never cleared by a failure.
