---
type: story
importance: "Must have"
---

# See agents' changes arrive

As a person with a project open, I want to see what an agent changed without reloading, so that I never work from stale
information.

## Acceptance criteria

- When an agent adds or moves an issue, or writes a page, an open project shows the change within about a second, with
  nothing for the person to do.
- A page the person is editing is never overwritten. They are told an agent changed it, and keeping their own version
  replaces the agent's.
- An issue or a page the person has open that is deleted elsewhere closes, and the person is back in its project.

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [The person's version of a page wins, once they are told](../decisions/006-the-person-wins.md)
- Story: [Write a page as an agent](020-write-a-page-as-an-agent.md)
