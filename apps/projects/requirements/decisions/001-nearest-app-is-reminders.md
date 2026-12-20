---
type: decision
decided_on: 2026-12-20
---

# Projects follows iOS 18 Reminders, and its pages follow Notes

Projects is designed as iOS 18 Reminders is built: the projects are its lists (each with a colour and a count of what is
open), a project's issues are a list's reminders in sections by status, and the board is Reminders' View as Columns. A
project's pages are read and written as notes are in Notes and the house Notes demo, with Contacts' Edit, Cancel and Done
for changing one.

## Rationale

Reminders is the iOS 18 app nearest to a list of projects each holding tracked items: lists with colours and counts,
sections, a column view of those sections, and items opened for their details. It is installed on the iOS 18.6
simulator, so its behaviour can be checked rather than remembered. Notes isn't on the simulator, so where pages follow
Notes the evidence is the house Notes demo (`apps/notes-svelte`), not iOS. The house style decides where iOS and the
house differ: one solid bar with small titles, the add button top right, three columns on iPad (style guide rules 1, 4,
19 and 20).

## Related

- Design: [Projects](../designs/001-projects.md)
- Story: [Browse projects](../stories/001-browse-projects.md)
- Story: [See where a project's work stands](../stories/004-see-the-board.md)
