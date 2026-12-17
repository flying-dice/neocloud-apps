---
type: design
status: proposal
---

# Containers Liquid Glass proposal (issue #3)

**Proposal only.** The [approved card](003-neocloud-migration.md) and the [Framework7 window](004-framework7-svelte.md) stay authoritative. Nothing here is approved, and a design merge does not start production work. Product-owner decisions go in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580). [Review the captures and measurements](007-liquid-glass-evidence.md).

[`prototype/ContainersGlass/ContainersGlassApp.swift`](../prototype/ContainersGlass/ContainersGlassApp.swift) (build all four files in that folder together using the replay project in 007). [Participant guide](006-liquid-glass-brief.md).

## Goal

Identify the correct container and inspect it, without mistaking its state for a host action, within [story 025](../stories/025-use-containers-on-neocloud.md) and [Phase 2](phase-2.md): list and inspect only, redacted details, recipes as the app's only writes.

## What stays

| Element | Source |
| --- | --- |
| Sidebar, inventory, inspector at 222 : 352 : 458 of 1032 from 900 pt · a 320 pt list beside the inspector from 700 to 899 · one pane with Back under 700. A phone in landscape (874 pt) gets two panes. | Story 025, [decision 005](../decisions/005-sidebar-list-inspector-that-collapses.md), design 004 Layout |
| Unavailable places take the room of list and inspector | Design 004 Layout |
| Titles Containers, Container, Recipe(s) · Find a container · Search recipes · All Containers | Card, shipping |
| Docker on This Node at the sidebar foot · This Node in the phone list header | Design 003, PO ruling 13 Dec 2026 |
| Name, image (mono) and state text per row · case-insensitive search of names and images, 200 characters | Story 025, Phase 2 |
| Unavailable, failed and empty are distinct, with Refresh or Try Again | Story 025, [decision 002](../decisions/002-unreachable-docker-is-a-state.md) |
| Shared control blue #0066cc light / #409cff dark | Shared frame, `src/ios.css` |
| Recipe validation models canonical duplicates (`tools:1` = `docker.io/library/tools:1`) | `app/image_reference.luau`, shipping 409 |
| Recipe empty vs No Matching Recipes · Search recipes and New Recipe together, offline too | Phase 2, shipping |
| Field errors beside the field · discard asks · removal asks once and keeps images | Stories 014/025, decisions [004](../decisions/004-confirm-destructive-actions-once.md), [007](../decisions/007-removing-a-recipe-keeps-its-images.md), [008](../decisions/008-field-errors-beside-the-field.md) |

## Proposed changes and reasons

These are design choices for review. They do not modify the [acceptance criteria](../stories/025-use-containers-on-neocloud.md).

| Task | Proposed behaviour | Reason |
| --- | --- | --- |
| Find a container | A single `glassEffect` capsule floats at the foot of the inventory. It groups search, a state filter and Refresh. Flat controls sit inside it. A hard scroll edge protects the prompt. Hide the panel when no scope can be searched. | Story 025 calls for image or name search and a way to refresh. Filtering by state is a proposed addition. |
| Recognise a state | Pair the state word with a glyph. Reserve chevrons for navigation. Give the selected row a pale blue wash, checkmark and selected accessibility trait. Stack the scope summary at accessibility sizes. | A person should be able to tell what is running without trying a switch or relying on colour. |
| Inspect a long identity | Wrap two lines of name in the row and truncate long image names in the middle. At accessibility sizes let both wrap. In the inspector show the full name and image. Let IDs scroll horizontally with Copy for the exact value. Use solid grouped rows. | A soft hyphen added during wrapping could be mistaken for part of the ID. |
| Understand the scope | Name the unavailable operations in plain text. Explain redaction alongside the details. Omit host creation, lifecycle controls and logs. | The qualified provider exposes list and inspect only. Disabled controls still invite taps. |
| Follow selection | Use opaque IDs. Clear hidden selection and outstanding reads when a filter or search hides a container. Clearing the filter restores the rows and leaves selection empty. If the selected ID disappears on Refresh, explain it by name. Clear stale content on failure or place change. | A stale response or automatic substitution could misidentify the container. |
| Choose another place | Below 900 pt, Places opens a full-width root. Selecting the current destination returns to it. Show Unavailable under a place name. Above the breakpoint label the docked sidebar Containers and the inventory All Containers. | The phone root stays navigable in both orientations. Short columns need room for full place names. |
| Edit a recipe | Pair Search recipes with New Recipe in a single panel. The editor belongs to the window. Place save errors above the form and dismiss the keyboard. Preserve changes through rotation, retry and delayed saves. Clear a filter that hides the just-saved recipe. | Phase 2 keeps recipes reachable offline. Each editor session has its own identity so a delayed callback cannot close a reopened draft. |
| Remove a recipe | Show the recipe name, consequences and a visible Cancel. Confirm only the active question for the exact selected record. Invalidate it on a change of selection, filter, place or editor, on dismissal or leaving the foreground. | Decisions 004 and 007 require one question with a safe exit. No Docker object changes. |
| Use the installed window | Use a trailing system menu on the first bar and compact detail pages. Its Home Screen and Close options explain host behaviour. Reload refreshes fixtures. | The centred SwiftUI principal slot compressed to 56 × 36 and missed a tap 21 pt below centre. The real Apps phone menu remains centred at 56 × 44. Its owner controls the position. |

The proposed keyboard routes are ⌘F for search, ⌘R for Refresh, ⌘N for New Recipe, ⌘E for Edit, ⌘S for Save, Escape for Cancel and ⌘0 for Places. Measure hit areas at the edges. System toolbar artwork can be shorter than its tap target.

## Alternatives rejected

- A separate system search field and a second floating panel consumed two rows. The search field measured 28 pt high in the first pass.
- `NavigationSplitView` collapsed to one pane on the landscape iPhone at 874 pt. Separate navigation stacks let the study keep both panes.
- A disabled switch or state chip would resemble an action. Selecting the next row after a refresh could mask a disappearance.
- A confirmation popover can hide the explicit safe option on iPad. Use a system alert.
- Dockerfile previews require data outside the recipe summary. Show the source in the detail view.

## Proposed wording (not approved)

- "Operator scope · read only" · "Not Available Here" · "This node's provider lists and inspects only. Nothing here changes a live container or image."
- "Redacted by this node's provider: environment values, command, raw ports and Compose labels aren't shown."
- "No Longer in Scope" / "<name> is no longer in this scope."
- "Docker Unavailable" / "This node's Docker provider is missing or refused access. Recipes are still available."
- "Couldn't Read Containers", "No Containers in Scope", "No Matching Containers", "All States", "Image recipe"
- "Remove the recipe “<name>”?" / "Only the recipe is removed. Images built from it stay in Docker." · footer "Removing a recipe keeps any images built from it."
- "Discard changes to this recipe?" / "Your changes to the image name and Dockerfile will be lost." / Keep Editing / Discard Changes
- "Docker doesn't accept this image name." · "The recipe wasn't saved: … Your draft is kept." · "This recipe was removed while you edited it. Your draft is kept."
- Fixture-only: "Window", "NeoCloud window (fixture)".

## Richer fixture gap

The card's Compose stacks, switches, Logs, New Container and Choose Another Docker… exist in production against a fixture provider (design 003). This proposal covers the **qualified** provider only · how the panel coexists with row switches, the Logs console and More needs a second pass.

## Breakpoint changes for approval

Thresholds unchanged. Under 900 the places are a full-width root menu instead of design 004's 280 pt overlay. Under 700 the Inspector carries its own Refresh. Sizes to compare: 320 × 568 (`small`), 360 × 420 (`narrow`), 402 × 874 and 874 × 402 (iPhone 17), 834 × 1210 (`pro11`, iPad Pro 11), 1032 × 1376 (iPad 13), plus split-view widths at 699/700 and 899/900.

## Framework7 mapping (pinned 9.4.0, iOS theme)

| Proposal | Framework7 Svelte | Native-only / fallback |
| --- | --- | --- |
| Inventory panel | `CollectionToolbar` at the pane foot containing `CollectionSearch` and `Searchbar`, a filter `Link` opening a `Popover` menu `List`, and a Refresh `Link` · 44 px each | Keep one filter owner and an opaque fallback for reduced transparency or more contrast. Check the input as well as the wrapper. |
| Recipe panel | same toolbar with recipe `Searchbar` and the `new-recipe` `Link` | — |
| State text | `ct-state` span with `Icon` replacing `Chip` | — |
| Details | `BlockTitle` + inset `List` of `ListItem`s with stacked values, scrollable IDs and a Copy `Link` · `BlockFooter` redaction note | — |
| Not Available Here | inset `List` of non-link `ListItem`s + `BlockFooter` | — |
| Vanished, empty, failed | existing `EmptyState` `Block` with `Button` fill | — |
| Places under 900 | full-width `Page` replacing the panes · no back link | Compare the current phone root and partial-width tablet drawer. |
| Window menu | the Apps frame's own control, unchanged | fixture only here |
| Editor, discard, remove | existing `Popup` and `Dialog` (Cancel visible) | — |

Do not patch shared components. Verify in the host: computed `backdrop-filter` in WebKit and Chromium (inspect both input and wrapper), panel present with the state filter, rendered 44 px sizes, last row clear of the panel, Tab order (search → filter → Refresh → rows), slashless mount and installed framing.

## Model checks

Run `--selftest` to exercise the in-memory state transitions. See [replay and results](007-liquid-glass-evidence.md) for the separate model, simulator and browser records.
