---
type: decision
decided_on: 2026-12-20
---

# On iPad with no project to show, the item panel is blank and offers New Project

When there are no projects, or they didn't load, the list column (titled Projects) says so and offers what to do (New
Project, or Try Again). The item panel beside it shows nothing but its bar, with New Project as the outermost item:
disabled when the projects didn't load. The places column stays hidden at rest, as every other time.

## Rationale

"No Issue Open: Choose an issue from the list" was untrue with no list and no project. Saying the state twice, once per
column, adds nothing, so the state is told once, where the list would be. The rightmost panel keeps the primary action
top right whether or not anything is open (STYLE-GUIDE rule 20). With no project, the primary action that applies is
New Project; the expand button is left out, since there is nothing to fill the window with.

iOS 18 Reminders on the iPad (7th generation), iOS 18.6, opens with its lists and search shown (measured). The house
keeps the places column hidden at rest (rule 19), so Projects does too, and the spec shows the places column with the
list's Show Sidebar, as a person would.

## Related

- Design: [Projects](../designs/001-projects.md)
- Story: [Create a project](../stories/002-create-a-project.md)
- Story: [Recover from a failure](../stories/015-recover-from-a-failure.md)
- Story: [Work on a phone or a tablet](../stories/022-use-the-fleet-workspace.md)
