---
type: story
importance: "Must have"
---

# Browse projects

As a person using NeoCloud, I want to see my projects and how much is still open in each, so that I can pick up where I
left off.

## Acceptance criteria

- Every project is listed in the order it was made, with its name and how many of its issues are not yet done.
- Each project has a colour of its own, so projects can be told apart at a glance; a project is never known by its
  colour alone.
- The project the person has open stays marked as open; choosing another opens it.
- With no projects, the person is told there are none and can start one in one step.
- If the open project is deleted elsewhere, the person is back among the projects that are left, not at an error.
- The list brings itself up to date when the connection to the node comes back, with nothing for the person to do.
- A name too long for the space is cut at its end on one line; it never runs over the count.

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [Projects follows iOS 18 Reminders](../decisions/001-nearest-app-is-reminders.md)
- Story: [Create a project](002-create-a-project.md)
