---
type: decision
decided_on: 2026-12-20
---

# The order and the refresh rate are submenus of ⋯, each showing its current choice

The ⋯ menu of All Processes holds Refresh Now, then a **Sort By** submenu (CPU, Memory, PID, Name) and a **Refresh**
submenu (Every Second, Every 2 Seconds, Every 5 Seconds, Never). Each submenu row shows its current choice as a subtitle
("Sort By" over "CPU", "Refresh" over "Every 2 Seconds") and checks it inside. This Machine's ⋯ holds Refresh Now and
Refresh only. This replaces the first design's two inline, untitled groups, taken from Files.

## Rationale

- **The house pattern.** Patterns/Menus puts choices that change the view (sort, filter) in a submenu with the current
  one checked, and the house's Notes (`packages/docs/src/patterns/notes-app.js`, `apps/notes-svelte`) has a Sort By
  submenu with its choice as a subtitle. The inline groups departed from that without saying so.
- **Each group says what it chooses.** Inline, "CPU" and "Never" were rows with no title; in a submenu they sit under
  "Sort By" and "Refresh".
- **The order and the rate show without opening anything more** (stories 003 and 004): the subtitles say which order
  and rate are in use from the ⋯ menu's first level; the rate is also written under the list.
- **iOS 18 does it this way.** Proven on the iOS 18.6 simulator (iPhone 16 Pro) on 2026-12-20, Reminders' list ⋯ menu:
  Show List Info, Select Reminders, then **Sort By** with **Manual** under it, a leading chevron and the ↑↓ image, then
  Show Completed, Print and Delete List in red. Tapped, it opens in place: Manual (checked), Deadline, Creation Date,
  Priority, Title. VoiceOver reads the row as "Sort By, Manual". The prototype matches: on iPhone the submenu opens in
  place, on iPad it opens beside the menu (both captured: `spec/*/sort-menu.png`, `spec/*/refresh-menu.png`).
- **Files was the other option** (On My iPhone, ⋯: its view choices are inline groups, the current one checked). It
  costs one tap less to change the order, but its groups are titled by what they hold (Icons, List; Name, Kind, Date…)
  in a way CPU and Never are not, and it is not the house pattern. Not followed.

## Related

- Story: [Sort the programs](../stories/003-sort-the-list.md)
- Story: [Choose how often to refresh](../stories/004-choose-how-often-to-refresh.md)
- Decision: [Nearest iOS 18 app](001-nearest-ios-app.md)
- Decision: [How readings refresh](006-how-readings-refresh.md)
- Design: [Processes](../designs/001-processes.md)
