---
type: story
importance: "Must have"
---

# Move an issue as an agent

As an agent that has done some work, I want to change an issue's status, so that the board reflects it.

## Acceptance criteria

- move_issue takes an issue key (case-insensitive) and a status, and returns the issue.
- An unknown key fails with "There is no issue called X." and a bad status with "A status is todo, doing or done."
- Only the status changes, and the person sees the move without reloading.

## Related

- Design: [Projects API](../designs/002-projects-api.md)
