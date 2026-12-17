---
type: design
status: "PROPOSAL"
---

# Keep the page in sight

**Proposed design for [Notebooks #4](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-notebooks/-/issues/4)** · [Compare windows and replay checks](006-glass.md) · [Study prompts](005-glass-brief.md) · [SwiftUI source](../prototype/Glass/App.swift)

A reader following a reference needs to know which notebook owns the destination. A writer sharing that notebook with an agent needs to know which version is safe to leave. In this study, Studio identifies the space, the document title identifies the page and a floating Read / Write control identifies the mode beside its save state.

The [approved baseline](../approval/index.md), [Phase 2](phase-2.md), [portfolio rulings](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) and [vault criteria](../index.md) remain authoritative. Keep the [portfolio decision](https://flying-dice.atlassian.net/browse/NEOC-580), five representative sessions and any implementation ticket separate.

## Judgement · principles and trade-offs

1. **Keep paper still.** Give prose a solid edge-to-edge surface. A serif title marks Read. The monospaced source and a plain title mark Write. Selectable code scrolls independently. A glass document card would put every paragraph over a changing fill.
2. **Keep context close.** The reference phone says Notebooks. The study shows Studio in the page and keeps a star and More together at the top. A separate floating bookmark above the last backlink would compete for the same space. Distinguish the star from the card’s ribbon by its accessible name and list ordering.
3. **Make the return trip visible.** Related and Linked from use hairline rows with different arrows. The latter includes the source line. Omitting the closing bare link and tag in Launch brief is a reading choice under decision 013. The source retains both.
4. **Keep the mode within reach.** Compare the built top segmented switch with the proposed bottom pair. In one or two columns the pair stays at the bottom above the keyboard. In three columns Write moves it to the upper row to clear the keyboard and predictions on rotation. Neither a full-screen modal editor nor a single icon that changes meaning was built. Both would make it harder to compare the mode and save state at a glance. Measure the cost in visible lines in landscape.
5. **Protect the last change.** Use ordinary content for a persistent conflict message, then a system confirmation naming the affected note. Keep Mine overwrites the outside change. Use Theirs discards local edits. Cancel preserves both choices. Automatic merging and a second editor would change the scope of the product.

## Proposed acceptance wording · awaiting review

| Basis | Proposed check for an approved port |
| --- | --- |
| 001, 006, decision 006 | Start a fresh compact visit at Library. Open a direct note in the reader. Keep name-ordered tags with counts. Preserve the two-pane More menu at 834 and identify the active notebook even when the sidebar closes. |
| 003–005, 015, decisions 001 and 013 | Follow Navigation map and return via Linked from. No task or link activates in code. A tick changes one marker only. A failed tick preserves the original source. |
| 002, 016, decisions 004 and 007 | Keep the same note, selection and editing mode through resize. Show the current save state, character and line counts. Never let the keyboard hide the return control or the caret. Preserve an over-limit draft without saving a prefix. |
| 011 and 016 | Star changes the intended note. A stale response cannot affect the next note. Pause autosave on conflict. Keep the draft until a named choice is confirmed, including after an interruption. |
| Accessibility and overflow | At 360 × 420 and larger, test the entire 44 × 44 pt hit area and keyboard path. Check 4.5∶1 text and 3∶1 graphics in both appearances, with enlarged text, speech and reduced effects. Keep horizontal overflow local to code and tables. |

## Run on a simulator

Use Xcode 27.3, iOS 27.2 simulator runtimes and XcodeGen. From the repository root run the following. Replace the simulator name for iPad.

```sh
cd requirements/prototype/Glass
xcodegen generate
xcodebuild -scheme NotebookStudy -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath /tmp/NotebookStudy build
xcrun simctl install 'iPhone 17' /tmp/NotebookStudy/Build/Products/Debug-iphonesimulator/NotebookStudy.app
xcrun simctl launch --terminate-running-process 'iPhone 17' org.example.NotebookStudy -note
```

Boot the device in Simulator first. Alternatively run the generated scheme in Xcode. This iOS study splits Swift files by responsibility and uses simulator captures and UI tests in place of the earlier single-file macOS renderer. No application package dependency, provider, agent or persistent storage is involved. Relaunch resets every edit. Use invented text only.

| Start | Try |
| --- | --- |
| No flags | All Notes → Launch brief → Navigation map → Linked from → Launch brief. Tap #launch. In a stack reopen the row. Tick the copy task and check its marker in Write. |
| `-note` | Edit the source, move the caret, rotate while typing, return to Read. ⌘E switches mode, ⌘D stars, ⌘S flushes, ⌘N composes. ⇧⌘F opens and focuses search from the Library or reader. |
| Note More | Outside Change supplies a new version. Conflict Demo adds a local sentence if the draft is clean, then supplies another version. Cancel the alert, compare what each choice means, then confirm one. Fail Next Save requires another edit. Fail Next Tick preserves the marker. |
| `-empty` or `-failed` | Compose in an empty Studio. On failure retry with touch or ⌘R. Cancel during the two-second load and wait for any late response. |
| `-installed -note` | Open the mock launcher. Its items only describe a transition. Compare the real launcher fixture in the evidence. |
| `-note -width 360 -height 420` | Constrain a mini. Scroll the last row above the controls. Repeat at 320 × 568. Use `-slowTick` on tablet for the two selection orders. |

## Proposed handover · after approval only

Follow the [Framework7 v9 standard](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47972369) and the [pinned component map](003-framework7-svelte.md). Research the exact component APIs again before planning a port. Keep framework7 and framework7-svelte 9.4.0, Svelte 5.59.2 and the iOS theme. No shared component changes are requested.

| Surface | Candidate composition and tests |
| --- | --- |
| Shared frame | Use the launcher contract, View, Page, PageContent, Navbar and Link. Direct visits own safe areas. Installed visits share the first toolbar and reserve the window menu. Never add the prototype launcher or double the status inset. Test both mount forms, Home, reopening, Reload, Escape and a real resized window. |
| Navigation | Library and results use List and ListItem, Searchbar and a separate Compose Link. Keep the full-screen phone root. Use the existing panel at middle widths or seek approval for Sheet with Done. Verify focus restoration on rotation. Keep More available at 834. |
| Reader | Retain the product Markdown renderer, Checkbox and related ListItems. Preserve the 44 pt row even if the glyph is smaller. Keep the raw source independent of the excerpt and DOM. Preserve the full set of link rules. |
| Modes | Use Toolbar with Segmented and two Button tabs. Put the save status in a live region. Measure the visual viewport, scroll padding, actual selection and keyboard IME composition. Keep one editor mounted through resize. Avoid hiding a focusable text area behind prose. |
| Interruption | Use Popover with menu List, Dialog with named versions and Cancel, Block for persistent errors, Toast for transient feedback and the shared EmptyState for recovery. Invalidate late callbacks on selection, cancellation and teardown. Return focus to the trigger or surviving pane. |
| Material | Use one framework surface per floating group. Leave its children flat. Native refraction, interactive highlights, alert placement and keyboard animations have no parity guarantee. Prefer readable opaque system surfaces when filters are absent or transparency is reduced. Check computed filters on every ancestor and pseudo-element in both engines. |

**Decisions requested.** Keep 700 and 900 as proposed boundaries. Below 700 use one page, from 700 to 899 allocate the list the greater of 265 pt and 32% and open Library as a sheet via More. From 900 scale the first two columns as 204 and 266 per 1032 pt. Confirm the middle-width minimum, sheet versus existing drawer, serif title, star, pinned modes, keyboard space, error colour and recovery placement. A compact screen in landscape can cross into two columns. Use actual content width after safe areas.

**Limits.** The four Studio pages exercise a line-oriented Markdown subset. This build does not specify arbitrary Markdown, full alias/heading and search semantics, title validation, graph, notebook switching, daily notes, rename, delete, deleted-note rescue or live persistence. It omits unsupported destinations. Keep those stories in scope for the product. Verify the Projects / Home fixture, all agent operations, empty notebook creation, very long content, edge cases of decision 013, remount and recovery against the actual host separately.

## Related

[Browse](../stories/001-browse-notes.md) · [Write](../stories/002-write-a-note.md) · [Read](../stories/003-read-a-note.md) · [Links](../stories/004-link-notes.md) · [Backlinks](../stories/005-see-what-links-here.md) · [Tags](../stories/006-tag-and-browse-by-tag.md) · [Star](../stories/011-bookmark-a-note.md) · [Tasks](../stories/015-tick-tasks.md) · [Recovery](../stories/016-recover-from-a-failure.md) · [Modes](../decisions/007-read-and-write-are-two-modes.md) · [Closing line](../decisions/013-a-closing-line-of-links-and-tags-is-not-repeated.md)
