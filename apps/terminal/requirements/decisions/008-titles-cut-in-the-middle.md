---
type: decision
decided_on: 2026-12-20
---

# A session's title is cut in the middle, and centred on iPad too

A shell titles its window `user@host: folder`, so every session on one host starts the same way and only the end, the folder, tells them apart. When a title doesn't fit, in the sessions list or in the session's bar, it is cut in the middle, as Files and Finder cut long names: `neocloud…dev: ~/notes`, `neocloud…dev: /var/log`. The time in a row keeps its own width and the title has the rest.

The session's title is small and centred in its bar on iPhone and iPad, beside the list and with the session filling the window (rule 1, as Chats). On iPhone the back button is a chevron alone, as Messages', so the title has the room.

## Rationale

The design review found the iPad list showing `neocloud@vos-dev:...` and `neocloud@vos-dev: /...` for two running sessions: cut at the end, the part that tells them apart was lost, on a list that is always on screen on iPad (story 013, rule 11). Proven on the iOS 18.6 simulator: iOS's own bar title cuts at the end (`neocloud@vos-dev: ~/projects/neo…`), so the bar draws the title itself, cut in the middle (`neocloud@vos-d…no/apps/terminal`).

The editor toolbar role that gives iPhone its chevron-only back button moves the title to the leading edge on iPad (it started at x 127 with the session filling the window). It applies on iPhone only, so iPad keeps the house's centred title: measured at x 453.5–676.5 in the session column 320–810, centred at 565.

## Related

- Story: [Run several sessions](../stories/013-run-several-sessions.md)
- Decision: [Sessions are listed in one window](001-sessions-listed-in-one-window.md)
- Design: [Terminal](../designs/001-terminal.md)
