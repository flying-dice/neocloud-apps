---
type: design
---

# Skills

## How it was designed

Redesigned from the stories for the move onto the house shell; the Framework7-era Liquid Glass and UIKit prototypes were
retired, not copied. The design is the SwiftUI app in [`prototype/`](../prototype/project.yml) (iOS and iPadOS 18.6,
XcodeGen), laid out as Chats' and Assistants' prototypes. Every image on this page is captured from it on the iOS 18.6
simulators: the light baselines in `prototype/screens/` (`xcrun simctl io … screenshot`), the dark ones in
`prototype/spec/<device>/`, written by `bun run spec:extract` with each screen's tokens.

Evidence is labelled: **Measured** (a test, script or the simulator showed it), **Reviewed** (an independent reviewer
found it; none yet, see Independent review), **Judgement** (reasoned, untested). Not tested: Dynamic Type sizes,
VoiceOver, hardware keyboards, landscape iPhone, iPad Split View widths, and the iPad in landscape beyond the build
running.

## Discover

- **Who:** people who run agents on a VOS node and shape their work with skills (stories 001 to 008, 011 to 014), and
  the agents themselves (009, 010; see the [Skills API](002-skills-api.md)).
- **Context:** iPhone in portrait; iPad (7th generation, the smallest iPad with a Home button) in portrait and
  landscape; touch and hardware keyboard; light and dark.
- **Nearest iOS 18 app: Files** ([decision 001](../decisions/001-files-is-the-nearest-ios-app.md)). **Measured** on the
  iOS 18.6 iPhone 16 Pro simulator by a UI test that drove Files: Browse is white rows in rounded groups on the grey
  ground, Locations then Tags, a chevron on each; a folder's ⋯ holds Select, New Folder, the view (Icons or List, ticked)
  and the sort; a folder in List view lists each item as its name over "time - n items" with a chevron, and counts the
  items at the foot ("1 item"); a folder's Info lists Kind, Size, Created and Modified as label-and-value rows; Delete
  removes at once with no question (Files has Recently Deleted). The house's three columns come from iPadOS Notes (rule
  19), which isn't on the simulator; Chats is the house's worked example.
- **Docs patterns:** Patterns/Notes app (places, list, item), Patterns/Lists, Patterns/Search, Patterns/Menus,
  Patterns/Sheets and alerts (Modals), Patterns/iPad split view, Patterns/Detail.

## Define

Principles:

1. Read before write: everything opens to read; changing is a deliberate step (stories 002, 011).
2. What the person reads is what the agent gets (index: same text as agents).
3. A skill is a folder: what it is for, its details, its files (decision 002).
4. Never lose typed work (stories 006, 008).
5. The house look first; Files where the house is silent.

Success criteria and results:

| Criterion | Story / NFR | Result |
| --- | --- | --- |
| The model's rules hold (sort, tags, search, name, path, text limits, reconcile on tag and delete, agent operations) | 001, 003, 004, 005, 008 to 012 | **Measured:** `-selftest` 19 of 19 PASS |
| Add a skill, add a file (opens in the editor), save, rename and delete a file, discard or keep changes, delete a skill, choose a tag | 004 to 007, 011, 012 | **Measured:** a UI test drove each on both simulators: iPhone 11 of 11, iPad 13 of 13 PASS |
| Full Screen hides the list and Exit Full Screen brings it back; nothing else changes | 014 | **Measured:** iPad, PASS; the system's own sidebar button no longer joins the collapse arrows |
| A file open on iPad can take the whole window without going back to the skill | 014 | **Measured:** iPad, the file's bar carries Full Screen beside Back (spec token `Full Screen` at x 453.5 in `file.json`); `-full-screen` shows the file over the whole window with the collapse arrows ([decision 008](../decisions/008-a-file-keeps-the-skills-full-screen.md)) |
| A tag the open skill lacks closes it | 012 | **Measured:** iPad, PASS |
| Nothing cut off or overlapping at 393 pt (iPhone 16 Pro) and in each iPad column | 001, 002 | **Measured:** every captured screen looked at; the 64-character name is cut with an ellipsis in the list and the bar, and wraps in full in Details |
| Targets at least 44 pt | NFR | **Judgement:** system bar buttons, list rows and menu items, all at their system sizes |
| Contrast 4.5:1 for text | NFR | **Measured** from the system colours: primary text 19.9:1; tint on the bar 3.8:1 (light), 4.7:1 (dark); secondary text 3.4:1 (light), 5.9:1 (dark); refusal red 3.2:1 (light), 5.0:1 (dark). See Known limits |

## Develop

The list's rows:

| Option | Built | Verdict |
| --- | --- | --- |
| Name over one line of description, grouped (house Notes list, rule 11) | Yes | **Chosen**: what tells skills apart, in the house's own row |
| Name over two lines of description | Yes (first pass) | Rejected: rule 11 asks for a second line; the description is in full one tap away |
| A coloured tile per skill, as the Framework7 design | No, reasoned | Rejected: colour that means nothing; Notes and Files' List view carry none |

The skill's page ([decision 002](../decisions/002-a-skill-opens-on-its-details-and-files.md)):

| Option | Built | Verdict |
| --- | --- | --- |
| Description, Details, Files on the grey ground; each file one step in | Yes | **Chosen**: Files' Info and folder listing in one place |
| SKILL.md's text first, the files at its foot | No, reasoned | Rejected: the files vanish under a long text |
| SKILL.md's text first, details and files behind an Info button | No, reasoned | Rejected: the files, which agents also get, are hidden |

Reading rendered or exact ([decision 003](../decisions/003-rendered-or-exact-is-a-way-of-viewing.md)):

| Option | Built | Verdict |
| --- | --- | --- |
| View As (Preview, Source) ticked in ⋯, kept per file | Yes | **Chosen**: Files' ⋯ chooses its view the same way (measured) |
| A segmented control above the text | Framework7 design | Rejected for reading (a row on every page for a rare choice); kept in the editor, where the switch is frequent |

Editing ([decision 006](../decisions/006-the-editor-takes-the-whole-window.md)):

| Option | Built | Verdict |
| --- | --- | --- |
| Full-window editor, Cancel and Save, Write and Preview under the bar, size at the foot | Yes | **Chosen** |
| A form sheet on iPad | No, reasoned | Rejected: about 540 pt wraps most fixed-width lines |
| Editing in place on the file's page, as Notes | No, reasoned | Rejected: story 002 asks that reading can't change anything by accident |

Deleting ([decision 004](../decisions/004-deleting-asks-first.md)): asks first, from ⋯, anchored on ⋯ on iPad (built;
the first pass attached it to the page and the iPad popover pointed at the list, so it moved). Feedback
([decision 005](../decisions/005-results-show-where-they-happen.md)): no toasts or banners; a refused save is an alert.

## The design

### What never changes

One solid bar with a small title on every screen (rules 1 and 2); search on the page under the list's bar (rule 3);
the primary action outermost at the trailing edge, ⋯ beside it (rule 4); places on the grey ground in rounded groups,
text on white (rule 10); no toasts (rule 18); system blue tint; SF Symbols the kit bundles (`book`, `tag`, `plus`,
`ellipsis.circle`, `doc.text`, `doc.plaintext`, `pencil`, `doc.badge.plus`, `trash`, `doc.on.doc`, `doc.richtext`,
`chevron.left.forwardslash.chevron.right`, `arrow.up.left.and.arrow.down.right`, `arrow.down.right.and.arrow.up.left`,
`exclamationmark.triangle`, `magnifyingglass`).

### iPhone

The app opens on All Skills, with the Library behind its back button. The Library is a page in the stack: each row has
its symbol, name, grey count and a chevron, and none stays highlighted (rule 11, as Assistants' Lists; decision 008).

<img src="../prototype/screens/iphone-list.png" width="200" alt="All Skills: the search field under the bar, six skills each with its name over a grey line of its description, and 6 skills at the foot. Library back button, + top right."> <img src="../prototype/screens/iphone-library.png" width="200" alt="The Library: All Skills with its count and a chevron, then Tags: operations, quality, release, writing, each with a grey count and a chevron; no row highlighted."> <img src="../prototype/screens/iphone-tag.png" width="200" alt="The release tag: two skills, titled release."> <img src="../prototype/spec/iphone-16-pro/no-results.png" width="200" alt="Searching zebra: No Results for zebra.">

<img src="../prototype/screens/iphone-skill.png" width="200" alt="release-check: Description, then Details (Name, Version, Author, Tags) as label and value rows, then Files: SKILL.md (Instructions, 23 lines), checks.md, rollout.md, scripts/verify-links.sh, and Add File."> <img src="../prototype/spec/iphone-16-pro/skill-menu.png" width="200" alt="The skill's ⋯ menu: Rename Skill, Add File, then Delete Skill in red."> <img src="../prototype/screens/iphone-delete-skill.png" width="200" alt="Delete release-check? Agents given this skill earlier keep their copy. You can't undo this. Delete Skill in red, Cancel."> <img src="../prototype/screens/iphone-skill-no-front-matter.png" width="200" alt="scratch: No description, Name only, and a footer saying SKILL.md has no front matter and what to add.">

<img src="../prototype/screens/iphone-file.png" width="200" alt="SKILL.md rendered: headings, a numbered list, a code block, bold text. Back to release-check, ⋯ and Edit."> <img src="../prototype/screens/iphone-file-source.png" width="200" alt="checks.md as source: numbered lines, a long URL wrapping with its number beside its first line."> <img src="../prototype/spec/iphone-16-pro/file-menu.png" width="200" alt="The file's ⋯: Preview ticked and Source, then Copy and Rename File, then Delete File in red."> <img src="../prototype/screens/iphone-editor.png" width="200" alt="The editor: Cancel, SKILL.md, Save (unavailable); Write and Preview; the text in a fixed-width face; 23 lines · 516 characters at the foot.">

<img src="../prototype/spec/iphone-16-pro/discard.png" width="200" alt="Cancel with changes: Discard Changes in red, Keep Editing."> <img src="../prototype/spec/iphone-16-pro/save-error.png" width="200" alt="Couldn't Save: the node is busy, your text is still here. OK."> <img src="../prototype/screens/iphone-new-skill-invalid.png" width="200" alt="New Skill with Release Check! typed: the name in red and one red sentence giving the rule and an example; Add unavailable."> <img src="../prototype/screens/iphone-failed.png" width="200" alt="Skills Didn't Load on the grey ground under the search field: the reason and Try Again. Library back button, + top right.">

### iPad

Three columns as iPadOS Notes (rule 19): at rest the list beside the skill; the sidebar button shows the Library; Full
Screen gives the skill the window. Add Skill is top right of the rightmost panel, with or without a skill open (rule 20).
A file opens in the skill's column, with Edit as that page's primary action (see Known limits), and keeps the expand
arrows beside its back button, so a long file takes the window in one step (story 014, decision 008).

<img src="../prototype/screens/ipad-list.png" width="300" alt="iPad: the list beside No Skill Open, + top right of the right panel."> <img src="../prototype/screens/ipad-skill.png" width="300" alt="iPad: release-check selected in the list, its page beside it with the expand arrows at its leading edge and ⋯ and + at its trailing edge."> <img src="../prototype/screens/ipad-library.png" width="300" alt="iPad: the Library as a third column, All Skills highlighted.">

<img src="../prototype/screens/ipad-file.png" width="300" alt="iPad: SKILL.md rendered in the right column; Back, then the expand arrows, at the leading edge of its bar; ⋯ and Edit trailing."> <img src="../prototype/screens/ipad-file-full-screen.png" width="300" alt="iPad: SKILL.md over the whole window; back to release-check, then the collapse arrows."> <img src="../prototype/screens/ipad-editor.png" width="300" alt="iPad: the editor over the whole window."> <img src="../prototype/screens/ipad-delete-skill.png" width="300" alt="iPad: the delete question as a popover from ⋯.">

### States

| State | Shown | Launch |
| --- | --- | --- |
| Many skills | list, count at the foot | none |
| A tag | its skills, titled with the tag | `-tag release` |
| Searching, matches | the matching skills | `-query evidence` |
| Searching, none | No Results for “…” | `-query zebra` |
| No skills | No Skills, what a skill is, how to add one, on the list's grey ground; search and + kept | `-empty` |
| Didn't load | Skills Didn’t Load, the reason, Try Again, on the list's grey ground; search and + kept | `-failed` |
| A skill / long name / no front matter | its page | `-skill 1` / `-skill 4` / `-skill 6` |
| A file rendered / as source / not Markdown | its page | `-skill 1 -file SKILL.md` / `-file checks.md -source` / `-skill 3 -file rubric.txt` |
| Editing / previewing / with changes / refused | the editor | `-edit SKILL.md` / `-preview` / `-dirty` / `-save-error` |
| New Skill / invalid name / New File / Rename | a sheet, the field focused | `-new` / `-name "Release Check!"` / `-new-file` / `-rename` |
| Asking to delete | the question | `-skill 1 -delete` |
| The Library (iPhone) | its page | `-library` |
| Full Screen (iPad) | the skill or file over the whole window | `-full-screen` |

The smallest supported size is 320 pt wide (the index); the prototype was run at 393 pt (iPhone 16 Pro) and in the iPad
(7th generation)'s columns, the narrowest 320 pt (the list column).

## Verify

| Check | iPhone 16 Pro, 18.6 | iPad (7th generation), 18.6 |
| --- | --- | --- |
| `-selftest`, the model's rules | 19 of 19 PASS | (the same model) |
| Driven flows (UI test, real taps and typing) | 11 of 11 PASS | 13 of 13 PASS |
| Every spec screen captured, light and dark looked at | 24 screens dark; 12 light | 24 screens dark; 13 light |
| Contrast | see Define | see Define |

Found and fixed while verifying: the delete question on iPad pointed at the list (moved onto ⋯); in Full Screen the
system's sidebar button sat beside the collapse arrows (removed while expanded); Add Skill showed on iPad when the skills
hadn't loaded (hidden); a pushed file didn't receive the expand arrows (SwiftUI doesn't hand a stack's environment to
its destinations: now passed in); a Library button's name took the tint (now the label colour); Rename's Done was available with nothing changed (now unavailable until the name or path
changes, as Contacts' Done).

## Independent review

A senior UX designer reviewed the prototype and its spec against the style guide (vault, prototype and style guide only,
not `src/` or `app/`). Fix round 1 (the list keeps search and + when empty or failed) is decision 007; fix round 2 is
below and decision 008.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| Fix round 2 (senior UX): the iPhone Library had no chevrons and All Skills drawn selected | `spec/iphone-16-pro/library.png` | Fixed: chevrons, no highlight on iPhone; the iPad column unchanged (decision 008) |
| Fix round 2 (senior UX): a file on iPad had no expand button | `spec/ipad-7th-generation/file.png` | Fixed: the arrows beside Back, after it as iPadOS 18 Files places its sidebar button (decision 008) |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| The window | `nc-app`; on iPad `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` per column, the phone's in `compact` | Patterns/iPad split view | 5, 8, 13 to 15, 19 |
| Library | `nc-screen title="Library"` (grouped), `nc-list` › `nc-section` (no header) › `nc-row text="All Skills" symbol="book" value accessory="chevron"`; `nc-section header="Tags"` › an `nc-row symbol="tag" value accessory="chevron"` per tag (`data-testid="tag-<tag>"`). In the iPad places column: no chevron, and the open place `current` | Patterns/Notes app (Folders), Lists, iPad split view | 10, 11, 19 |
| All Skills / a tag | `nc-screen title` (grouped), `nc-search placeholder="Search"`, `nc-list` › `nc-section footer="6 skills"` › `nc-row text subtitle current` per skill (`data-testid="skill-<id>"`); `nc-bar-item image="plus" aria-label="Add Skill"` (iPhone only, `data-testid="add-skill"`) | Patterns/Notes app (notes), Search | 3, 4, 11 |
| Empty, no results, failed | `nc-content-unavailable-view` (`book`; `magnifyingglass`; `exclamationmark.triangle` with Try Again) | Patterns/Search | 18 |
| A skill | `nc-screen title=<name>` (grouped); `nc-section header="Description"` › a row of wrapping text; `nc-section header="Details"` › `nc-row text value` per field; `nc-section header="Files"` › `nc-row symbol="doc.text" text subtitle accessory="chevron"` per file (`data-testid="file-<path>"`), `nc-row action text="Add File"`, footer for no front matter; bar: `nc-bar-item image="ellipsis.circle"` (`data-testid="more"`) with `nc-action`s Rename Skill, Add File, an inline group with Delete Skill `destructive`; iPad: the expand `nc-bar-item` leading and Add Skill outermost trailing | Patterns/Detail, Menus | 4, 10, 19, 20 |
| A file | `nc-screen title=<path> ground="plain"`, `nc-content` with the rendered Markdown, or the source with line numbers (app-local); bar: iPad: the expand `nc-bar-item` leading, after the back button; `nc-bar-item title="Edit"` outermost (`data-testid="edit"`), ⋯ with `nc-action title="View As" single inline` › Preview, Source; Copy; Rename File; Delete File `destructive` | Patterns/Detail, Menus | 4, 10, 18 |
| Delete questions | `nc-alert-controller` as an action sheet (iPhone) or a popover from ⋯ (iPad) | Patterns/Sheets and alerts | 18 |
| New Skill, Rename Skill, New File, Rename File | `nc-sheet` (medium detent) with an `nc-stack`: Cancel leading, Add or Done trailing (unavailable until valid), text fields in `nc-list` sections, the rule or refusal in the section footer, red when refused; the field `autofocus` | Patterns/Sheets and alerts | 16, 18 |
| Editor | `nc-sheet` with `modalPresentationStyle="fullScreen"`: Cancel and Save in its bar; a segmented control Write and Preview under the bar (Markdown only); a fixed-width text view (`data-testid="editor-text"`); the size line at the foot; Cancel with changes asks with an action sheet; a refused save is an `nc-alert-controller` alert | Patterns/Sheets and alerts | 16 to 18 |

Keyboard and assistive technology: Escape is Cancel in sheets and the editor (story 006); every bar button has a
spoken name (Add Skill, More, Edit, Full Screen, Exit Full Screen); symbols in rows are decoration beside their text.

Where the design differs from the shell or style guide:

- **Edit, not Add Skill, is outermost on a file's page on iPad.** Rule 20 puts the primary action of the rightmost
  panel there; a file is a step inside the skill, whose own page keeps Add Skill. (Judgement.)
- **The editor's size line sits at its foot, not in a toolbar**: plain text on the page's ground, as Files' count.

## Known limits and decisions needed

- **Secondary text contrast in light:** iOS's secondary label is 3.4:1 on white and 3.3:1 on the grey ground (measured
  from the colours), under 4.5:1; the light refusal red is 3.2:1. Dark passes (5.0 to 6.4:1). Every house app shares
  this: a house decision.
- **iPad portrait with the Library shown** squeezes the right column to about 100 pt, as Chats' does (measured: "No Skill
  Open" wraps to three lines). iPadOS Notes overlays its sidebar in portrait; unproven on the simulator.
- **A long back title** gives way to "Back" when it doesn't fit beside the file's title (UIKit's own rule; measured with
  `deploy-check` and `notes/steps.md`).
- Not built in the prototype: hardware-keyboard Escape, reconnecting (story 001), a save into a skill deleted elsewhere
  (008, in the model's self-test only), and a file over 200,000 characters (in the self-test only).
- Needed from the product owner: approval of decisions 001 to 006, and the index's open questions.

## Related

- Story: [Browse skills](../stories/001-browse-skills.md)
- Story: [Read a skill and its files](../stories/002-read-a-skill.md)
- Story: [Find a skill](../stories/003-find-a-skill.md)
- Story: [Add a skill or a file](../stories/004-add-a-skill.md)
- Story: [Rename a skill or a file, and remove a file](../stories/005-edit-a-skill.md)
- Story: [Keep or discard unsaved changes](../stories/006-keep-or-discard-changes.md)
- Story: [Delete a skill](../stories/007-delete-a-skill.md)
- Story: [Recover from a failure](../stories/008-recover-from-a-failure.md)
- Story: [Edit a file](../stories/011-edit-a-file.md)
- Story: [Browse by tag](../stories/012-browse-by-tag.md)
- Story: [Copy a file's text](../stories/013-copy-skill-text.md)
- Story: [Give a skill the whole window](../stories/014-give-a-skill-the-whole-window.md)
- Design: [Skills API](002-skills-api.md)
- Decision: [Files is the nearest iOS 18 app](../decisions/001-files-is-the-nearest-ios-app.md)
- Decision: [A skill opens on its details and files](../decisions/002-a-skill-opens-on-its-details-and-files.md)
- Decision: [Rendered or exact text is a way of viewing](../decisions/003-rendered-or-exact-is-a-way-of-viewing.md)
- Decision: [Deleting asks first](../decisions/004-deleting-asks-first.md)
- Decision: [Results show where they happen](../decisions/005-results-show-where-they-happen.md)
- Decision: [The editor takes the whole window](../decisions/006-the-editor-takes-the-whole-window.md)
