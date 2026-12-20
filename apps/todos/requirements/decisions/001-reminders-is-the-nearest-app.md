---
type: decision
decided_on: 2026-12-20
---

# Todos is designed after iOS 18 Reminders, in the house style

Todos follows iOS 18 Reminders wherever the house style (`packages/shell/STYLE-GUIDE.md`) doesn't decide, checked on
the iOS 18.6 simulator. Where Reminders and the house differ, the house wins: one solid bar with a small title, the add
button top right instead of a New Reminder button at the foot, the lists as white rows in grey groups instead of
tiles, no bottom toolbar, and the iPad in three columns as iPadOS Notes.

## Rationale

Reminders is the iOS 18 app with the same job (lists of things to do, gathered by day and flag) and the same parts
(smart lists, coloured lists of one's own, a checklist with a circle per item, a reminder's details). What it does was
measured on the simulator (iPhone 16 Pro, iOS 18.6), not recalled:

| Question | What iOS 18.6 Reminders does |
| --- | --- |
| Adding in a list | A new row at the foot of the list with its title field focused, an ⓘ for its details, Done in the bar; Return starts the next row |
| Adding from the overview | A New Reminder sheet: Cancel, Add; Title, Notes, Details, List |
| A list's ⋯ menu | Show List Info, Select Reminders, Sort By, Show Completed, Print, Delete List (red, last) |
| Deleting a list | An alert, `Delete list "Reminders"?`, "This will delete all reminders in this list.", Cancel then Delete in red |
| Deleting a reminder | Swipe left shows Details and Delete; Delete removes it at once, with no question and nothing on screen after |
| A row's long press | Cut, Copy; Mark as Completed, Deadline, Priority, Move To List, Delete |
| Completing | The circle fills; the reminder leaves the list a moment later (Show Completed off) |
| A reminder's day | A Date switch in its details; on, it shows the day under the label in blue and the month's days below |
| New List | A sheet: Cancel, New List, Done (off until named); the list's icon, its name, seven colours: red, orange, yellow, green, blue, purple, brown |

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [Smart lists are places like any other](007-smart-lists-are-places.md)
