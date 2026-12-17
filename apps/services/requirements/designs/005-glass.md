---
type: design
status: "PROPOSED"
---

# Services · Reading a changing service

[Issue 2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-services/-/issues/2) · [Simulator evidence](007-study.md) · [Session brief](006-brief.md) · [Study project](../glass/project.yml)

A service can stop between finding it and opening its details. Keep its name, last reported state and reason together. When the answer is late, show what was last known and why it might be wrong. An operator should be able to distinguish a failed service from an unreadable service or a missing manager without trying a control.

This is a design study. [Story 015](../stories/015-inspect-approved-services-in-neocloud.md), [the approved layout](003-neocloud-migration.md), [the current stack](004-framework7-svelte.md) and the [shared frame](../index.md#shared-ios-frame) remain authoritative. The [portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md) require explicit capability limits.

## Whole windows

| Approved composition | Current Framework7 · read-only fixture | Proposed SwiftUI · local fixture |
|---|---|---|
| <img src="images/approved-os27.png" width="315" alt="Phone and tablet card, with management controls on the tablet"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/6293f1b048819153f1f14a2f3429f3f3/web402.png" width="192" alt="Current Services on phone"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/3ff9debfba02e0b441ec287d360daccb/phone-light.png" width="192" alt="Study on iPhone 17"> |
| [Full approved pair](images/approved-os27.png) | <img src="https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/de080f99184d7a6ae1e46c60cef25695/web1032.png" width="315" alt="WebKit tablet showing the failed service"> | <img src="https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/e41b0ded7bd4441de6dda8a0512b919d/large-light.png" width="315" alt="Native tablet with failed index-worker"> |

The card is the same PNG as the issue reference. It shows six example services and management controls. The middle column uses the existing qualified-provider test fixture, with five readings. The study adds a starting service and an unreadable one to the card's six. Compare layout and available actions across these different inventories. [Desktop at 1280](https://gitlab.beluga-sirius.ts.net/-/project/99/uploads/c949c3f09109f2c1f8635e3aaa28394f/web1280.png) follows the tablet composition. Keep three related panes, including the reason beside the list, instead of stretching a phone stack across a desktop.

## Design decisions to review

| Source | Proposal and trade-off |
|---|---|
| [Browse](../stories/001-browse-services.md) and [state words](../decisions/003-say-state-in-words.md) | Keep natural order, grouping, word, description, reason and start mode. Pair a neutral service symbol with a small coloured status glyph beside its word. The glyph travels with the word when it wraps. A dot alone requires learning a legend. Test a full wrapping description against the two-line baseline. |
| [Filters](../stories/002-filter-by-state.md) and [Find](../stories/003-find-a-service.md) | Keep counted filters in the sidebar, a temporary drawer or a full phone root. A floating strip of five labels plus counts would crowd the query and hide long names. Keep counts independent of the query. The current web list also counts unreadable units above the rows. Test whether replacing that warning with inline reasons alone hides issues below the fold. Open directly into All Services. Try one floating bottom group containing Find, Clear when needed and Refresh. It stays in reach during scrolling. Phone search already floats below the collection in the current web UI. The card and tablet still show it above the list. Compare a pinned top field in short landscape windows. |
| [Reading](../stories/004-read-a-service.md) and 015 | Keep Settings and Definition. Read Start Automatically as Yes or No and say Not Available for missing fields. No switch, capability menu, start, stop, restart, edits, logs or registration. The illustrated writes belong to a different fixture and [NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614). The systemd or Windows SCM provider remains operator scoped. Never infer paths, identity or authorisation from a name. |
| [Freshness](../stories/011-see-changes-made-elsewhere.md) and [selection](../decisions/009-the-open-service-stays-listed.md) | Keep the five-second read and foreground update. Reconnect is still required in the host. Try explicit Refresh beside Find and in single-pane detail. The approved design omits it, so adding it needs a decision. Prefer a visible read action over a hidden pull gesture. Show a read time in the inspector. Retain an open service across a reported change, release the exception on an explicit filter or search change. Never silently attach to a new identity with the same name. |
| [Recovery](../stories/012-recover-when-nothing-loads.md) and 015 | Give a first load or failed manager the entire window. A stale snapshot stays readable with a retry. Unknown carries the affected unit's reason. Empty scope, empty filter and no text matches have separate explanations. Never suggest adding a unit to an operator-controlled scope. |
| [Narrow windows](../stories/014-use-in-a-narrow-window.md) and [pane decision](../decisions/005-filters-services-service-three-columns.md) | Keep the 700 and 900 boundaries at default type. Test earlier collapse as type grows. Use native stack navigation with destination names for accessibility. Check whether visible chevrons need explicit labels. Preserve the selected identity on resize. |

## Proposed acceptance wording

These lines are candidates for owner review. They do not amend the verified story.

1. A person who finds a Starting service by its description under Running can open it and refresh it without leaving the inspector. Back returns to the same query and row. Refresh requests another reading only.
2. A failed read after success preserves even an empty last snapshot, with a reason and Try Again. An older success or error cannot replace a newer answer. A previous detail request cannot populate a later selection. If identity continuity cannot be established, show removal or uncertainty and require a fresh selection.
3. A single search group stays clear of the keyboard and system insets, keeps controls at least 44 points in either dimension and leaves the current result legible at supported heights. Large type may collapse panes earlier. Closing an overlay or resizing never resurrects it.
4. Selected and unselected status and explanatory text meet the same legibility threshold in both appearances. Approve any new ink and selection fills separately. Keep status words when colour or material is unavailable.

## Framework7 Svelte handover

Use the [pinned component map](004-framework7-svelte.md) if a port is approved. Framework7 and framework7-svelte 9.4.0, framework7-icons 5.0.5, Svelte 5.59.2, Vite 8.4.0 and @sveltejs/vite-plugin-svelte 7.3.2 stay fixed. No component or shared frame changes are part of this study.

- Keep iOS App, Page, PageContent and Navbar. Use the shared large-to-inline title and native slot order. Retain the full phone filter root, keyboard-reachable Back, temporary panel with dismiss and docked List menu. Return focus to its opener or the replacement heading. Trap focus while the drawer obscures content.
- Test a single Toolbar around Searchbar in custom mode and a labelled refresh Button. Verify whether the field already draws its own layer. If the supported theme cannot provide a flat child, keep the existing Searchbar with its own opaque backing and separate pane action. Never stack translucent backgrounds. Retain keyboard clearing and the 200-character cap. A busy Preloader must leave the action's footprint stable.
- Keep strong media List and ListItem rows, status Chip with a word and bundled glyph, BlockTitle and strong grouped fields. Map a missing icon to a known state icon. Use the shared EmptyState with a recovery action and strong Block for stale readings. Keep the existing qualified read routes and capability checks.
- SwiftUI glass refraction, edge treatments, symbols and keyboard tracking are native. Use the shared iOS theme or an opaque high-contrast fallback. Inspect computed backgrounds and both backdrop-filter properties on actual painted elements and pseudo-elements during scroll. Check both engines with the device keyboard, zoom and reduced settings. A class name alone says nothing about painted blur.
- Direct visits own safe areas. In Apps the launcher owns the top inset and window menu. Keep the 44-point trailing slot and 8-point phone gap, recheck frame updates in-place, drawer and modal traversal, rotation and safe bottom padding. The study's About menu represents only the space and interaction. The shared host, installed behaviour and physical keyboard remain separate checks.

## Decision gate

One local Claude Code Opus designer authored and revised the SwiftUI proposal. The manager independently exercised it and reviewed the captures. See the Draft MR for dated findings, disposition and the tested revision. Decide on Refresh, search placement, row density, breakpoints, visible Back labels, proposed colours and stale wording after testing. Keep the current baseline until an explicit owner decision in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580). Plan any approved implementation separately.
