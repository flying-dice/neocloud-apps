---
type: design
---

# Notebooks

The design of Notebooks on iPhone and iPad: the places, a place's notes, the note, and the sheets and questions around
them. It is the SwiftUI prototype in [requirements/prototype/](../prototype/project.yml); the web UI is built from it on
`@neocloud/shell` and checked against it screen by screen.

## How it was designed

The stories were revised first, with no interface in them, then the prototype was built against them in the house style
(`packages/shell/STYLE-GUIDE.md`), laid out as Chats' prototype, and run on the iOS 18.6 simulators (iPhone 16 Pro, iPad
(7th generation)) in light and dark. The old Framework7-era prototype (Liquid Glass, a Library overlay, Read | Write
segments, a Rename sheet, coloured tiles) was not copied. Every image here is captured from the prototype: the light
ones in [screens/](../prototype/screens/), the dark ones beside each screen's spec in
[spec/iphone-16-pro/](../prototype/spec/iphone-16-pro/) and [spec/ipad-7th-generation/](../prototype/spec/ipad-7th-generation/).

Evidence is labelled **Measured** (the simulator, the model's self-test or a script showed it), **Reviewed** (an
independent reviewer found or confirmed it) or **Judgement** (reasoned, not tested).

## Discover

- **Who.** A person who keeps linked notes (a plan and the notes around it, a daily journal), on an iPhone and an iPad,
  by touch and with a hardware keyboard; and agents writing the same notes ([Notebooks for agents](002-notebooks-for-agents.md)).
- **Nearest iOS 18 app: Notes.** Folders, a folder's notes (pinned first, grouped by date), the note, tags; three
  columns on iPad. Notes isn't on the simulator, so its layout comes from the house's Notes pattern
  (`packages/docs/src/patterns/NotesApp.stories.js`), which was built against it.
- **Proven on the iOS 18.6 simulator (Measured):** Files' Browse lists its tags as rows in inset groups, each with a
  chevron, under its locations. Settings' choice lists (Settings › Apps › Contacts › Sort Order) mark the chosen row with a
  tinted checkmark and no chevron. Contacts' card rests with Edit top right; editing puts Done where Edit was, with
  Cancel leading. Reminders' New List is a sheet with Cancel leading and Done trailing, off until there is a name.
- **Patterns:** Notes app (the places, the notes, the note), iPad split view, Search and empty states, Menus, Swipe actions
  and context menus, Sheets and alerts.

## Define

Principles:

1. **Notes first.** The app opens on the open notebook's notes; places are one step back.
2. **Read, then write.** A note at rest is formatted, so its links, tags and tasks are things to tap.
3. **Never lose a word.** Whether text is kept is always visible, and failures hold the person with their text.
4. **The house look, unchanged.** One solid bar, small titles, search under the bar, the primary action top right, places
   as white rows in grey groups, three columns on iPad.
5. **One place for each thing.** New Note is always the outermost trailing item; the note's other actions are its ⋯.

Success criteria and results:

| Criterion | Ties to | Result |
| --- | --- | --- |
| Every story rule the model holds passes | stories 001–016 | **Measured:** `-selftest`, 36 checks, all PASS |
| The title shows once, writing, reading and renamed | 002, 003, 010 | **Measured:** `write` shows `Launch plan` once (its `# Launch plan` is the title line); `renamed` shows `Beta launch plan` once; self-test checks the stored Markdown keeps the heading and a rename rewrites it |
| The hold while a save fails shows itself | 016 | **Measured:** `unsaved` on iPhone: back button off in place, Done, New Note off, the ⋯ open with Rename, Go to Note…, Delete Note off; on iPad also the notes' rows grey, search faded, the list's ⋯ and the sidebar button off |
| New Note is one tap from every screen | 002 | **Measured:** compose in the bar of places, notes, graph and note (iPhone); top right of the note's panel (iPad) |
| Text 4.5:1, graphics 3:1, light and dark | index | **Measured** (computed from the system colours): links 4.0:1 light, 5.8:1 dark (the system tint); a link to a missing note is the same tint with a dotted underline (at 55 % it was 2.1:1, so it is drawn, not dimmed); graph lines systemGray 3.3:1 light, 5:1 dark; red sentences systemRed 3.6:1 on white, which is iOS's own |
| Nothing scrolls sideways but code and tables | 003, index | **Measured** on iPhone 16 Pro: long title cut with an ellipsis in rows; a long URL wraps in the note; the table and code scroll in their own box |
| Targets at least 44 pt | index | **Judgement:** system rows and bar items; tag chips are 28 pt tall (a known limit) |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| How notebooks are chosen | A screen above the places; a title menu; a group of the places with a checkmark | The group, built ([decision](../decisions/002-notebooks-chosen-in-place.md)) |
| How a note switches between reading and writing | Tap the text (Notes); a Read \| Write segment in the bar; Edit and Done | Edit and Done in one place, built ([decision](../decisions/003-read-then-write.md)) |
| Where the title is changed | A Rename sheet; the first line of the note while writing | The first line, built ([decision](../decisions/004-title-at-the-top.md)) |
| The title line and a leading `# Title` | Rename rewrites the heading; the writer folds it into the title line; strip it from the stored text | Both of the first two, built: the title shows once and the Markdown keeps its heading ([decision](../decisions/004-title-at-the-top.md)) |
| How the hold while a save fails shows | Hide what can't be used; show it off, with the reason on the status line | Off in place, the reason in red, built ([decision](../decisions/006-no-banners.md)) |
| Where the graph lives | A sheet; a place | A place, built ([decision](../decisions/005-graph-is-a-place.md)) |
| How Today opens | Its own place; an action that opens today's note among All Notes | The action, in the library and the notes' ⋯ menu, built |
| A note's row | Notes' (title over time and the start of the text); a coloured tile per tag | Notes', built (rule 11) |
| Feedback | A banner; the note's status line and alerts | Status line and alerts, built ([decision](../decisions/006-no-banners.md)) |
| Search results | One list; Top Hits (titles) then Notes (text) | Top Hits then Notes, as iOS 18 Notes' and Mail's search (**Judgement**: Notes isn't on the simulator) |

## The design

<img src="../prototype/screens/iphone-places.png" width="200" alt="iPhone, the places: the notebooks with Launch Plan checked, Launch Plan's library and its tags">
<img src="../prototype/screens/iphone-list.png" width="200" alt="iPhone, All Notes: search under the bar, Bookmarked, then the notes by date">
<img src="../prototype/screens/iphone-note.png" width="200" alt="iPhone, a note being read: its date, title, tags, formatted text and Linked From">
<img src="../prototype/screens/iphone-write.png" width="200" alt="iPhone, the note being written: Saved, the title once, the Markdown from its first paragraph">
<img src="../prototype/screens/iphone-renamed.png" width="200" alt="iPhone, the note read after Rename to Beta launch plan: the new title once">
<img src="../prototype/screens/iphone-unsaved.png" width="200" alt="iPhone, a failing save: the back button off in its place, Done and New Note off, the reason in red (dark, in spec/, with the note's menu open)">
<img src="../prototype/screens/iphone-new.png" width="200" alt="iPhone, a new note: the title line focused, Untitled showing, the keyboard up">
<img src="../prototype/screens/iphone-graph.png" width="200" alt="iPhone, the graph: ten notes as points and eight links as lines">

<img src="../prototype/screens/ipad-places.png" width="400" alt="iPad, three columns: the places, All Notes, No Note Open">
<img src="../prototype/screens/ipad-note.png" width="400" alt="iPad, All Notes beside the note being read">
<img src="../prototype/screens/ipad-write.png" width="400" alt="iPad, All Notes beside the note being written, its title once">
<img src="../prototype/screens/ipad-unsaved.png" width="400" alt="iPad, a failing save: the notes column greyed and off with its search, ⋯ and sidebar button, the reason in red (dark, in spec/, with the note's menu open)">

Dark, with the spec of each screen: [iPhone](../prototype/spec/iphone-16-pro/), [iPad](../prototype/spec/ipad-7th-generation/).

**What never changes.** The solid bar with a small title; New Note the outermost trailing item (iPhone: in every bar;
iPad: the note's panel, with or without a note); search on the page under the bar; white rows in grey groups for places
and notes; the note on white.

**iPhone.** One stack: Notebooks › a place › the note. It opens on All Notes of the open notebook. Graph, Bookmarked and
each tag are places like All Notes. Today opens today's note over All Notes.

**iPad.** Three columns, as iPadOS Notes (rule 19): the places hidden at rest and shown by the notes' sidebar button,
the notes beside the note, the note's expand button (Full Screen, then Exit Full Screen) giving it the window. The open
place and the open note are highlighted; place rows have no chevron. With no note open the note's panel says No Note Open
and keeps New Note top right.

**The smallest size.** 320 points wide, one column (**Judgement**: run at 402 pt on the iPhone 16 Pro and 320 pt in
the iPad's places column; not run in a 320 pt window).

| Screen (spec id) | State | Launch |
| --- | --- | --- |
| `list` | All Notes of Launch Plan | none |
| `places`, `places-menu` | The places; their ⋯ (New Notebook) | `-places` |
| `tag`, `bookmarked`, `graph` | A tag's notes; the bookmarks; the graph | `-place tag:launch`, `bookmarked`, `graph` |
| `search`, `search-empty` | Top Hits and Notes for "plan"; No Results for "zebra" | `-search plan`, `-search zebra` |
| `empty` | An empty notebook | `-notebook 4 -place all` |
| `failed` | The notes didn't load | `-failed` |
| `list-menu` | The notes' ⋯ (Go to Note, Today's Note) | none, tap ⋯ |
| `note`, `note-menu` | A note read; its ⋯ (Bookmark, Rename, Go to Note, Delete Note) | `-note 1` |
| `write`, `title-taken` | A note written (its `# Launch plan` is the title line); a title another note has | `-note 1 -write`, `-note 3 -title "Launch plan"` |
| `renamed` | The note read after Rename to `Beta launch plan`: the title once, its heading and links following | `-note 1 -rename "Beta launch plan"` |
| `new`, `today` | A new note (title focused); today's note (text focused) | `-new`, `-today` |
| `delete` | Delete “Launch plan”? | `-note 1 -delete` |
| `unsaved`, `conflict`, `deleted` | A failing save, the note's ⋯ open (the hold: what would leave the note off, the reason in red); an agent's change while writing; the note deleted elsewhere | `-unsaved` (tap ⋯), `-conflict`, `-deleted` with `-note` |
| `goto`, `goto-make` | Go to Note, recent notes; a title no note has, to make | `-goto`, `-goto Support` |
| `new-notebook` | New Notebook with a name already taken | `-places -newnotebook Research` |

## Verify

| Check | How | Result |
| --- | --- | --- |
| The model's rules | `-selftest` on the iPhone 16 Pro simulator | **Measured:** 36 of 36 PASS |
| Every spec screen opens as named | `bun run spec:extract` on both simulators | **Measured:** 25 screens on each, no capture problems; the software keyboard up in `new`, `today`, `goto`, `goto-make` and `new-notebook` |
| Light and dark | Screenshots of each screen in both | **Measured:** dark (the spec's) and light (screens/) looked at one by one |
| Landscape, Dynamic Type, VoiceOver, a hardware keyboard's ⌘O | | **Not tested** |

## Independent review

A senior UX designer reviewed the vault and the prototype's captures. Two major findings, both fixed in the design:

| Finding | Evidence | Disposition |
| --- | --- | --- |
| The title appears twice while writing, and a renamed note would show both titles (major) | `write`, `conflict`, `note`; decision 004; stories 003, 010 | Fixed: the writer folds a matching leading heading into the title line and renaming rewrites it ([decision 004](../decisions/004-title-at-the-top.md)); `write` recaptured, `renamed` added |
| The hold while a save fails doesn't show itself (major) | `unsaved`, `conflict`; decision 006; story 016 | Fixed: the reason on the status line; on iPad the notes column greyed and off with its ⋯, search and sidebar button; the note's ⋯ items that leave or rename off; the iPhone back button off in place ([decision 006](../decisions/006-no-banners.md)); `unsaved` recaptured with the ⋯ open |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| The three columns (iPad), one stack (iPhone) | `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` in each column, the phone's in `compact` | iPad split view | 19, 20 |
| The places | `nc-screen` (grouped), `nc-list` with three `nc-section`s; notebooks as `nc-row symbol="book" value=count accessory="checkmark"` on the open one; places and tags as `nc-row … accessory="chevron"` (iPhone), `current` (iPad) | Notes app › Folders | 10, 11 |
| The places' ⋯, the notes' ⋯, the note's ⋯ | `nc-bar-item image="ellipsis.circle"` with `nc-action`s; Delete Note in its own inline group, destructive | Menus | 4 |
| New Note | `nc-bar-item system-item="compose"`, first trailing item | Notes app | 4, 20 |
| Search | `nc-search` in the notes' `nc-screen` | Search and empty states | 3 |
| A note's row | **App-local** `NoteRow`: the title in bold, one line; the time then the start of the text in grey, one line (as Notes; `nc-row`'s subtitle wraps and isn't split) | Notes app | 11 |
| Sections | `nc-section header="Bookmarked"`, then Today, Yesterday, Previous 7 Days, Previous 30 Days, months; search: Top Hits, Notes | Lists | 12 |
| Empty, failed, no results, No Note Open | `nc-content-unavailable-view` | Search and empty states | |
| The note being read | `nc-screen ground="plain"`, `nc-content`; **app-local** Markdown reader (tasks as buttons, `[[links]]`, `#tags`, tables and code that scroll in their own box), tag chips, Linked From | Detail | 10 |
| Edit and Done | `nc-bar-item` with a title, second trailing item | | 4 (Done not outermost: decisions/003) |
| The note being written | the status line (`nc-meta center`), an `input` for the title and a `textarea` in a fixed-width face, inside `nc-content`; a leading `# Title` that repeats the title is kept out of the `textarea` and put back on save | Notes app › a note | 16, 17 |
| The hold (a failing save, a question waiting) | the notes column's `nc-screen` and the places' `disabled` (rows grey, search faded, its bar items off); the back and sidebar bar items `disabled`, not removed; the note's ⋯ actions `disabled` | Sheets and alerts | 18 |
| The graph | **App-local** SVG graph on a rounded white card, points as buttons named by their titles | | 10 |
| Go to Note, New Notebook | `nc-sheet` with Cancel leading; New Notebook's Done trailing, off until valid; the kit's text field | Sheets and alerts | |
| Delete a note or notebook, Changed Elsewhere, Was Deleted | `nc-alert-controller` (alert) | Sheets and alerts | 18 |
| Swipe and long-press on notes and notebooks | the kit's swipe actions and context menu | Swipe actions and context menus | |

Keyboard: ⌘O opens Go to Note; Return in Go to Note opens the first match (or makes the note); Return in the title moves
to the text. Assistive technology: tasks read their words and Done or Not done; the graph's points are buttons named by
their notes; the open notebook's row is selected.

## Known limits and decisions needed

- **Independent review**: the first round's two findings are fixed (above); a confirming review of the fix is owed.
- **Tag chips** are 28 pt tall, under the 44 pt target; a chip's tap area should grow in the build.
- **Red sentences** use systemRed, 3.6:1 on white: iOS's own colour, under 4.5:1 for small text.
- **Chevrons on iPhone place rows** follow rule 11 and Files; Chats' Filters has none. The product owner to decide
  which the house keeps.
- **Not tested:** landscape, Dynamic Type, VoiceOver, ⌘O on a hardware keyboard, a 320 pt window.

## Related

- Story: [Browse a notebook's notes](../stories/001-browse-notes.md)
- Story: [Write a note](../stories/002-write-a-note.md)
- Story: [Read a note](../stories/003-read-a-note.md)
- Story: [Link notes](../stories/004-link-notes.md)
- Story: [See what links here](../stories/005-see-what-links-here.md)
- Story: [Tag notes and browse by tag](../stories/006-tag-and-browse-by-tag.md)
- Story: [Find a note](../stories/007-find-a-note.md)
- Story: [Go to a note by name](../stories/008-go-to-a-note.md)
- Story: [Open today's note](../stories/009-open-todays-note.md)
- Story: [Rename a note](../stories/010-rename-a-note.md)
- Story: [Bookmark a note](../stories/011-bookmark-a-note.md)
- Story: [Delete a note](../stories/012-delete-a-note.md)
- Story: [Manage notebooks](../stories/013-manage-notebooks.md)
- Story: [See the graph of links](../stories/014-see-the-graph.md)
- Story: [Tick tasks while reading](../stories/015-tick-tasks.md)
- Story: [Recover from a failure or an outside change](../stories/016-recover-from-a-failure.md)
- Decision: [Notebooks is laid out as iOS 18 Notes](../decisions/001-laid-out-as-notes.md)
- Decision: [Notebooks are chosen in place](../decisions/002-notebooks-chosen-in-place.md)
- Decision: [A note rests ready to read](../decisions/003-read-then-write.md)
- Decision: [The title is written at the top of the note](../decisions/004-title-at-the-top.md)
- Decision: [The graph is a place](../decisions/005-graph-is-a-place.md)
- Decision: [Results show where they happen](../decisions/006-no-banners.md)
