---
type: design
---

# Projects

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/), built for iPhone and iPad on iOS 18.6 in the
house style (`packages/shell/STYLE-GUIDE.md`), and laid out as Chats' prototype. Every image here is captured from it on
the simulators by `bun run spec:extract` (iPhone 16 Pro and iPad (7th generation), iOS 18.6, dark, as the spec asks);
light was checked by eye on the iPhone and iPad screens listed under [Verify](#verify). The earlier macOS prototype
(Liquid Glass) was not copied: the screens were redesigned from the revised stories. The implementation (`src/`, `app/`)
was not read.

Evidence is labelled **Measured** (the self-test, the extraction or a screenshot showed it), **Reviewed** (an
independent reviewer confirmed it) or **Judgement** (reasoned, untested).

## Discover

- **Who.** One person running their own work on NeoCloud from a phone or a tablet, with agents reading and changing the
  same issues and pages (index, assumptions).
- **Nearest iOS 18 app: Reminders** ([decision 001](../decisions/001-nearest-app-is-reminders.md)). Projects are its
  lists (a colour tile, a name, a count of what is open); a project's issues are a list's reminders in sections by
  status; the board is its View as Columns; an issue's fields are a reminder's details. Pages follow Notes (the house
  Notes demo), and editing a page follows Contacts' Edit, Cancel and Done.
- **Patterns** (`packages/docs/src/patterns/`): Reminders app (lists with colours, adding in place), Lists, Detail,
  Menus, Search, Sheets and alerts, Swipe actions and context menus, iPad split view.
- **Context of use.** iPhone and iPad, portrait and landscape, touch and hardware keyboard, light and dark.

## Define

Principles:

1. **Where the work stands, at a glance.** A project opens on its issues by status, with counts.
2. **Capture in one step.** A new issue is a title typed in place; nothing else is asked.
3. **Reading is quiet; writing is on purpose.** A page opens to read; Edit gives it room.
4. **Nothing typed is lost.** Limits stop typing rather than refuse it; leaving with changes asks; an agent never
   overwrites a draft.
5. **The house, then iOS 18.** One solid bar, small titles, add top right, places on grey, three columns on iPad.

Success criteria, with results:

| Criterion | Story / NFR | Result |
| --- | --- | --- |
| Every story's rules hold | 001 to 021 | **Measured**: `-selftest`, 71 checks, all pass |
| Every screen reachable by launch argument, and captured | 022 | **Measured**: 20 screens on each device, no capture problems |
| Nothing scrolls sideways but the board's statuses and code | NFR sizes | **Measured** (screenshots `long`, `long-page`): long titles wrap or cut, a long address and an unbroken word break, code scrolls in its box |
| Targets of at least 44 points | NFR touch | **Measured** for rows and the page's buttons (spec frames); the bar's buttons are the system's |
| Contrast 4.5:1 for text | NFR light and dark | **Judgement**: only system label colours on system grounds are used; not computed |
| Dynamic Type, VoiceOver, hardware keyboard | NFR | **Not tested** |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| How a project shows issues and pages | (a) a segmented control under the bar, Issues and Pages; (b) Mail-style: each project a section of places (Issues, Pages) in the first column; (c) a project page of places (Board, Pages) before the lists | **(a)**, built. A project stays one place with one count (story 001); the choice sits on the page's ground where the house puts search (rule 3). (b) and (c) reasoned only: they add a level or split a project in two. |
| How statuses are seen | (a) sections, one after another; (b) columns side by side; (c) both, chosen in ⋯ | **(c)**, built, as Reminders' View as List and View as Columns; each project remembers its choice. The list is the default: it reads on every width. |
| Where an issue is edited | (a) a pushed form (iPhone) and the item column (iPad); (b) a details sheet, as Reminders | **(a)**, built: the house's three columns (rule 19) give the issue the rightmost panel; a sheet would leave it empty. |
| Adding an issue | (a) a field in place at the end of To Do, Done in the bar; (b) a sheet | **(a)**, built, as the docs' Reminders pattern (Adding). |
| Moving an issue | drag; the row's menu (Move to …); the Status pop-up in the issue | All three, built. No undo banner ([decision 002](../decisions/002-no-undo-banner.md)). |
| Finding an issue | (a) search on Projects, across projects; (b) the old Issues tab | **(a)**, built ([decision 004](../decisions/004-find-by-search.md)). |
| Pages under pages | (a) an indented tree in the list, and "Pages Under It" at the end of a page; (b) drill-down only | **(a)**, built: the tree shows which sit under which (story 010). |
| Deleting | project: an alert (Reminders' Delete List); issue and page: an action sheet from their red button (Contacts' Delete Contact) | Built. On iPad the action sheet points at its button. |

## The design

### iPhone

| Projects | A project's issues | As columns | An issue |
| --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/projects.png" width="180" alt="Projects: five projects, each a colour tile, name and open count, under a search field"> | <img src="../prototype/spec/iphone-16-pro/issues.png" width="180" alt="Website: Issues chosen; To Do, In Progress and Done sections with counts"> | <img src="../prototype/spec/iphone-16-pro/columns.png" width="180" alt="Website as columns: To Do beside In Progress, which peeks"> | <img src="../prototype/spec/iphone-16-pro/issue.png" width="180" alt="WEB-1: title, status, type, priority, description, Delete Issue"> |

| Pages | A page | Editing | New page |
| --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/pages.png" width="180" alt="Website's pages as a tree, subpages indented"> | <img src="../prototype/spec/iphone-16-pro/page.png" width="180" alt="Design page read, with Pages Under It"> | <img src="../prototype/spec/iphone-16-pro/page-editing.png" width="180" alt="Design page being edited, Cancel and Done"> | <img src="../prototype/spec/iphone-16-pro/new-page.png" width="180" alt="A new page with its title focused and the keyboard up"> |

| Adding an issue | ⋯ | New Project | Search |
| --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/adding.png" width="180" alt="A New Issue field at the end of To Do, Done in the bar"> | <img src="../prototype/spec/iphone-16-pro/project-menu.png" width="180" alt="The project's menu: View as List, View as Columns, Delete Project"> | <img src="../prototype/spec/iphone-16-pro/new-project.png" width="180" alt="New Project: Name, Key, the colour it gets"> | <img src="../prototype/spec/iphone-16-pro/search.png" width="180" alt="Search for pri: an issue and a page"> |

| Delete a project | Delete an issue | Discard changes | Long content |
| --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/delete-project.png" width="180" alt="Alert: Delete Website? with its issue and page counts"> | <img src="../prototype/spec/iphone-16-pro/delete-issue.png" width="180" alt="Action sheet: Delete Fix the footer links?"> | <img src="../prototype/spec/iphone-16-pro/page-discard.png" width="180" alt="Action sheet: Discard Changes, Keep Editing"> | <img src="../prototype/spec/iphone-16-pro/long.png" width="180" alt="A project with long titles and an unbroken word, wrapped"> |

| Empty | Empty project | Didn't load | Long page |
| --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/empty.png" width="180" alt="No Projects, with New Project"> | <img src="../prototype/spec/iphone-16-pro/empty-project.png" width="180" alt="Garden: No Issues"> | <img src="../prototype/spec/iphone-16-pro/failed.png" width="180" alt="Projects Didn't Load, Try Again"> | <img src="../prototype/spec/iphone-16-pro/long-page.png" width="180" alt="A long page: a long address breaks, code scrolls in its box"> |

### iPad

| At rest | An issue open | A page open | Editing |
| --- | --- | --- | --- |
| <img src="../prototype/spec/ipad-7th-generation/issues.png" width="220" alt="iPad: Website's issues beside No Issue Open, add top right"> | <img src="../prototype/spec/ipad-7th-generation/issue.png" width="220" alt="iPad: the list beside WEB-1"> | <img src="../prototype/spec/ipad-7th-generation/page.png" width="220" alt="iPad: pages beside the Design page, Edit then add top right"> | <img src="../prototype/spec/ipad-7th-generation/page-editing.png" width="220" alt="iPad: the Design page being edited"> |

| Projects shown | Search | Delete a project | No projects |
| --- | --- | --- | --- |
| <img src="../prototype/spec/ipad-7th-generation/projects.png" width="220" alt="iPad: the projects column shown, Website highlighted as open, beside its issues"> | <img src="../prototype/spec/ipad-7th-generation/search.png" width="220" alt="iPad: pri typed in the projects column's search, an issue and a page found"> | <img src="../prototype/spec/ipad-7th-generation/delete-project.png" width="220" alt="iPad: Delete Website? alert over the list and the item panel"> | <img src="../prototype/spec/ipad-7th-generation/empty.png" width="220" alt="iPad: No Projects in the list column titled Projects; the item panel blank with New Project top right"> |

What changes per screen: the bar's title (Projects, the project's name, an issue's key, nothing over a page) and its
items. What never changes: the solid bar with a small title, the add button as the outermost trailing item, the grey
ground for lists and forms, the white ground for a page.

**iPhone** is one stack: Projects › a project (Issues or Pages) › an issue or a page › a page under it. **iPad** is
three columns as iPadOS Notes (rule 19): Projects (hidden at rest; the list's sidebar button shows it), the project, and
the open issue or page, whose bar has the expand button leading and the add button top right (rule 20), also beside a
page's Edit (Edit, then add outermost) and also when nothing is open. Choosing a project or a search result in the
projects column hides it again, so the list and the item sit side by side. With no project to show (none yet, or they
didn't load) the list column, titled Projects, says why, and the item panel is blank with New Project top right
(disabled when they didn't load) ([decision 007](../decisions/007-ipad-with-no-project.md)). On iPhone the project's
bar is ⋯ then add, add outermost (rule 4), as Chats' ⋯ then compose. The smallest
size is a 320-point-wide phone; the layout has no breakpoint of its own besides the split view's.

| State | Launch arguments |
| --- | --- |
| Projects, search, New Project | none, `-search pri`, `-new-project`; the spec taps Show Sidebar first (iPad) and New Project |
| A project's issues: list, columns, adding, ⋯, delete | `-project WEB`, `-columns`, `-adding`, tap More, `-delete-project` |
| An issue, deleting it | `-issue WEB-1`, tap Delete Issue |
| Pages, a page, editing, discarding, new | `-pages`, `-page WEB/1`, `-edit`, `-dirty` then Cancel, `-new-page` |
| An agent changed the page; it was deleted | `-page WEB/4 -stale`, `-page WEB/4 -gone` (not in the spec) |
| No projects, an empty project, didn't load, a failed move | `-empty`, `-project GDN`, `-failed`, `-error` (not in the spec) |
| Long content | `-project LONGK`, `-page LONGK/1` |

## Verify

| Check | How | Result |
| --- | --- | --- |
| Story rules | `xcrun simctl launch --console-pty <iPhone> dev.neocloud.projects.prototype -selftest` | **Measured**: ALL PASS (71 checks) |
| Every screen, iPhone 16 Pro, dark | `bun run spec:extract -- --udid …` | **Measured**: 20 screens, no problems |
| Every screen, iPad (7th generation), dark | `bun run spec:extract -- --device "iPad (7th generation)" --udid …` | **Measured**: 20 screens, no problems, 20 different images (checked by MD5: no two captures alike) |
| Places at launch on iPad, iOS 18 | Reminders launched on the iPad (7th generation), iOS 18.6 | **Measured**: Reminders opens with its lists and search shown beside the open list. Not followed: rule 19 keeps places hidden at rest; the spec shows them with Show Sidebar |
| Light | screenshots of Projects, issues, pages, an issue, editing, New Project, adding, delete, search on iPhone; rest and three columns on iPad; after review round 1, iPad no projects and a page open (Edit then add) | **Measured** by eye: no clipped or invisible text |
| Delete's question on iPad | iPad `delete-issue` | **Measured**: first pointed at the form's edge; moved onto the button, now points at it |
| Landscape, Dynamic Type, VoiceOver, hardware keyboard, drag and drop | | **Not tested**: drag needs a pointer the capture doesn't drive |
| iOS 18 Reminders' columns and sections, Contacts' discard sheet | the iOS 18.6 simulator | **Not proven**: the simulator panel's access wasn't granted while the user was away, so built-in apps weren't driven; these follow iOS 18 from knowledge (Judgement) |

## Independent review

Not done: no reviewer was available in this stage. To do before implementation: a read-only reviewer with the vault, the
prototype and the style guide, not this page's conclusions.

Senior UX review, round 1:

| Finding | Evidence | Disposition |
| --- | --- | --- |
| iPhone project bar had + left of ⋯ (rule 4, Chats) | `iphone-16-pro/issues.png` and the rest | **Fixed**: ⋯ then add, add outermost |
| iPad page bar read "+ Edit" (rule 20) | `ipad-7th-generation/page.png` | **Fixed**: Edit, then add outermost; Cancel and Done replace both while editing |
| iPad projects, search and delete-project were the same image as issues | MD5 of the PNGs | **Fixed**: projects and search tap Show Sidebar (the places column shown, Website highlighted, search in it); the delete alert was swallowed by the hidden projects column, which also presented it: one alert now, presented by the window. The alert is raised from the project's ⋯, where the web reaches it, so the projects column stays hidden there |
| iPad empty said "No Issue Open", had no add and no list title (rule 20) | `ipad-7th-generation/empty.png` | **Fixed**: list column titled Projects with No Projects; item panel blank with New Project top right. The same for didn't load, with New Project disabled ([decision 007](../decisions/007-ipad-with-no-project.md)) |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| The three columns | `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` per column | Patterns/iPad split view | 19, 20 |
| Projects | `nc-screen` (grouped), `nc-bar-item system-item="add"`, `nc-search`, `nc-list` › `nc-section` › `nc-row symbol="folder.fill" tile=<colour> value=<open> accessory="chevron"`, swipe Delete | Patterns/Reminders app (Lists) | 1, 3, 4, 10, 11 |
| Search results | `nc-section header="Issues"/"Pages"`, `nc-row text subtitle` | Patterns/Search | 3, 11 |
| A project | `nc-screen` (grouped), title the project's name; ⋯ then `nc-bar-item add` outermost (add on iPhone only) (⋯: `nc-action` View as List / View as Columns, single; Delete Project, destructive); the kit's `nc-segmented-control` on the ground under the bar (app-local: the shell has no slot for it) | Patterns/Reminders app (A list), Menus | 3, 4 |
| Issues by status | `nc-list` › three `nc-section`s, header "To Do" with the count at the trailing edge (app-local header: the shell's header has no trailing value), `nc-row text subtitle accessory="chevron"`, a context menu (Move to …, Delete), swipe Delete, drag between sections (the kit's drag and drop) | Patterns/Swipe actions and context menus | 11, 18 |
| Issues as columns | app-local: a horizontal scroller of three columns, each a header and an inset group of rows, the next peeking under 3 × 280 points; drag between columns | none (shared need) | 15 |
| Adding an issue | an `nc-row` holding an `nc-text-field` placeholder "New Issue", Done replacing the bar's items | Patterns/Reminders app (Adding) | 4, 16 |
| An issue | `nc-screen` (grouped), title the key; `nc-list` with an `nc-text-field` (title), three rows with pop-up menus (Status, Type, Priority), a text view (Description) with "Updated …" as the footer, a red Delete Issue row; `nc-alert-controller` action sheet from it | Patterns/Detail, Sheets and alerts | 10, 18 |
| Pages | `nc-list` › one `nc-section`, `nc-row text subtitle` indented 20 points per level (app-local: no indentation on `nc-row`) | Patterns/Notes app | 10, 11 |
| A page | `nc-screen ground="plain"`, no title; Edit in the bar (on iPad, then add outermost); the Markdown app-local; Pages Under It as plain rows and a tinted Add Page Under It row | Patterns/Notes app, Detail | 10, 16 |
| Editing a page | Cancel and Done (prominent, disabled until changed and titled) in the bar; `nc-text-field` (title), `nc-text-view` (text, placeholder "Start writing"); the reason as a grey line; Delete Page; Discard Changes / Keep Editing action sheet from Cancel | Patterns/Sheets and alerts | 16, 17, 18 |
| New Project | `nc-sheet` with Cancel and Add; Name, Key, the colour's row; the unmet rule as the section's footer, in red | Patterns/Reminders app (List Info) | 4 |
| Delete a project | `nc-alert-controller` (alert) | Patterns/Sheets and alerts | 18 |
| Empty and failed | the kit's `nc-content-unavailable-view` | Patterns/Search and empty states | 18 |

Where the design overrides the style guide: none known. The segmented control under the bar is not in the guide; it is
placed where rule 3 places search (proposed as a pattern below).

Keyboard and assistive technology: every row is one element read as its title and second line; a project's row reads
its open count; status and priority are words, never colour alone. Return adds an issue and opens the next field; Escape
is Cancel in the editor and New Project.

## Known limits and decisions needed

- **Board on iPad.** The columns share the list's column (about 320 points at rest on an iPad (7th generation)), so one
  status shows with the next peeking. Giving the board the whole window is open in the index.
- **Proposed patterns (seek, don't add):** a segmented control on the ground under the bar; a section header with a
  trailing count; an indented row (`indentation-level`); a board of columns. Each is app-local until the user decides.
- **Not in the spec:** the agent-changed and deleted-elsewhere notices, the failed-move alert, drag states.

## Related

- Stories: [001](../stories/001-browse-projects.md), [002](../stories/002-create-a-project.md),
  [003](../stories/003-delete-a-project.md), [004](../stories/004-see-the-board.md), [005](../stories/005-add-an-issue.md),
  [006](../stories/006-move-an-issue.md), [007](../stories/007-list-all-issues.md), [008](../stories/008-edit-an-issue.md),
  [009](../stories/009-delete-an-issue.md), [010](../stories/010-browse-pages.md), [011](../stories/011-write-a-page.md),
  [012](../stories/012-add-a-page-under-a-page.md), [013](../stories/013-delete-a-page.md),
  [014](../stories/014-keep-or-discard-changes.md), [015](../stories/015-recover-from-a-failure.md),
  [021](../stories/021-keep-in-step-with-agents.md), [022](../stories/022-use-the-fleet-workspace.md)
- Decisions: [001](../decisions/001-nearest-app-is-reminders.md), [002](../decisions/002-no-undo-banner.md),
  [003](../decisions/003-typing-stops-at-the-limit.md), [004](../decisions/004-find-by-search.md),
  [005](../decisions/005-when-changes-are-kept.md), [006](../decisions/006-the-person-wins.md),
  [007](../decisions/007-ipad-with-no-project.md)
- API: [Projects API](002-projects-api.md)
