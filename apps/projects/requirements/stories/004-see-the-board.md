---
type: story
importance: "Must have"
---

# See where a project's work stands

As a person working on a project, I want to see its issues by status, To Do, In Progress and Done, so that I can tell
what is next and what is moving.

## Acceptance criteria

- A project's issues are seen in three statuses, To Do, In Progress and Done, with how many are in each.
- Within a status, issues run from high priority to low, and within a priority in the order they were made.
- Each issue shows its key (WEB-12), its title, its priority and its type. Priority and type can be told without colour.
- A status with no issues says so, rather than vanishing.
- The person can see the three statuses one after another or side by side, as a board; each project remembers which.
- Side by side, all three statuses can be read at once on a tablet; on a phone the next status shows beside the first,
  so the person knows there is more.
- Opening an issue and coming back returns the person to the same place in the project.
- A title wraps for up to three lines, a long word or address included, and then ends in an ellipsis. Nothing makes the
  screen scroll or scale sideways; side by side, only the statuses scroll sideways, inside their own space.

## Related

- Design: [Projects](../designs/001-projects.md)
- Story: [Move an issue](006-move-an-issue.md)
- Decision: [On iPad the board takes the window](../decisions/008-the-board-takes-the-window-on-ipad.md)
