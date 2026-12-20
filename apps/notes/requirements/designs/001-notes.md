---
type: design
---

# Notes

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/project.yml), built for iOS and iPadOS 18.6 and run on the iPhone 16 Pro and iPad (7th generation) simulators, in light and dark. Every image here is captured from it: the light baselines in `prototype/screens/`, and the dark ones the spec extractor wrote beside each screen's spec in `prototype/spec/<device>/`. The Framework7-era prototype (Liquid Glass, iPadOS 26) was set aside and the app redesigned on the house look and the shell's Notes blueprint.

Evidence is labelled **Measured** (a test, a script or the simulator showed it), **Reviewed** (an independent reviewer found or confirmed it) or **Judgement** (reasoned, untested). One independent review has been run (below).

## Discover

- **Who and what.** A person using NeoCloud writes things down, finds them again and keeps them in folders; their agents list, read, create and add to the same notes ([index](../index.md)).
- **Context.** iPhone and iPad, portrait (landscape not yet driven), touch and hardware keyboard, light and dark.
- **Nearest iOS 18 app: Notes.** Folders › a folder's notes › a note, and three columns on iPad. iOS 18 Notes is **not on the iOS 18.6 simulator**, so the questions only it could answer were settled by **Files** and **Reminders**, which are (Develop, below).
- **Docs patterns** (`packages/docs/src/patterns/`): Notes app (the blueprint), iPad split view, Search, Row actions (swipe and context menu), Sheets, alerts and confirmations (Name In Alert, Confirm Delete), Menus.

## Define

Principles:

1. Writing is one step away from anywhere, and the text is never lost.
2. One way to do each thing; shortcuts (swipe, long press) repeat what the note's ⋯ does.
3. The house look first: one solid bar, small titles, search on the page, compose top right, no toasts.
4. Results show where they happen: a moved note's folder is on the note, a deleted note leaves the list.
5. iOS 18's words where iOS 18 has them (Files' Recently Deleted, its taken-name alert).

| Success criterion | Ties to | Result |
| --- | --- | --- |
| Every story rule holds in the model | stories 001–008 | **Measured**: `-selftest` prints 36 PASS, 0 FAIL |
| Every screen reaches its state from launch arguments, no problems | spec | **Measured**: 21 screens × 2 devices extracted, `problems: []` in all 42 |
| Titles, previews and folder names cut with an ellipsis on one line | 001 | **Measured** in the baselines (the 60-character folder, note 8) |
| Nothing scrolls sideways | 001, 002 | **Measured** on 393 pt and 810 pt widths; 320 pt not run |
| Text 4.5:1, symbols and controls 3:1, light and dark | index | **Measured** (computed from the system colours): see Verify; secondary text in light is 3.4:1 |
| Targets 44 pt | index | **Judgement**: system bar buttons, rows and alert buttons |

## Develop

| Decision | Options | Verdict | Evidence |
| --- | --- | --- | --- |
| Where the app opens | Folders; All Notes; the last note | All Notes, Folders behind its back button (iPad: no note open) | Judgement; same as Chats ([decision 008](../decisions/008-ipad-three-columns.md)) |
| Notes list ground | plain white; inset groups on grey | inset groups on grey, a group per date heading | Judgement: iOS 18 Notes and the blueprint (`nc-list` default) |
| A note's row | title over time and preview; plus folder | title (bold), time and first line on one grey line, the folder on a third line where several folders show (All Notes, search, Recently Deleted) | built |
| New Folder | sheet with a field and a sentence under it (Framework7); alert with a field | alert, Save disabled while blank; a clash is a second alert | **Measured**: Files on 18.6 refuses a taken name with an alert, "The name “Proof” is already taken. Please choose a different name." and OK ([decision 004](../decisions/004-a-new-folder-is-named-in-an-alert.md)) |
| Deleting a note | confirm; no confirm with an Undo toast; no confirm | no confirm, no toast; Command-Z | **Measured**: Files' Delete moves to Recently Deleted without asking ([decision 003](../decisions/003-deleting-asks-nothing.md)) |
| Deleting forever | "Delete This Note Forever?"; Files' wording | Files': "Are you sure you want to delete “X”?", "This note will be deleted immediately. You can’t undo this action.", Cancel and Delete (red) | **Measured**: Files' Delete Now on 18.6; its menu reads Recover, Delete Now |
| Moving a note | a folder picker sheet; a submenu | ⋯ › Move to Folder, every folder, the current one ticked | built; the result shows in the note's line ("Work · date") |
| Save failure | banner; alert; in the note's line | the note's line turns red: "Not saved. Your text is still here. Try Again"; leaving asks (Stay, Try Again) | [decision 005](../decisions/005-a-failed-save-is-told-in-the-note.md) |
| Putting the keyboard away | Done outermost while typing; Done left of compose; no Done, the system's own means | no Done: the bar never changes; a drag down the text (iPhone), the keyboard's hide key (iPad), Safari's Done above the keyboard (iPhone web) | **Measured** on 18.6: the drag and the hide key each took the keyboard count from 1 to 0, on a new and a short note; Safari's textarea shows Previous, Next, Done ([decision 009](../decisions/009-no-done-in-the-bar.md)). Done left of compose is put to the product owner as a proposed pattern |
| Tint | Notes yellow; house blue | house blue | **Measured**: yellow is 1.5:1 on white ([decision 006](../decisions/006-notes-keeps-the-house-tint.md)) |
| First line as a bold title | styled; plain | plain text | [decision 002](../decisions/002-a-note-is-one-plain-text.md) |

## The design

<img src="../prototype/screens/iphone-list.png" width="200" alt="iPhone, All Notes: search under the bar, Pinned, Today, Yesterday, each note's title, time and first line, and folder">
<img src="../prototype/screens/iphone-folders.png" width="200" alt="iPhone, Folders: All Notes, each folder and Recently Deleted with counts and chevrons; New Folder and compose in the bar">
<img src="../prototype/screens/iphone-compose.png" width="200" alt="iPhone, a new note ready to type, the keyboard up, ⋯ and compose in the bar as at rest">
<img src="../prototype/spec/iphone-16-pro/note-menu.png" width="200" alt="iPhone, dark: the note's ⋯ with Pin Note, Move to Folder and Delete">

<img src="../prototype/screens/ipad-list.png" width="300" alt="iPad: All Notes beside No Note Open, compose top right of the note's panel">
<img src="../prototype/screens/ipad-folders.png" width="300" alt="iPad: Folders shown as the third column, All Notes highlighted">
<img src="../prototype/screens/ipad-expanded.png" width="300" alt="iPad: the note fills the window, the collapse arrows at the leading edge">
<img src="../prototype/screens/ipad-expanded-dark.png" width="300" alt="iPad, dark: the note fills the window">

**Never changes:** the solid bar (#F9F9F9 / #1C1C1E) with a small title, search on the page under it, compose outermost at the trailing edge of the rightmost panel, the grey ground under lists and the white (black) page under a note.

| Screen | iPhone | iPad | Bar |
| --- | --- | --- | --- |
| Folders | the first column, behind All Notes' back button | the third column, hidden at rest | New Folder; compose (iPhone) |
| A place's notes | pushed from Folders | beside the note; sidebar button at its leading edge | ⋯ (a folder other than Notes: Delete Folder); compose (iPhone) |
| A note | pushed from the list | the rightmost panel; expand button at its leading edge | ⋯ (Pin, Move to Folder, Delete), compose; the same while typing |
| A deleted note | read only, deleted and edited dates | same | Delete Now, Recover; compose dimmed (iPad) |

| State | Screen id (spec) | Launch |
| --- | --- | --- |
| All Notes | `list` | none |
| Folders | `folders` | `-folders` |
| A folder, its ⋯ | `folder`, `folder-menu` | `-place 2` |
| A note, its ⋯, Move | `note`, `note-menu`, `move-menu` | `-note 3` |
| New note, typing | `compose` | `-compose` |
| Near the 20,000 limit | `near-limit` | `-note 13` |
| Search, no results | `search`, `search-empty` | `-search milk`, `-search "zebra crossing"` |
| Recently Deleted, a deleted note, Delete Now | `deleted`, `deleted-note`, `delete-forever` | `-place deleted [-note 20]` |
| New Folder, name taken | `new-folder`, `name-taken` | `-new-folder ""`, `-new-folder Work` then Save |
| Delete Folder | `delete-folder` | `-delete-folder 2` |
| Save failed, leaving | `save-failed`, `leave-unsaved` | `-note 3 -save-failed` |
| Didn't load, no notes | `failed`, `empty` | `-failed`, `-empty` |
| Note fills the window (iPad) | not in the spec | `-note 3 -expanded` |

The smallest size driven is the iPhone 16 Pro (393 pt).

## Verify

| Check | Result |
| --- | --- |
| Model rules (`-selftest`) | **Measured**: 36 PASS |
| Every screen on iPhone 16 Pro and iPad (7th generation), iOS 18.6, dark (spec) and light (baselines) | **Measured**: captured and looked at |
| Contrast, light | **Measured**: secondary text on white 3.4:1, on the grey ground 3.3:1; tint #007AFF on the bar 3.8:1; red #FF3B30 on white 3.6:1 |
| Contrast, dark | **Measured**: secondary text on a #1C1C1E row 6.0:1, on black 6.4:1; tint #0A84FF on the bar 4.7:1; red #FF453A on black 6.2:1 |
| iPad expanded: only the collapse arrows at the leading edge | **Measured**: the split view's own sidebar button is removed while the note fills the window |

Not tested: landscape, 320 pt width, Dynamic Type, VoiceOver, hardware keyboard shortcuts (Command-N is wired; Command-Z and Command-F are not in the prototype), swipe actions and long-press menus driven by touch (built, not captured).

## Independent review

A senior UX designer reviewed the design (round 1, 2026-12-20).

| Finding | Evidence | Disposition |
| --- | --- | --- |
| Major: while typing, Done took the outermost place and compose and ⋯ moved one place left, so compose left the top right and a second tap hit Done (rules 4, 20) | **Reviewed**: iPhone and iPad `compose.png` of round 1 | Fixed: Done removed, the bar the same typing or not; the keyboard goes by the system's means, **Measured** on 18.6 ([decision 009](../decisions/009-no-done-in-the-bar.md)). Done left of compose is put to the product owner as a proposed pattern, unused |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| Window, columns | `nc-app`; on iPad `nc-split-view-controller split-style="tripleColumn"`, `nc-stack` per column and `compact` | iPad split view | 19, 20 |
| Folders | `nc-screen` (grouped), `nc-list` insetGrouped, `nc-row symbol="folder" value accessory="chevron"`, `current` on the open place | Notes app | 10, 11 |
| New Folder, Delete Folder, Delete Now, leaving unsaved | `nc-alert-controller` (with `nc-text-field` for the name; Save `preferred`, disabled while blank; field `maxlength=60`) | Name In Alert, Confirm Delete | 18 |
| Search | `nc-search` in the list's `nc-screen` | Search | 3 |
| A place's notes | `nc-list` insetGrouped, `nc-section header` per date group, a count in the last section's footer | Notes app | 10, 12 |
| A note's row | **app-local**: title (17 pt semibold), time and first line (15 pt, secondary, one line), folder line with a small folder symbol; the shell's `nc-row` subtitle wraps and has no third line | Lists | 11 |
| Row shortcuts | swipe (Pin; Delete, full swipe) and long press (Pin, Move to Folder, Delete; deleted: Recover, Delete Now) | Row actions | |
| The note | `nc-screen ground="plain"`, `nc-content` with the meta line (`nc-meta center`) and one `textarea` (`autofocus` when new) | Notes app | 16, 17 |
| ⋯ menus | `nc-bar-item image="ellipsis.circle"` with `nc-action`s; Move to Folder a submenu with `checked` | Menus | 4 |
| Compose, New Folder, Recover, expand | `nc-bar-item system-item="compose"` (outermost, typing or not), `image="folder.badge.plus"`, `title="Recover"`, `image="arrow.up.left.and.arrow.down.right"` placement leading. No Done: the bar doesn't change while typing ([decision 009](../decisions/009-no-done-in-the-bar.md)) | | 4, 19, 20 |
| Empty, failed, no results | `nc-content-unavailable-view` | | |

Keyboard: Command-N starts a note; Return saves New Folder; Escape cancels an alert. Assistive technology: compose is named "New Note", ⋯ "More", the expand button "Full Screen" / "Exit Full Screen", the mic "Dictate".

Where the design overrides the style guide: none known. An earlier round put Done outermost while typing, which broke rules 4 and 20; it is gone ([decision 009](../decisions/009-no-done-in-the-bar.md)). Putting the keyboard away on the web is left to Safari: its Done above the keyboard on iPhone, the hide key on iPad. Check in the build that an installed app on iPhone still shows Safari's bar above the keyboard. The search field sits where the shell puts it (10 pt under the bar).

## Known limits and decisions needed

- **Secondary text in light is 3.4:1** against the 4.5:1 the index asks for: it is iOS's own `secondaryLabel`, used by every list. Decide: accept the system colour, or ask for a darker grey across the house.
- **`folder.badge.plus` is not in the kit's symbols**: the web needs it (or another New Folder symbol).
- **iOS 18 Notes is unproven** on the simulator: its bold first line and dimmed compose in Recently Deleted are Judgement.
- **Proposed pattern for the product owner:** Done while typing, to the left of compose (compose stays outermost). Not used by this design ([decision 009](../decisions/009-no-done-in-the-bar.md)); asked for only if an installed web app on iPhone turns out to have no way to put the keyboard away.
- Reopening the last note, renaming folders: open questions in the [index](../index.md#open-questions).

## Related

- Story: [Browse notes](../stories/001-browse-notes.md)
- Story: [Write a note](../stories/002-write-a-note.md)
- Story: [Find a note](../stories/003-find-a-note.md)
- Story: [Pin a note](../stories/004-pin-a-note.md)
- Story: [Add and delete folders](../stories/005-organise-in-folders.md)
- Story: [Move a note to another folder](../stories/006-move-a-note.md)
- Story: [Delete and recover a note](../stories/007-delete-and-recover.md)
- Story: [Delete a note forever](../stories/008-delete-forever.md)
- Story: [Recover from a failure](../stories/009-recover-from-a-failure.md)
- Story: [Focus on one note](../stories/015-focus-on-one-note.md)
- Decision: [Notes is iOS 18 Notes in the house look](../decisions/001-notes-is-ios-notes-in-the-house-look.md)
- Decision: [A note is one plain text](../decisions/002-a-note-is-one-plain-text.md)
- Decision: [Deleting asks nothing, and nothing pops up after](../decisions/003-deleting-asks-nothing.md)
- Decision: [A new folder is named in an alert](../decisions/004-a-new-folder-is-named-in-an-alert.md)
- Decision: [A failed save is told in the note](../decisions/005-a-failed-save-is-told-in-the-note.md)
- Decision: [Notes keeps the house tint](../decisions/006-notes-keeps-the-house-tint.md)
- Decision: [No new note among the deleted](../decisions/007-no-new-note-among-the-deleted.md)
- Decision: [Three columns on iPad, opening with no note](../decisions/008-ipad-three-columns.md)
- Decision: [No Done in the bar](../decisions/009-no-done-in-the-bar.md)
- Design: [Notes API](002-notes-api.md)
