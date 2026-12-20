---
type: design
---

# Processes

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/project.yml), built for iOS and iPadOS 18.6 in the
house style (`packages/shell/STYLE-GUIDE.md`) and run on the iPhone 16 Pro and iPad (7th generation) simulators, iOS
18.6. Every image here is captured from it. It replaces the Framework7-era prototype (Liquid Glass, columns of fixed
widths, a sheet of sections), which was redesigned, not copied. The implementation (`src/`, `app/`) was not read to
make or judge the design, except the API's field names, so the sample data has the shapes the web UI will be given.

What the evidence is worth: **Measured** means the simulator, XCUITest or `-selftest` showed it; **Judgement** means
reasoned and untested. One review round has been run (see [Independent review](#independent-review)).

## Discover

- **Who:** the person who runs a NeoCloud node, on an iPhone or iPad, wanting to know why the machine is slow or to stop
  a program that has hung; in light and dark, touch first, sometimes a hardware keyboard on iPad.
- **Nearest iOS 18 app:** Contacts for the list and the page (a searchable list; a card of facts in groups; actions
  last, the destructive one red, confirmed by an action sheet), and Reminders for the ⋯ menu (Sort By a submenu with
  its current choice as a subtitle). Both proven on the 18.6 simulator ([decision 001](../decisions/001-nearest-ios-app.md),
  [decision 009](../decisions/009-view-choices-are-submenus.md)).
  On iPad, iPadOS Notes' three columns (house rule 19), as Chats.
- **Docs' patterns:** Patterns/Lists and Search for the programs, Patterns/Settings app for a program's page and the
  machine (read-only values, a footer explaining a group, a destructive action red and last), Patterns/Menus for ⋯,
  Patterns/Sheets and alerts for the questions, Patterns/iPad split view for the columns.

## Define

Principles:

1. **The busiest first, at a glance.** A row says what it is and what it costs: name over PID and user, CPU over memory.
2. **Facts before the ending.** A program's page reads like a contact's card: who, what it uses, where it came from, then
   what can be done.
3. **Say why, where it happens.** Every refusal, result and failure is written where the person looked, and stays (no
   toasts, rule 18).
4. **Nothing pretends.** A reading not taken yet or not reported says so; it is never a zero.
5. **The house, unchanged.** One solid bar with small titles, search under it, ⋯ top right, places as white rows in grey
   groups, three columns on iPad.

| Success criterion | Story or requirement | Result |
| --- | --- | --- |
| Every story's state reachable by a launch argument and captured on both devices | all | **Measured:** 30 screens on each device, 0 capture problems |
| The model's rules hold (order, ties, search, units, reasons) | 001, 002, 003, 006, 007, 008, 010, 017 | **Measured:** `-selftest`, 17 of 17 PASS |
| Targets at least 44 pt | NFR | **Measured** in the spec: bar buttons 44–52 pt tall, rows 44–66 pt; the dictation button is the system's 17 by 22 pt glyph inside the 36 pt field |
| Nothing cut off at iPhone width | 014 | **Measured** by eye on all 30 iPhone captures: the only truncations are a long name in a row and a long child's name, both ending in an ellipsis, with the full name on the program's page |
| Contrast 4.5:1 text, 3:1 graphics | NFR | Not measured: the prototype uses only system colours (label, secondaryLabel, tint, red, orange) |
| 360 by 420 points window | 014 | Not run: no simulator of that size; iPad Split View and Slide Over were not tried |

## Develop

| Decision | Options | Verdict | Built |
| --- | --- | --- | --- |
| Where the endings go | last (Contacts); first (iPhone Storage); one bar item | Last, each in its own group ([decision 007](../decisions/007-endings-come-last.md)) | First and last built; bar item reasoned |
| Sort and refresh in ⋯ | inline groups (Files); submenus (Reminders' Sort By, Patterns/Menus) | Submenus, Sort By and Refresh, each with its current choice as a subtitle, Refresh Now first ([decision 009](../decisions/009-view-choices-are-submenus.md)). The first round chose inline; the UX review found it departed from Patterns/Menus unrecorded and its groups had no titles | Inline built and captured, then submenus |
| Where the machine lives | a place beside All Processes; a second tab; a header above the list | A place ([decision 008](../decisions/008-this-machine-is-a-place.md)) | Place built; others reasoned |
| Following parent or child | in place; push a page | In place ([decision 005](../decisions/005-following-opens-in-place.md)) | In place built |
| The count and refresh rate | under the list (Files' item count); a caption under the search | Under the list | Under the list built |
| Refreshing without a timer | Refresh Now in ⋯; pull to refresh | Refresh Now; pull to refresh breaks rule 15 ([decision 006](../decisions/006-how-readings-refresh.md)) | Refresh Now built |
| A failed reading | a notice row at the top of the list, with Try Again; a banner; an alert | A notice row that stays until the next good reading (rule 18) | Notice built |
| Network's two rates | trailing value; a second line | A second line: the trailing value was cut off at iPhone width (**Measured**) | Both built |
| The program's name on its page | the bar's title only; the bar's title and a header that wraps | Both: the bar cuts a long name, the header wraps it | Both built |

## The design

### iPhone, light

<img src="../prototype/screens/iphone-list.png" width="200" alt="All Processes: search under the bar, rows of name over PID and user with CPU over memory, busiest first">
<img src="../prototype/screens/iphone-process.png" width="200" alt="postgres: its name and state, CPU, memory, virtual memory, threads, user, running time and its command">
<img src="../prototype/screens/iphone-endings.png" width="200" alt="postgres scrolled down: parent, children, then Terminate and Force Terminate each with its explanation">
<img src="../prototype/screens/iphone-cannot-end.png" width="200" alt="systemd: both endings dimmed, with why under them">
<img src="../prototype/screens/iphone-machine.png" width="200" alt="This Machine: processor, load average, memory, swap, disks and network, each with its figure and a bar">
<img src="../prototype/screens/iphone-processor.png" width="200" alt="Processor: all cores and each core's load with a bar">
<img src="../prototype/screens/iphone-failed.png" width="200" alt="All Processes after a failed reading: a notice with Try Again above the last reading">
<img src="../prototype/screens/iphone-more-menu.png" width="200" alt="The ⋯ menu: Refresh Now, Sort By over CPU, Refresh over Every 2 Seconds">

### iPad, light

<img src="../prototype/screens/ipad-list.png" width="300" alt="iPad: the programs beside No Process Selected">
<img src="../prototype/screens/ipad-process.png" width="300" alt="iPad: postgres open beside the list, highlighted">
<img src="../prototype/screens/ipad-endings.png" width="300" alt="iPad: postgres's endings">
<img src="../prototype/screens/ipad-machine.png" width="300" alt="iPad: This Machine beside No Part Selected">
<img src="../prototype/screens/ipad-more-menu.png" width="300" alt="iPad: the ⋯ menu with Sort By and Refresh, each showing its current choice">

### Dark, and every state

Every state is captured in dark by the spec, on both devices: `../prototype/spec/iphone-16-pro/<screen>.png` and
`../prototype/spec/ipad-7th-generation/<screen>.png`.

| Screen | Launch | What it shows | Stories |
| --- | --- | --- | --- |
| `list` | none | All Processes, busiest first | 001 |
| `places` | tap Processes (iPhone) or Show Sidebar (iPad) | All Processes with its count, This Machine with its name | 011, 014 |
| `more-menu` | tap More | Refresh Now; Sort By over CPU; Refresh over Every 2 Seconds | 003, 004 |
| `sort-menu` | tap More, then Sort By | the four orders, CPU checked (in place on iPhone, beside on iPad) | 003 |
| `refresh-menu` | tap More, then Refresh | the four rates, Every 2 Seconds checked | 004 |
| `sort-memory` | `-sort memory` | largest first, ties by PID | 003 |
| `search` | `-search post` | four matches, "4 of 22 Processes" under them | 002 |
| `no-results` | `-search zzz` | No Results for "zzz" | 002 |
| `process` | `-process 1748` | postgres's page | 005 |
| `process-endings` | `-process 1748 -reveal` | parent, children, both endings explained | 006, 007, 008 |
| `confirm-terminate`, `confirm-force` | `-process 18442 -reveal`, tap the ending | the question, naming the program and PID | 007, 008, 017 |
| `asked`, `stopped` | `-asked`, `-stopped` | the result where it was asked; a stopped program marked Has Quit | 007, 008, 010 |
| `force-only` | `-forceOnly` | only Force Terminate, and why | 008 |
| `released` | `-released` | ending unavailable: choose it again | 009 |
| `system`, `zombie`, `too-soon`, `own` | `-process 1`, `20711`, `22010`, `388` | each reason in plain words | 010 |
| `machine` | `-place machine` | the summary | 011 |
| `part-processor`, `part-memory`, `part-about` | `-part …` | a part close up | 012 |
| `first-reading`, `first-reading-machine` | `-firstReading` | No CPU yet; Needs two readings; Not measured yet | 001, 011 |
| `loading` | `-loading` | Reading the Machine… | 001 |
| `failed` | `-failed` | the notice over the last reading; endings unavailable | 013 |
| `unreachable` | `-unreachable` | Readings Unavailable, Try Again | 013, 017 |
| `empty` | `-empty` | No Processes | 001 |

**What never changes:** the solid bar with a small centred title; search on the ground under it; ⋯ as the outermost
trailing item of the list's bar; places as white rows in grey groups; a program's page and a part's page as grouped
read-only rows.

**iPhone:** one stack that opens on All Processes; Processes (the places) is one back step away; rows carry a chevron.
**iPad:** three columns, places hidden at rest (the list's sidebar button shows them), the program or part beside the
list, its expand button at the leading edge of its bar; rows carry no chevron. There is no primary action (nothing to
add), so neither bar has one; the list's bar keeps its ⋯ (rule 20 has nothing to place).

## Verify

| Check | How | Result |
| --- | --- | --- |
| The model's rules | `-selftest` on the iPhone 16 Pro simulator | **Measured:** 17 PASS, 0 FAIL |
| Every state on both devices | `bun run spec:extract` (dark), iPhone 16 Pro and iPad (7th generation), iOS 18.6 | **Measured:** 30 screens each, 0 problems; contact sheets checked by eye |
| Light | 8 states per device captured into `screens/` and checked by eye | **Measured** |
| The ⋯ menu as Reminders' | Reminders' list ⋯ captured on the iPhone 16 Pro simulator, 18.6, beside the prototype's | **Measured:** both read "Sort By, <current>", a leading chevron and a trailing image; open in place on iPhone |
| The question is asked | XCUITest taps Terminate and Force Terminate | **Measured:** an action sheet on iPhone, a popover from the button on iPad |
| PIDs read as typed | the first capture showed "PID 20,416" (a number formatted for reading); fixed to "PID 20416" | **Measured** |
| Landscape, Dynamic Type, VoiceOver, hardware keyboard, Escape on the question | | Not tested |

## Independent review

One round by the senior UX designer (2026-12-20), given the vault, the prototype's captures and the style guide.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| Major: sort and refresh were two inline, untitled groups in ⋯, departing from Patterns/Menus (and Notes' Sort By submenu) unrecorded, while the handoff cited Patterns/Menus; "CPU" and "Never" didn't say what they chose | `spec/*/more-menu.png` of the first round | **Fixed:** Sort By and Refresh submenus, each with its current choice as a subtitle, Refresh Now first ([decision 009](../decisions/009-view-choices-are-submenus.md)); proven against Reminders on the 18.6 simulator; `more-menu`, `sort-menu` and `refresh-menu` re-captured on both devices |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| The app and its columns | `nc-app`; on iPad the kit's `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` per column | Patterns/iPad split view (as Chats) | 19 |
| Places | `nc-screen ground="grouped"`, `nc-list`, `nc-row symbol value` (count; machine name) | Patterns/Lists | 10, 11 |
| All Processes | `nc-screen ground="plain"`, `nc-search` on the ground, `nc-list` plain; each row the app's own `ProcessRow` (two lines each side, chevron on iPhone) from kit atoms, as Chats' `ChatRow` | Patterns/Lists, Search | 3, 10, 11 |
| ⋯ | `nc-bar-item image="ellipsis.circle"` with `nc-action`s: Refresh Now (`arrow.clockwise`), then two `single` submenus, "Sort By" (`arrow.up.arrow.down`) and "Refresh" (`timer`), each with its current choice as `subtitle` and checked inside, as Notes' Sort By; This Machine's ⋯ has Refresh Now and Refresh only | Patterns/Menus | 4 |
| Count and rate | the list's footer text | (Files) | |
| Failed reading | a notice row in its own section, with a bordered Try Again | (none: app's own) | 18 |
| Empty, loading, no results, unavailable | the kit's `nc-content-unavailable-view`; a spinner with "Reading the Machine…" | Patterns/Search and empty states | |
| A program's page | `nc-screen ground="grouped"`, `nc-list` sections: a header row (name wraps, PID and state), `nc-row value` read-only rows, command and executable as monospaced wrapping text with Copy, parent and children as `nc-row value accessory="chevron"` | Patterns/Settings app, Detail | 10, 11 |
| Endings | `nc-row` buttons, Force Terminate `destructive`, each `nc-section footer`; disabled together with the reason as one footer | Patterns/Settings app | |
| The question | `nc-alert-controller` as an action sheet (iPhone) or popover (iPad), title and message, the ending, Cancel | Patterns/Sheets and alerts | 18 |
| This Machine | `nc-screen ground="grouped"`, rows with a tile (`nc-row symbol tile`), figure as value, a bar under the name (app's own `PartRow`, kit progress atom) | Patterns/Settings app | 10, 11 |
| A part | grouped read-only rows, a usage row with a bar, a footer | Patterns/Settings app | |
| Expand | `nc-bar-item` leading in the item's bar, "Full Screen" / "Exit Full Screen" | Patterns/iPad split view | 19 |

Keyboard and assistive technology: the rows are list cells, read as name, PID, user, CPU and memory; the bars are named
for their part; the question's Cancel answers Escape (story 007). Pieces the shell lacks are the app's own, from kit
atoms: `ProcessRow`, `PartRow` (a row with a bar under its name), the failed-reading notice and the page's header row.

Web test ids the spec's steps use: `place-processes`, `place-machine`, `more`, `process-<pid>`, `part-<part>`,
`ending-terminate` and `ending-force-terminate` (the ending rows). The places are reached by the list's back button
(Processes) and the question's ending by its button's name, as the web build has them (`spec/screens.json`).

## Known limits and decisions needed

- On iPhone the endings are below the fold for every sample program with a command (**Measured**:
  `spec/iphone-16-pro/process.png` ends at postgres's executable). Decision 007 chose Contacts' order; the product
  owner may prefer them first.
- On iPad in portrait with the places shown, the item column is about 160 points wide and "No Process Selected" wraps a
  letter or two a line (**Measured** in `spec/ipad-7th-generation/places.png`); Chats' "No Chat Open" does the same.
  This is the split view's behaviour, not this app's.
- The capture shows the endings at the bottom of the page for programs whose page is short (the list can't scroll them
  to the top); the web's `scrollTo` step will clamp the same way.
- The web kit's submenu row (`packages/kit` menu) is named by its title and subtitle as two spans, while iOS names it
  "Sort By, CPU" (**Measured** in `spec/iphone-16-pro/more-menu.json`); and on iPad iOS opens a submenu beside the menu
  (`spec/ipad-7th-generation/sort-menu.png`) where the kit opens it in place. Both are the kit's to match; the spec's
  web steps open the submenus by their titles' text, so they don't depend on either.
- Not run: a 360 by 420 window, landscape, Dynamic Type, VoiceOver, a hardware keyboard, contrast measurement.

## Related

- Story: [See what is running](../stories/001-see-whats-running.md)
- Story: [Find a process](../stories/002-find-a-process.md)
- Story: [Sort the programs](../stories/003-sort-the-list.md)
- Story: [Choose how often to refresh](../stories/004-choose-how-often-to-refresh.md)
- Story: [Inspect a process](../stories/005-inspect-a-process.md)
- Story: [Follow a program's parent and children](../stories/006-follow-parent-and-children.md)
- Story: [Ask a program to quit](../stories/007-ask-a-program-to-quit.md)
- Story: [Force a program to stop](../stories/008-force-a-program-to-stop.md)
- Story: [End only the program I chose](../stories/009-end-only-the-program-you-chose.md)
- Story: [Understand why a program can't be ended](../stories/010-understand-why-a-program-cannot-be-ended.md)
- Story: [See how busy the machine is](../stories/011-see-how-busy-the-machine-is.md)
- Story: [See each part of the machine](../stories/012-see-each-part-of-the-machine.md)
- Story: [Keep working when a reading fails](../stories/013-keep-working-when-a-reading-fails.md)
- Story: [Use any size of window](../stories/014-use-a-narrow-window.md)
- Story: [Work within what the node reports](../stories/017-inspect-a-scoped-neocloud-node.md)
- Decision: [Nearest iOS 18 app](../decisions/001-nearest-ios-app.md)
- Decision: [Following opens in place](../decisions/005-following-opens-in-place.md)
- Decision: [How readings refresh](../decisions/006-how-readings-refresh.md)
- Decision: [The endings come last](../decisions/007-endings-come-last.md)
- Decision: [This Machine is a place](../decisions/008-this-machine-is-a-place.md)
- Decision: [The order and the refresh rate are submenus of ⋯](../decisions/009-view-choices-are-submenus.md)
