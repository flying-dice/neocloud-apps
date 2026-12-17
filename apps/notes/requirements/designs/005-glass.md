---
type: design
status: "PROPOSAL"
---

# Notes Liquid Glass proposal

A proposal for review. It does not change approved criteria, the shipping app or the approved iPhone and iPad images. The current baseline stays authoritative until the product owner decides.

Prototype source is in [prototype/Glass](../prototype/Glass). Generate it with `xcodegen generate` and run the NotesStudy scheme on iOS or iPadOS 27. See [whole windows and replay](007-glass.md) and the [session brief](006-glass-brief.md). This is a local simulation. Launch resets the data. Never use real notes. There is no storage service, durable save, live agent, live connection or real expiry timer.

## Intent

Make capture immediate and keep confidence that plain text is saved and recoverable. Keep the sample notes and hierarchy of the approved reference and follow the Shared iOS frame, Phone navigation and Shared iOS controls sections at the end of the [index](../index.md). Content stays opaque. Glass is limited to system toolbars, floating controls and short feedback above the content.

## What stays

| Element | Source |
| --- | --- |
| Folders, notes and note side by side from 900, a Folders drawer from 700, a stack below 700 | [Decision 007](../decisions/007-three-columns-that-collapse-to-a-stack.md), [Story 001](../stories/001-browse-notes.md) |
| Pinned first, then Today, Yesterday, Previous 7 Days, Previous 30 Days, month, year | [Story 001](../stories/001-browse-notes.md) |
| Title, preview, time and folder each cut to one line | [Story 001](../stories/001-browse-notes.md), [Decision 010](../decisions/010-long-content-stays-inside-its-box.md) |
| Warm selected row where a note column shows the selection | Approved iPad image, Story 001 |
| Sample notes from the approved images | Approved images |
| Inline title, search above the list and count below it on tablet columns | Index, Shared iOS frame |
| Delete without confirmation with Undo, Delete Forever alert with Cancel leading | [Story 007](../stories/007-delete-and-recover.md), [Story 008](../stories/008-delete-forever.md) |

## What changes and why

| Change | Reason | Trace |
| --- | --- | --- |
| Phone list uses a large title and prominent date groups. The count is a plain footer below the list | Shared iOS frame | Index, Story 001 |
| Phone rows pair the time with the preview and show the folder on its own line | Shared iOS frame | Index, Story 001 |
| Phone Search and New Note share a bottom edge inset as separate system glass controls | Keep them together within thumb reach | Index, Story 002, Story 003 |
| No warm selection on the phone list | The list and note are separate screens there | Index, Story 001 |
| Phone Folders fills the screen in both orientations with New Folder at the trailing top | Phone navigation | Index, Story 005 |
| Drawer at 700 to 899 has Close, closes with Escape and a tap outside, and the content behind it is inert | Keep the dismiss control on partial-width drawers | Index, Accessibility |
| Pin, Move and Delete are visible note toolbar items | Move and recovery stay discoverable. The approved image shows a More button | Story 004, Story 006 |
| The editor shows the note's folder beside the Edited line | Folder context while writing | Story 006 |
| The first nonblank line is drawn larger and bold by attributes only. The stored text stays plain | Prominent title in the approved iPad image | Decision 001, Decision 003 |
| The keyboard yields to one opaque save failure message above the text with Try Saving Again inside. While a retry runs the button keeps its size and shows progress | One message beside what it is about | Story 009 |
| An agent addition that arrives while text is unsaved is held. A message offers to keep it as a separate note | A refresh never replaces typing and the addition can be reviewed | Story 009, Story 010 |
| Secondary text uses a darker custom grey | Contrast on white and warm rows | Accessibility. Token change proposed for review |
| Shared blue for controls | Shared iOS controls | Index |
| The mocked window menu sits in the first column's toolbar | Share the first toolbar with the window menu | Index |
| An opaque cover replaces content when the window is inactive | Private app switcher snapshot | Judgement |

## Breakpoints

| Width | Arrangement |
| --- | --- |
| iPad 900 and wider | Sidebar, list and note |
| iPad 700 to 899 | List and note. Folders opens a drawer |
| iPad below 700 and every iPhone width in both orientations | Stack of Folders, list and note |
| 360 by 420 (`-mini360`) | Stack. Use the same stack and scroll to reach additional rows |

## Alternatives rejected

- **A glass count capsule beside compose.** It added a second floating layer with no action. The count is now a footer.
- **A floating glass formatting bar over the editor.** Notes is plain text ([Decision 001](../decisions/001-plain-text-only.md)).
- **Collapsing the note toolbar while typing.** It hides Move and Delete with no gain on iPad.
- **A toast for save failure.** Failure must persist beside the text.
- **Merging agent text into a dirty draft.** Merging is out of scope in the index, so the addition is kept separately instead.

## States and fixture arguments

| Argument | State |
| --- | --- |
| none | Populated, All Notes, Launch demo notes selected |
| `-empty` | No notes, Notes folder only |
| `-loading` | Loading indicator. Commands do nothing |
| `-loadFail` | Load failure with Try Again |
| `-failed` | Launch demo notes with an unsaved line and failed save |
| `-deleted` | Recently Deleted with a deleted note open |
| `-editor` | Launch demo notes open with the caret requested |
| `-installed` | Mocked window menu in the first toolbar |
| `-mini360` | Window constrained to 360 by 420 |
| `-slow` | Saves and retries take 2.5 seconds |
| `-ax` | AX5 Dynamic Type, including the note text |
| `-contrast` | Increase Contrast trait |
| `-folders` | Phone starts at the Folders root |

Arguments combine, for example `-failed -slow`.

## Behaviour notes

- Every edit, note switch, delete and retry invalidates queued and in-flight saves. A save that completes for a note that is no longer selected changes nothing.
- Leaving a note saves its draft first. A simulated failure at that moment refuses the departure on the note that failed.
- While a retry runs, a repeated tap on Try Saving Again does nothing and navigation, compose and delete stay refused. After success, Saved occupies the space briefly and the writing area ignores taps for 1.6 seconds. A new edit during retry restarts the delayed save.
- Pin, Move, Delete and Recover act only on the note that is selected when chosen.
- The study records a selection per note and the identity of the focused editor. A compose or launch focus request is consumed once.
- A Shift-Command-F request is consumed once by the list that shows it. It leaves Recently Deleted and closes the drawer.
- If a deleted note has lost its folder, Recover and a still available Undo use the first folder.
- A successful retry announces Saved. Routine saves stay quiet in the study. Review this departure from the general save announcement requirement. The editor keeps up to 30 local edit steps while mounted, with Undo Typing in the simulation menu. Verify keyboard and shake behaviour separately. The study uses a single scene.

## Proposed criteria (not approved)

Proposed wording for the owner's decision, separate from the story criteria.

1. Floating controls are system glass sized to their contents and never sit over the text of a note being edited.
2. While a save has failed or a retry is running, Back is hidden and Delete is unavailable.
3. Repeating Try Saving Again while pending or at its old position just after success cannot trigger an unrelated action.
4. A save that completes after a newer edit, a switch or a delete does not change any note.
5. The caret and selection return to where they were after rotation or leaving and returning to the note.
6. Shift-Command-F focuses search from the editor, folders and deleted notes unless an unsaved draft blocks navigation.
7. An agent addition that arrives while text is unsaved is not lost and can be kept as a separate note.
8. When the window is not active, its content is covered.

## Framework7 mapping and limits

The app pins `framework7` and `framework7-svelte` 9.4.0 (`package.json`). The earlier [Framework7 migration](004-framework7-ipados.md) predates the shared frame. The latest [browser comparison](007-glass.md) takes precedence here. This proposal does not change it.

| Prototype | Framework7 starting point | Gap to verify in the host |
| --- | --- | --- |
| Three columns and 700 to 899 drawer | Panel created with `f7.panel.create`, cover, `visibleBreakpoint` 900, with its backdrop | Close control in the drawer. Inert content is already applied to each column `section` |
| Phone bottom Search and New Note | Shared collection toolbar with Searchbar and compose | Keep both mounted during filtering and IME composition |
| Large phone title, plain count footer | Shared large title and list footer | Preserve safe insets at rotation |
| Grouped rows with time beside preview | media List, strong inset | Row layout change |
| Visible Pin, Move, Delete | Navbar links and Popover for note actions | 44 point targets |
| Retry footprint while pending | Inline Block with Button | Preloader inside the button |
| Held agent text | Not present | New state and copy |
| Attributed first line | `textarea` cannot style one line | Needs a separate title display or `contenteditable`. Not proposed here |
| Privacy cover | Not present | Host snapshot timing is outside the app |

Native-only effects with no parity promised are lensing glass, interactive highlight and scroll edge effects. The 004 design records that the Searchbar backdrop is turned off and that each column View is wrapped in a `section`. Check computed backdrop styles on the rendered layer and pseudo-elements. Where unsupported or reduced, use an opaque toolbar with text contrast maintained. The native study has no browser port. Use the shared EmptyState for an empty list, Popup and ListInput for folder creation, Dialog with explicit Cancel for permanent deletion, and Toast plus a single live region for each result. Keep launcher insets in the host, and preserve keyboard focus when opening Panel or returning to a hidden pane. The shared frame and shared components are not changed here.

## What to decide at the breakpoint

Keep the tablet dividers at 225 and 545 of 1032, scaling proportionally for desktop. The middle band reserves 320 for the list. A landscape phone at 874 would normally enter the middle band. This proposal keeps the full-width writing surface there so the keyboard leaves a usable line and the return control stays visible. The proposed exception to Decision 007 needs approval. Do not infer phone hardware from browser width alone.

The approved phone shows a top search and a floating count. The more recent shared frame pairs Search and New Note below the list. Using the default native toolbar search removed New Note during search. This led to the two separate controls. While editing, the capture controls leave with the list. Pin, Move and Delete stay above the editor. The simulation menu would be absent in a product.

## Open decisions

- Visible Pin, Move and Delete versus the approved More button.
- The darker secondary grey as a token change.
- Holding agent additions versus another conflict rule (index open question on two writers).
- Proposed criteria 1 to 8.
- Whether the privacy cover belongs in the product.
