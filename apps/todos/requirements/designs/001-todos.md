---
type: design
---

# Todos

## How it was designed

The design is the SwiftUI prototype in [`requirements/prototype`](../prototype/), built for iPhone and iPad on iOS 18.6
in the NeoCloud house style (`packages/shell/STYLE-GUIDE.md`) and the developer docs' Reminders pattern
(`packages/docs/src/patterns/RemindersApp.stories.js`). Every image here is captured from it on the simulator. It
replaces the earlier Liquid Glass prototypes, which were redesigned, not copied.

The nearest iOS 18 app is **Reminders**. What Reminders does was measured on the iOS 18.6 simulator (iPhone 16 Pro),
driving it with a UI test, and is recorded in [decision 001](../decisions/001-reminders-is-the-nearest-app.md).

Evidence is labelled **Measured** (a test, the spec extractor or the simulator showed it), or **Judgement** (reasoned,
untested). No independent review has been made yet (see [Independent review](#independent-review)).

## Discover

- **Who**: one person and the agents working for them, sharing one set of todos (index). On iPhone, iPad and a desktop
  browser; touch and keyboard; light and dark.
- **Stories**: 001–010, 014 and 015 have screens; 011–013 are operations for agents ([Todos for agents](002-agent-operations.md)).
- **Nearest iOS 18 app**: Reminders (smart lists, coloured lists, a checklist with a circle per item, a reminder's
  details, New List with seven colours).
- **Docs patterns**: Patterns/Reminders app (lists, a list, adding in place, List Info), Patterns/iPad split view,
  Patterns/Swipe actions and context menus, Patterns/Sheets and alerts, Patterns/Search and empty states.

## Define

Principles:

1. **Capture in a moment.** One tap and the keyboard is up; Return takes the next todo.
2. **One step to finish.** The circle completes; the same circle restores.
3. **Places, list, item**: the house's three columns, the same as Chats.
4. **Nothing passing on screen**: results show where they happen; questions and failures are alerts.
5. **Reminders where the house is silent.**

| Success criterion | Story / requirement | Result |
| --- | --- | --- |
| The circle is at least 44 × 44 pt | 003 | **Measured**: 44 × 44 (spec, `Complete …` buttons) |
| Each story's rules hold | 001–008, 014, 015 | **Measured**: `-selftest` prints 32 PASS, 0 FAIL |
| The flows work by touch | 002–008 | **Measured**: a UI test drove 10 flows on the iPhone, all pass (below) |
| Text 4.5:1, controls 3:1, light and dark | index | **Measured** (computed from the system colours): see [Verify](#verify); some list colours fail in light |
| New things open ready to type | rule 16 | **Measured**: adding, New Todo and New List open with the keyboard up (spec `keyboard`) |
| Search 10 pt under the bar | rule 3 | **Measured**: bar ends at 100.3, field starts at 110.3 (iPhone `lists`) |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| Smart lists | Reminders' grid of tiles (built in no shell element); rows like My Lists | **Rows** (decision 007; rules 10, 11, 19). Reasoned, not built. |
| Adding | A New Todo sheet everywhere; a row in place (Reminders, docs pattern) | **In place in a list** (built); **a sheet from the overview** (built; Reminders' New Reminder sheet, measured), as only there is no list open |
| Where + sits | Foot of the list (Reminders); the bar | **The bar**, outermost (rule 4); on iPad top right of the todo's panel (rule 20) |
| Details | A sheet with Cancel and Done (Reminders); a page | **A page**, the iPad's third column (decision 008, rule 19); kept at once (decision 002) |
| Due day | Today/Tomorrow/Next Week shortcuts in a sheet (earlier design); Reminders' Date switch with the month below | **Reminders' switch and calendar** (measured on 18.6), named "Due Date" |
| Deleting a todo | Ask first; a toast with Undo (earlier design); at once, Undo by ⌘Z or shake (Reminders) | **At once, system Undo** (decision 005; rule 18). Web touch undo is open (index) |
| A failed change | A banner with Retry (earlier design); an alert | **An alert**, "Change Not Saved", OK and Try Again (decision 006; rule 18) |
| The circle's colour | Reminders' tertiary grey (1.7:1 light); secondary grey | **Secondary** (3.4:1 light, 6.4:1 dark) to meet 3:1 for a control |
| List colours | Reminders' seven, in its order; the earlier seven in turn | **Seven, offered in turn** (story 007) |
| Choosing the colour | The docs' `nc-color-well` (Patterns/Reminders app › List Info); a swatch grid of six and one (the earlier design: brown alone on a second row) | **Seven swatches in one row**, 44 pt each. A colour well opens the full picker and can't keep the choice to story 007's seven. The swatch row is not in the shell or kit: built app-locally from kit atoms and **proposed** as a pattern for the user to decide ([Known limits](#known-limits-and-decisions-needed) 6). Measured: on iPhone the seven sit at x 30.7 to 371.3 (49.4 pt apart); on iPad (sheet) 155 to 655 |
| The list's icon in New List and List Info | Reminders' round icon (88 pt); the list's own rounded-square tile | **The tile**, at 58 pt (the kit's `iconTile`, as Settings' header card, kit pattern `HeaderCard`): one shape per list, the same as its row in Lists and Details' List row. Reminders' round icon would need a part the shell and kit don't have |
| A refused title or name | An alert; a sentence in the group's footer; a sentence under the field | **One sentence under the field, in red, footnote** (decision 010), inside the field's row; the confirming action (Done, Add) is off while it shows |
| iPad sidebar button | The system's; the list's own | **The list's own** at the leading edge of the list's bar: the system's would also appear in the todo's bar once the list is hidden, beside the expand arrows (rule 19). Measured: with the system's, the expanded todo's bar held both |
| iPad expand arrows | Always in the todo's bar; only with a todo open | **Only with a todo open**, as Chats (its iPad `list` and `failed` show compose alone until a chat is open): expanding "No Todo Open" would fill the window with an empty state (rule 19). A todo closed while expanded (completed, deleted, unflagged in Flagged) gives the list back. Measured: the iPad spec has "Full Screen" in `details`, `details-calendar`, `details-title-refused` and `expanded` only |
| The first group under search | The list's default (35 pt); close under it | **16 pt** below the field, as Reminders' first tiles sit (Judgement, matched by eye on 18.6) |

## The design

<img src="../prototype/screens/iphone-today.png" width="180" alt="Today: two todos, one overdue and flagged"> <img src="../prototype/screens/iphone-lists.png" width="180" alt="The overview: five smart lists and My Lists"> <img src="../prototype/screens/iphone-list.png" width="180" alt="The Work list"> <img src="../prototype/screens/iphone-details-calendar.png" width="180" alt="A todo's details with its day's calendar">

<img src="../prototype/screens/iphone-today-dark.png" width="180" alt="Today, dark"> <img src="../prototype/screens/iphone-lists-dark.png" width="180" alt="The overview, dark"> <img src="../prototype/screens/iphone-list-dark.png" width="180" alt="Work, dark"> <img src="../prototype/screens/iphone-details-calendar-dark.png" width="180" alt="Details, dark">

<img src="../prototype/screens/ipad-landscape-lists.png" width="380" alt="iPad landscape: Lists, Today and a todo's details"> <img src="../prototype/screens/ipad-landscape-dark.png" width="380" alt="iPad landscape, dark: Work beside a todo">

### Screens

| Screen | What it holds | Bar |
| --- | --- | --- |
| **Lists** (the overview) | Grey ground. Search on the page under the bar. Today, Scheduled, All, Flagged, Completed: tile, name, count, chevron. My Lists: each list's tile in its colour | Title "Lists"; ⋯ (Add List); + New Todo outermost (iPhone) |
| **A list or gathering** | White ground, a checklist edge to edge; the bar ends cleanly, with no hairline above the first todo (rule 2), and a divider under each todo from its title's edge. Each todo: circle (44 pt), title, a grey line (day, red once passed; the list's name in a gathering; the start of its notes), a flag. Swipe left: Delete, Flag. Long press: Mark as Completed, Flag, Delete | Back "Lists"; the title in the place's colour; ⋯ (Show List Info, Delete List) in one's own lists; + in the place's colour, outermost (none in Completed) |
| **Adding** | A new row at the foot: empty circle and a "New Todo" field, focused. Return adds and starts the next; Return on an empty row, or Done, ends. Over 500 characters: "A title can have at most 500 characters." under the field, in red, inside the row; Return adds nothing and Done is off, so nothing typed is lost | Done replaces + (iPhone: list's bar; iPad: the todo's bar) |
| **Details** | Grouped. Title and Notes; Due Date (switch; the day under it, red once passed; tapping it shows the month) and Flag; List (shown, not changed); Delete Todo (red). A title left blank comes back as it was, with "A todo needs a title." under it in red, inside the Title row; one over 500 characters isn't kept, with "A title can have at most 500 characters." in the same place | "Details"; back to the list (iPhone); expand arrows leading and + trailing (iPad) |
| **New Todo** (sheet, iPhone overview) | Title (focused), Notes; List (the first list to start with) | Cancel; "New Todo"; Add (off until there is a title) |
| **New List / List Info** (sheet) | The list's tile (58 pt, rounded square) in its colour, its name (focused when new), and under it, when refused, one red sentence ("There's already a list called Work.", "A list name can have at most 60 characters."); the seven swatches in one row | Cancel; title; Done (off until named and allowed) |
| **Delete List** (alert) | `Delete list "Work"?` "This will delete all todos in this list." | Cancel, Delete (red) |
| **Change Not Saved** (alert) | One sentence naming what didn't save | OK, Try Again |
| **Empty states** | "No Todos" (Tap + to add a todo.); "No Completed Todos"; "No Lists" with Add List; "Todos Didn't Load" with Try Again; "No Todo Open" (iPad); search: "No Results for …" | |

What never changes: the solid bar, small titles, the primary action outermost at the top right, the circle's place and
size, the grey line's order (day · list · notes).

### iPhone and iPad

- **iPhone** (and any window too narrow for two columns): one stack, Lists › a list › a todo. Opens on Today, Lists one
  step back (decision 003). Spec device: iPhone 16 Pro (402 × 874 pt). The smallest supported width is 375 pt
  (Judgement: not run on a 375-pt device).
- **iPad**: three columns as iPadOS Notes (rule 19). At rest Lists is hidden and the list sits beside the todo; the
  sidebar button at the leading edge of the list's bar shows Lists; the expand arrows at the leading edge of the todo's
  bar (shown only with a todo open, as Chats) hide the list, and show the collapse arrows. + is top right of the todo's panel, with or without a todo open
  (rule 20); the list's bar keeps ⋯. Spec device: iPad (7th generation), 810 × 1080 pt.

### States

| State | Launch argument | Spec id | Baselines (`prototype/screens/`) |
| --- | --- | --- | --- |
| Today (start) | — | `today` | iphone-today, -dark; ipad-today, -dark |
| The overview | `-overview` (iPhone); `-sidebar` (iPad) | `lists` | iphone-lists, -dark; ipad-lists, -dark; ipad-landscape-lists, -dark |
| One's own list | `-place 2` | `list` | iphone-list, -dark |
| Its ⋯ menu | `-place 2`, tap More | `more-menu` | spec only |
| Scheduled | `-place scheduled` | `scheduled` | iphone-scheduled |
| Completed | `-place completed` | `completed` | iphone-completed; ipad-completed, -dark |
| An empty list | `-place 4` | `empty` | iphone-empty |
| Details | `-place 2 -todo 2` | `details` | iphone-details; ipad-details, -dark; ipad-landscape, -dark |
| Details with the month | `… -calendar` | `details-calendar` | iphone-details-calendar, -dark; ipad-details-calendar, -dark |
| Details, a blank title refused | `-place 2 -todo 2 -titlerefused` | `details-title-refused` | iphone-details-title-refused |
| The todo full screen (iPad) | `-place 2 -todo 2`, tap Full Screen | `expanded` | spec only |
| Adding in place | `-place 2 -adding` | `adding` | iphone-adding; ipad-adding, -dark |
| Adding, a title over 500 refused | `-place 2 -adding -draft <501 characters>` | `adding-refused` | iphone-adding-refused |
| Search | `-query the` | `search` | iphone-search |
| New Todo | `-overview -newtodo` | `new-todo` (iPhone) | iphone-new-todo |
| New List | `-overview -newlist` | `new-list` | iphone-new-list, -dark; ipad-new-list, -dark |
| New List, a name already used | `-overview -newlist -name work` | `new-list-refused` | iphone-new-list-refused |
| List Info | `-place 2 -listinfo 2` | `list-info` | iphone-list-info |
| Delete List | `-place 2 -deletelist 2` | `delete-list` | iphone-delete-list; ipad-delete-list, -dark |
| A refused change | `-place 3 -refused` | `refused` | iphone-refused |
| Didn't load | `-failed` | `failed` | iphone-failed; ipad-failed, -dark |
| No lists | `-nolists` | `no-lists` | iphone-no-lists; ipad-no-lists, -dark |

Every spec id also has a dark screenshot per device in `prototype/spec/<device>/`.

## Verify

**Model** (Measured): `-selftest` runs 32 checks across stories 001–008, 014 and 015: all PASS.

**Flows on the iPhone 16 Pro, iOS 18.6** (Measured, a UI test driving real taps and typing). Run before the fix round that moved the refusal sentences under their fields, put the list's tile in the sheets and hid the iPad's expand arrows with no todo open; not re-run since. Those three are measured by the spec instead (`adding-refused`, `details-title-refused`, `new-list-refused`; "Full Screen" only in the open-todo screens):

| Flow | Result |
| --- | --- |
| 003 Tapping a circle completes the todo, which leaves the list | PASS |
| 002 + opens a focused row; Return adds and keeps the field; Done ends; both todos are there | PASS (3 checks) |
| 006 Swipe left, Delete: gone at once, no alert | PASS |
| 005 Clearing the flag of a todo open from Flagged closes its details | PASS |
| 004 Clearing the title and leaving it brings the title from before back, with "A todo needs a title." | PASS (after a fix: it first restored the last letter left) |
| 007 "work" is refused with "There's already a list called Work." and Done off; "Garden" adds and opens it | PASS (2 checks) |
| 008 Delete List, Delete: All shows, the list's todos gone | PASS |

**Contrast** (Measured: computed from iOS's system colours on the bar, `#F9F9F9` light and `#1C1C1E` dark, and the
rows' white and black):

| Element | Light | Dark | Needs |
| --- | --- | --- | --- |
| Secondary text (the grey line) | 3.44 | 6.36 | 4.5 (fails in light, as iOS's own secondary label) |
| Overdue day (red) | 3.55 | 6.16 | 4.5 (fails in light) |
| Empty circle (secondary label) | 3.44 | 6.36 | 3 |
| Title in its colour: blue / purple / red / brown | 3.82 / 3.92 / 3.37 / 3.33 | 4.66 / 4.83 / 4.99 / 5.53 | 4.5 (fail in light) |
| Title in its colour: orange / green / yellow | 2.09 / 2.11 / 1.44 | 8.28 / 8.42 / 12.05 | 4.5 (fail in light) |
| Flag (orange) | 2.20 | 10.22 | 3 (fails in light) |

Not tested: Dynamic Type, VoiceOver end to end, a hardware keyboard (⌘Z undo, Tab order), shake to undo (the simulator
can't be shaken from a test), iPad split screen and Slide Over, a 375-pt-wide phone.

## Independent review

Not done: this stage ran unattended, without an agent able to spawn a separate reviewer. It should be done before the
build, with the vault, the prototype and the style guide, and without `src/` or `app/`.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| — | — | Open: review pending |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| The app and columns | `nc-app`; the kit's `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` per column, the phone's in `compact` | Patterns/iPad split view | 13, 14, 19 |
| Lists | `nc-screen ground="grouped" title="Lists"`; `nc-search`; `nc-list` with two `nc-section`s of `nc-row symbol tile value accessory="chevron"` (`data-testid="smart-<id>"`, `"list-<id>"`) | Patterns/Reminders app › Lists | 3, 10, 11; the first group 16 pt under the field (design overrides the shell's header spacing) |
| Its bar | `nc-bar-item image="ellipsis.circle"` (`lists-more`) with `nc-action` Add List; `nc-bar-item system-item="add"` New Todo first (outermost), iPhone only (`new-todo`) | | 4, 20 |
| A list | `nc-screen ground="plain" tint-color="<colour>"`; `nc-list appearance="plain"`; `nc-row text subtitle` with the leading circle as an `NCCellAccessory.customView` (`complete-<id>`, named "Complete …"/"Restore …"); the flag as a trailing accessory; rows `todo-<id>` | Patterns/Reminders app › A list; Swipe actions and context menus | 10, 11 |
| Its bar | ⋯ (`more`): Show List Info, then Delete List (destructive, own section, only with more than one list); + (`new-todo`), tinted | Reminders app › listBar | 4 |
| Adding | An `nc-row` holding an `nc-text-field` placeholder "New Todo", `[autofocus]`, return key "next"; Done (`system-item="done"`) replaces +, `enabled=false` while the title is over 500 | Reminders app › Adding | 16, 17 |
| A refused title or name | Under the field in its own row: an `nc-label` `text-color="systemRed"`, footnote, one sentence (decision 010); the sheet's or bar's Done/Add off. No house pattern names this yet (Known limits 7) | | 18 |
| Details | `nc-screen ground="grouped" title="Details"`; text fields for Title and Notes; `nc-row` with an `nc-switch` for Due Date (`due-date` on the label, which shows the calendar) and Flag; a calendar (see shared needs); a List row with `value`; a destructive row Delete Todo | Patterns/Detail pages | 10, 11 |
| iPad todo bar | Expand: `nc-bar-item placement="leading"` "Full Screen"/"Exit Full Screen", only while a todo is open (as Chats); + New Todo trailing | Patterns/iPad split view | 19, 20 |
| Sheets | `nc-sheet` with an `nc-stack`: Cancel leading, Add/Done prominent trailing, disabled until valid. New List and List Info: a card row with the list's tile (`iconTile('list.bullet', colour, 58)`, as the kit's `HeaderCard`) over the name's `nc-text-field` (centred) and its refusal sentence; then **the swatch row, app-local** (seven buttons, 44 pt, a ring on the chosen one; Known limits 6) | Reminders app › List Info (differs: swatches, not a colour well); Sheets and alerts | 16 |
| Alerts | `nc-alert-controller`: Delete List (Cancel, Delete destructive); Change Not Saved (OK, Try Again) | Sheets and alerts | 18 |
| Empty states | `nc-content-unavailable-view` | Search and empty states | |

Keyboard and assistive technology: every circle is a button named "Complete <title>" ("Restore <title>" in Completed);
the flag is an image named "Flagged"; Return adds the next todo; Escape or Done ends adding; ⌘Z undoes a deletion.

## Known limits and decisions needed

1. **Contrast in light.** Seven of the measured colours fail 4.5:1 for text in light (above), from iOS's own system
   colours, which Reminders also uses. Decide: keep the system colours (as iOS 18), or darken list titles and the grey
   line in light (for example, tint only the + and circles, and keep the title in the label colour).
2. **Undo on a touch screen in the web app** (story 006, decision 005): ⌘Z only; no shake. Decide whether a touch-only
   person needs another way.
3. **iPad portrait with Lists shown**: the three columns share 810 pt, and the todo's column narrows to about 200 pt
   ("No Todo Open" wraps). Chats lays out the same way. iPadOS Notes overlays its folders instead; not settled in the
   style guide.
4. **The flag symbol** (`flag.fill`) isn't among the kit's bundled symbols: the web app draws its own until the kit has
   it.
5. **Story 015** (List Info) needs a backend route to rename a list and change its colour.
6. **Pattern proposal: a colour-swatch row** (for the user to decide; not added to the guidance). *Need*: story 007
   limits a list to seven colours; the docs' Reminders pattern uses `nc-color-well`, which opens the full picker and
   can't keep the choice to seven. *Proposal*: a row of up to seven round swatches, 44 pt targets, the chosen one ringed
   in the secondary label colour, each a button named by its colour and marked selected; in its own group under the
   name in New List and List Info. Built by a new kit element (for example `nc-color-swatches` with `colors` and
   `selected-color`, firing `valueChanged`), written into Patterns/Reminders app › List Info in place of the colour well.
   Until the user decides, Todos builds it app-locally from kit buttons. *Other option*: the colour well, with story
   007 changed to any colour.
7. **Pattern proposal: a refused field's sentence** (for the user to decide). The house has no rule for where a field
   says why its value is refused. Todos puts one red footnote sentence under the field, inside its row, and turns the
   confirming action off (decision 010). Proposed home: STYLE-GUIDE rule 18 (feedback) or Patterns/Sheets and alerts.
8. **The large round list icon is not used.** Reminders' New List shows a round icon; the shell and kit have no round
   icon, and the list's row is a rounded-square tile, so the sheet shows the same tile, larger (the kit's `iconTile`).
   No proposal needed unless the user wants Reminders' round icon.

## Related

- Story: [See what needs doing](../stories/001-browse-todos.md)
- Story: [Capture a todo](../stories/002-add-a-todo.md)
- Story: [Tick a todo off, and bring it back](../stories/003-complete-and-restore-a-todo.md)
- Story: [Reword a todo](../stories/004-rename-a-todo.md)
- Story: [Add notes, a day and a flag](../stories/005-set-notes-due-and-flag.md)
- Story: [Delete a todo](../stories/006-delete-a-todo.md)
- Story: [Start a list](../stories/007-add-a-list.md)
- Story: [Delete a list](../stories/008-delete-a-list.md)
- Story: [Know when a change didn't go through](../stories/009-recover-from-a-failure.md)
- Story: [Follow changes an agent makes](../stories/010-follow-agent-changes.md)
- Story: [Find a todo](../stories/014-find-a-todo.md)
- Story: [Rename a list or change its colour](../stories/015-change-a-list.md)
- Decision: [Todos is designed after iOS 18 Reminders](../decisions/001-reminders-is-the-nearest-app.md)
- Decision: [Changes to a todo are kept at once](../decisions/002-changes-are-kept-at-once.md)
- Decision: [Todos opens on Today](../decisions/003-opens-on-today.md)
- Decision: [A new todo stays where it was added](../decisions/004-a-new-todo-lands-where-it-was-added.md)
- Decision: [Deleting a todo asks nothing, and can be undone](../decisions/005-deleting-a-todo-asks-nothing.md)
- Decision: [A failed change is told in an alert](../decisions/006-failures-are-told-not-toasted.md)
- Decision: [Smart lists are rows](../decisions/007-smart-lists-are-places.md)
- Decision: [A todo's details are a page](../decisions/008-details-are-a-page.md)
- Decision: [A due day is a day, with no time](../decisions/009-a-due-day-has-no-time.md)
- Decision: [A refused title or name says why under its field](../decisions/010-a-refused-field-says-why-under-it.md)
- Design: [Todos for agents](002-agent-operations.md)
