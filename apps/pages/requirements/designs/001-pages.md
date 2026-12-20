---
type: design
---

# Pages

## How it was designed

The design is the SwiftUI prototype in [`prototype/`](../prototype/), run on the iOS 18.6 simulators (iPhone 16 Pro,
iPad 7th generation), in light and dark. Every image here is captured from it: the light baselines in
`prototype/screens/`, the dark ones (with each screen's controls and frames) in `prototype/spec/<device>/`, written by
`bun run spec:extract`. It was designed from the stories, the decisions and the house style
(`packages/shell/STYLE-GUIDE.md`), not from the implementation. The earlier Liquid Glass and macOS prototypes were
replaced, not copied.

Evidence is labelled **Measured** (the simulator, the spec extractor or a script showed it), **Judgement** (reasoned,
untested) or, for the independent review, **Reviewed**.

## Discover

- **Who:** a person running a NeoCloud node who shares folders of static files on their network; agents that publish
  what they made (the API, [designs/002](002-pages-api.md)).
- **Context:** iPhone and iPad, portrait and landscape, touch and hardware keyboard, light and dark. Mostly glanced at
  (is it serving?), sometimes configured (add, edit, port, Docker).
- **Nearest iOS 18 app: Settings** ([decision 003](../decisions/003-pages-follows-settings.md)), its Wi-Fi page in
  particular: the state of the whole first, the networks below, a network's page with its switch, values and a red
  action. Where Settings doesn't answer, Contacts does (asking before discarding or removing), shown on the simulator.
- **Docs patterns:** Patterns/Settings app (rows, switches, choices, values, destructive), Patterns/Lists, Patterns/Row
  actions (swipe), Patterns/Search and empty states, Patterns/Sheets and alerts, Patterns/iPad split view.

## Define

Principles:

1. The state is the first thing you see, in words.
2. A site's row says what it needs to: where it is reached, or why it isn't.
3. Every page is a Settings page: white rows in grey groups, values in grey, actions in blue, the red action last.
4. Nothing changes without the person seeing where; nothing is lost without asking.
5. iPad is the same app, side by side: places, the sites, the open site.

| Criterion | Story / NFR | Result |
| --- | --- | --- |
| The server's state readable on the list, in words | 001, 009 | **Measured:** the list's first group says it on every state screen (`list`, `stopped`, `rebuilding`, `docker-down`, `all-off`, `stale`). |
| Every site's line says addresses or why not | 002, 010 | **Measured:** `list` shows addresses, "Off", "The folder is not there." |
| Targets at least 44 pt | NFR | **Measured** from the specs: rows, switches and form rows ≥ 44 pt; the log's Try Again was 18 pt tall and was enlarged to 44 pt. Bar buttons are the system's (their drawn frames 30 pt, hit areas larger). |
| Warning text 4.5:1 | NFR | **Measured:** the system red is 3.2:1 on the light grouped ground, so warnings use #D70015 (4.8:1) and #FF6961 in dark (7.4:1 on black, 6.0:1 on a row). |
| Nothing cut off | NFR | **Measured:** no token leaves the window in any spec (the only ones are the system's unnamed dimming views behind sheets and popovers). The longest name truncates in the list and wraps on its page. |
| Light and dark | NFR | **Measured:** captured in both. |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| The app's shape | Settings (chosen, built); Contacts as Assistants (reasoned); Messages as Chats (reasoned) | Settings: sites are things you configure and switch. [Decision 003](../decisions/003-pages-follows-settings.md). |
| Places | Sites by state (All, On, Off, Missing Folder) and the server's pages (Log, Settings) (built); no places, two columns (reasoned) | Places: rule 19, the same three columns as Chats and Assistants, and filters help at 100 sites. |
| Where the status lives | The list's first group (built); a places row (reasoned); a bottom bar (reasoned, rule 4 against) | The list: seen first on iPhone and beside the site on iPad; a problem replaces it, with Try Again under it. |
| On/off from the list | Row switch; switch and ⓘ; swipe (built) | Swipe right, full swipe in one step; the switch leads the site's page. [Decision 005](../decisions/005-turn-on-or-off-from-the-list-by-swiping.md). |
| A site's state at a glance | Settings tile per row: blue globe, grey when off, orange warning when the folder is missing (built) | Never colour alone: the second line says it too. |
| Addresses | Blue action rows (built); values with ⓘ (reasoned) | Settings' action rows: one tap opens the address (story 003). |
| Remove | Alert (old stories); action sheet / popover from the button (built) | **Measured** on iOS 18.6: Contacts' Delete Contact is an action sheet with Cancel on iPhone and a popover anchored to the button on iPad. Pages says the one line the person needs ("“Blog” is no longer served. Its folder is not touched."). |
| Unsaved changes | Contacts' question (built) | **Measured** on iOS 18.6: Contacts asks "Are you sure you want to discard this new contact?" with Discard Changes (red) and Keep Editing on iPhone; on iPad a popover from Cancel, without Keep Editing. Pages asks the same. A swipe down doesn't dismiss a changed form. |
| The form | Settings' Other Network sheet: name to the left of each field, footers (built) | The refusal replaces its group's footer, in red, and the value's name turns red: which value it is about, not by colour alone (the sentence names it). |
| Settings | Inline fields with their actions in the group (built); a page per value (reasoned) | Save and Revert sit under the port, Connect under the address: each action next to what it acts on, and no bar action that applies to only half the page. |
| The log | Plain ground, monospaced, selectable, starting at the end (built) | Rule 10 (a page of text). |

## The design

| iPhone, light | | | |
| --- | --- | --- | --- |
| <img src="../prototype/screens/iphone-list.png" width="180" alt="All Sites: the server serving 5 sites, then 9 sites with their addresses or states"> | <img src="../prototype/screens/iphone-places.png" width="180" alt="Pages: All Sites, On, Off, Missing Folder with counts; Server: Log, Settings"> | <img src="../prototype/screens/iphone-site.png" width="180" alt="Blog: its switch, two addresses, its folder, Remove Site"> | <img src="../prototype/screens/iphone-site-missing.png" width="180" alt="Portfolio: the folder is not there, in red under its switch"> |
| <img src="../prototype/screens/iphone-new.png" width="180" alt="New Site: Name, Folder, Port, Hostnames, the keyboard up"> | <img src="../prototype/screens/iphone-new-error.png" width="180" alt="New Site refusing port 80a, the Port label and the sentence in red"> | <img src="../prototype/screens/iphone-remove.png" width="180" alt="The question before removing Blog, as an action sheet"> | <img src="../prototype/screens/iphone-stopped.png" width="180" alt="The server is not running, Docker's reason, Try Again"> |
| <img src="../prototype/screens/iphone-settings.png" width="180" alt="Settings: Port for Hostnames with Save and Revert; Docker with This Machine ticked, Address and Connect"> | <img src="../prototype/screens/iphone-log.png" width="180" alt="Log: the server's last lines, monospaced"> | | |

| iPad, light | | |
| --- | --- | --- |
| <img src="../prototype/screens/ipad-site.png" width="260" alt="The sites beside Blog's page; Edit and + top right"> | <img src="../prototype/screens/ipad-places.png" width="260" alt="Three columns: places, the sites, No Site Open"> | <img src="../prototype/screens/ipad-expanded.png" width="260" alt="Blog filling the window, the collapse arrows top left"> |
| <img src="../prototype/screens/ipad-remove.png" width="260" alt="Remove as a popover from Remove Site"> | <img src="../prototype/screens/ipad-settings.png" width="260" alt="Settings in the middle column beside No Site Open"> | <img src="../prototype/screens/ipad-new.png" width="260" alt="New Site as a form sheet"> |

Dark: every state in `prototype/spec/iphone-16-pro/*.png` and `prototype/spec/ipad-7th-generation/*.png`.

**What never changes:** the solid bar with a small title; search on the grouped ground under the bar; white rows in grey
groups; the primary action (+ Add Site) outermost at the top right (the list's bar on iPhone, the rightmost panel on
iPad, rule 20).

**iPhone:** one stack, opening on All Sites with the places back one step (Pages), as Assistants opens on its list. A
site pushes; Log and Settings push from the places.
**iPad:** three columns as iPadOS Notes (rule 19): at rest the sites beside the open site; the sidebar button shows the
places; the expand arrows hide the list. Log and Settings fill the middle column; the open site stays on the right.

| Screen (spec id) | State |
| --- | --- |
| `list` | Serving; nine sites: served, off, a missing folder, a long name |
| `places` | The places, with counts, and which Docker |
| `filter-off`, `filter-missing` | A place's sites |
| `search`, `search-none` | Narrowed by "home"; nothing matches "zebra" |
| `site`, `site-off`, `site-missing` | A served site; an off site (its addresses work once it's on); a missing folder |
| `remove` | The question before removing |
| `new`, `new-error`, `new-refused`, `edit`, `discard` | The form: empty and focused; a port refused as typed; a folder refused by the disk; editing; asked to discard |
| `settings` | Port for hostnames and Docker |
| `log`, `log-failed`, `log-empty` | The log; a failed read keeping the last text; no server |
| `stopped`, `rebuilding`, `docker-down`, `all-off`, `stale` | The server not running; restarting; Docker not answering; every site off; a failed refresh |
| `empty`, `failed`, `unavailable` | No sites; Pages didn't load; this node can't host sites |

Launch arguments open each (`Sources/PagesApp.swift`'s header); `-selftest` checks the stories' rules (**Measured:**
29 of 29 pass).

## Verify

| Check | iPhone 16 Pro | iPad (7th gen.) |
| --- | --- | --- |
| Every spec screen captured, light and dark | **Measured:** 27 dark, 10 light | **Measured:** 27 dark, 6 light |
| Model rules (`-selftest`) | **Measured:** 29/29 | n/a (same model) |
| Contrast of warning text | **Measured:** 4.8:1 light, 7.4:1 dark | same |
| Landscape, Dynamic Type, VoiceOver, hardware keyboard | Not tested | Not tested |
| A swipe on a row | Not captured: XCUITest's swipe on a row opened the site instead (a tap), so the swipe actions are built but unproven on the simulator | same |

## Independent review

Not done yet: no reviewer agent was available in this stage. To do before the build: a read-only review of the vault,
the prototype and the style guide (not `src/` or `app/`), each finding recorded here with its disposition.

## Handoff to the web UI

| Part | Element | Pattern | Rules |
| --- | --- | --- | --- |
| The frame | `nc-app`; on iPad the kit's `nc-split-view-controller` (`tripleColumn`), an `nc-stack` per column | iPad split view | 1, 5, 13, 14, 19 |
| Places | `nc-screen ground="grouped"`, `nc-list` of `nc-row symbol value accessory="chevron"` (testids `place-<id>`); a `Server` section with a footer | Settings app; Lists | 10, 11 |
| The sites | `nc-screen ground="grouped"`, `nc-search` (Dictate), an `nc-section` with the status, an `nc-section header="9 Sites"` of `nc-row symbol tile subtitle accessory="chevron"` (testid `site-<id>`) with `nc-action swipe="leading"` (Turn Off/Turn On) and `swipe="trailing"` (Remove, destructive) | Settings app; Row actions; Search | 3, 10, 11 |
| The status | an `nc-row` with a symbol (or a spinner) and a subtitle; when there's a problem an `nc-row action` "Try Again" under it | Settings app | 18 |
| Add Site | `nc-bar-item image="plus"` (testid `add-site`), the list's on iPhone, the right column's on iPad | | 4, 20 |
| A site | `nc-screen ground="grouped"`: `nc-row accessory="switch"` named by the site (tile and name), footer; `Addresses` of `nc-row action`; `Folder`; `nc-row destructive` "Remove Site" (testid `remove-site`) with its footer; `nc-bar-item` Edit (testid `edit`) | Settings app; Detail | 4, 11, 19 |
| Remove | the kit's action sheet from the button (a popover on iPad), one line and Remove Site | Sheets and alerts | 18 |
| The form | `nc-sheet` with its own bar: Cancel (testid `cancel-site`), the title, Add/Save (testid `save-site`); rows of a label and a kit text field (testids `field-name`, `field-folder`, `field-port`, `field-hostnames`); footers | Sheets and alerts | 16, 17 |
| Discard | the kit's action sheet from Cancel: the question, Discard Changes, Keep Editing | Sheets and alerts | |
| Settings | `nc-screen ground="grouped"`: a field row, `nc-row action` Save and Revert; `nc-row accessory="checkmark"` This Machine; the remote address; a field row; `nc-row action` Connect | Settings app | |
| Log | `nc-screen ground="plain"` with `nc-content`, monospaced, selectable, scrolled to the end | Detail | 10 |
| Empty, failed, unavailable, no log | the kit's `nc-content-unavailable-view` | Search and empty states | |

**Where the design overrides the style guide:** none known. The search field keeps the prototype's spacing (the open
question the style guide lists for Chats and Assistants).

**Gaps in the shell:** none needed new: a switch row with a tile is `nc-row accessory="switch" symbol tile`. The form's
label-and-field row is the app's own from kit atoms, as Assistants' `Form.svelte`; a second app needing it would make it
shared.

**Keyboard and assistive technology:** the switch is named by the site; tiles and the status symbol are hidden from
assistive technology, the words carry the state; Escape on a changed form asks, as Cancel.

## Known limits and decisions needed

- White on the orange tile is 2.2:1 and the green status tick 2.2:1 against a white row, as Settings' own tiles; neither
  stands alone (the words say it). The tint on a light row is 4.0:1, iOS's own blue.
- Landscape, Dynamic Type, VoiceOver and hardware keyboards are untested.
- The swipe actions are unproven on the simulator (see Verify).
- No independent review yet.
- For the product owner: whether on/off needs a visible control in the list as well as the swipe (decision 005), and
  how hosting is turned on for a node that can't host (story 019).

## Related

- Story: [See what the server is doing](../stories/001-see-what-the-server-is-doing.md)
- Story: [Browse sites](../stories/002-browse-sites.md)
- Story: [Open a site's address](../stories/003-open-a-sites-address.md)
- Story: [Add a site](../stories/004-add-a-site.md)
- Story: [Edit a site](../stories/005-edit-a-site.md)
- Story: [Turn a site on or off](../stories/006-turn-a-site-on-or-off.md)
- Story: [Remove a site](../stories/007-remove-a-site.md)
- Story: [Keep or discard unsaved changes](../stories/008-keep-or-discard-unsaved-changes.md)
- Story: [Fix a server that is not serving](../stories/009-fix-a-server-that-is-not-serving.md)
- Story: [Know when a folder is missing](../stories/010-know-when-a-folder-is-missing.md)
- Story: [Set the port for hostnames](../stories/011-set-the-port-for-hostnames.md)
- Story: [Choose which Docker](../stories/012-choose-which-docker.md)
- Story: [Read the server's log](../stories/013-read-the-servers-log.md)
- Story: [Find a site](../stories/014-find-a-site.md)
- Story: [Recover from a failed load](../stories/015-recover-from-a-failed-load.md)
- Story: [Use Pages on any NeoCloud node](../stories/019-open-the-pages-workspace-on-neocloud.md)
- Decision: [Pages follows iOS 18 Settings](../decisions/003-pages-follows-settings.md)
- Decision: [A site is turned on or off from the list by swiping](../decisions/005-turn-on-or-off-from-the-list-by-swiping.md)
- Decision: [The server is one container, rebuilt on every change](../decisions/002-one-server-rebuilt-on-every-change.md)
- Decision: [Folders are checked only on this machine's Docker](../decisions/004-folders-checked-only-on-this-machine.md)
