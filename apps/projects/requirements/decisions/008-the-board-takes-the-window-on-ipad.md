---
type: decision
decided_on: 2026-12-20
---

# On iPad the board takes the window, and an issue opens over it

While a project's issues are seen side by side, on an iPad the board takes the window beside the projects column
(hidden at rest, as always): the list and item columns become one, and To Do, In Progress and Done share its width. An
issue opened from the board is pushed over it, as on a phone; Back returns to the board where it was. The board's bar is
the project's: the sidebar button leading, the project's name in its colour, then ⋯ and add, add outermost. Seen one
after another (the list), the three columns stay as they are, with the issue beside the list.

## Rationale

The first design put the board in the list column (about 375 points on an iPad (7th generation) in portrait): To Do
showed, In Progress peeked about 30 points with its header cut, and Done couldn't be seen, so the device where a board
matters most couldn't show the statuses side by side (story 004, Must have). Measured after the change, on the iPad
(7th generation), iOS 18.6, portrait (810 points): three columns of 251 points each, all three headers and counts read
(`spec/ipad-7th-generation/columns.png`). The columns share the width once each gets 240 points; on narrower spaces (a
phone, a narrow iPad window) the next one still peeks and they scroll sideways inside their own space.

Options weighed:

- **The board takes the window (chosen).** iOS 18 Reminders' View as Columns fills the space beside its lists, with no
  item column: a reminder's details open over it. Projects keeps its push, as on the phone, rather than Reminders'
  details popover, so an issue reads the same on every device.
- **The expand button acts on the board.** Rejected: it would give the one button two meanings (fill the window with the
  item, or with the list), and the item column would still sit empty beside the board.
- **No Columns on iPad.** Rejected: story 004 asks for the board on every device.

What this gives up: while the board is shown on iPad, an issue isn't read beside it (story 022 keeps that for the list).
The add button sits in the board's bar, since the board is the rightmost panel (STYLE-GUIDE rules 4 and 20); an issue
pushed over the board has no add, as on a phone. Not proven on the simulator: driving iOS 18 Reminders' columns on the
iPad needed the simulator panel's access, which wasn't granted while the user was away (Judgement from iOS 18).

## Related

- Design: [Projects](../designs/001-projects.md)
- Story: [See where a project's work stands](../stories/004-see-the-board.md)
- Story: [Work on a phone or a tablet](../stories/022-use-the-fleet-workspace.md)
- Decision: [Projects follows iOS 18 Reminders](001-nearest-app-is-reminders.md)
