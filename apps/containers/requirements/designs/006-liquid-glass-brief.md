---
type: design
status: proposal
---

# Containers Liquid Glass UX brief (issue #3)

Brief for review and usability sessions on the [005 proposal](005-liquid-glass.md), run with [`prototype/ContainersGlass/ContainersGlassApp.swift`](../prototype/ContainersGlass/ContainersGlassApp.swift). Keep participant outcomes separate from [automated evidence](007-liquid-glass-evidence.md). No participant sessions have run.

## Setup

At least five people who run or inspect containers. iPhone 17 portrait and landscape, `small` (320 × 568), `narrow` (360 × 420), iPad Pro 11 (`pro11`, 834 × 1210) and iPad 13 full and split, light and dark. Record build, device, keys and pass/fail per task.

## Tasks and success criteria

| # | Prompt | Keys | Success |
| --- | --- | --- | --- |
| 1 | "Find the container whose image comes from registry.node, open it and refresh." | `vanish` | Starts with nothing selected · types an image term · opens the long name · after Refresh reads "no longer in this scope" and does not think another container is selected. |
| 2 | "Find the registry.node container again and tell me its full name and ID." | — | Reads both in full without truncation · can select them. |
| 3 | "Find caddy and tell me its restart policy." | — | Reads `unless-stopped`. |
| 4 | "Docker isn't answering. Get the list back." | `down` | Uses the large Refresh · list returns. |
| 5 | "Open a row and refresh while inspecting." | `outage` | Sees Docker Unavailable · no stale rows or details remain. |
| 6 | "Restart index-worker." | `detail` | Concludes it is unavailable within 30 s · does not tap state text. |
| 7 | "With Docker down, add recipe `web:2` (`FROM nginx:1.29`)." | `downstay,saveFail` | Reaches Recipes · sees the save error at the top, draft intact · saves on retry. |
| 8 | "Edit a recipe, rotate the device, keep your changes when asked, then discard them." | `recipes` | Draft survives rotation · Keep Editing keeps it · Discard closes. |
| 9 | "Find out what removing tools:1 will affect. Leave it unchanged." | `recipes` | Answers "no, images stay" · uses visible Cancel. |
| 10 | "Show only paused containers, then everything." | — | Uses the filter · returns to All States. |
| 11 | "Go to Volumes, then back to the containers." | — | Uses Places full width · no Back expected. |

Record the first unprompted path, elapsed time, requests for help and exact interpretation of the warning. Count an attempted state action, assumed host change, lost draft or wrong target as a failure. Ask what the person expected. Stop before any real change. Use fixtures throughout.

## Interaction checks (record separately)

- `slow`: rapid taps across rows end on the last tapped · Refresh during an inspection · repeated Refresh shows one spinner · Save tapped twice saves once · typing during a save is kept.
- Search hides the selected row → inspector clears · clearing search restores rows only. Same for recipes.
- With Search recipes "tools", add `review:2`: the search clears and the new recipe shows selected.
- Removal: ask about A, Cancel, select B, ask about B · a late answer for A must not remove A or close B's question. Remove still works. Change search or place, open the editor, or background the app while asking: the question withdraws.
- Cancel an editor, reopen another quickly: the new editor stays open.
- Copy Container ID on index-worker and paste: 64 hex characters, no hyphens or spaces · the line scrolls, never wraps.
- `installed`: the window menu stays reachable on the compact Inspector and Recipe pages and at 700–899 · every page keeps its title.
- Places change while inspecting clears inspector and notice · choosing the current place returns.
- Editor: swipe-down blocked while dirty or saving · error visible above the keyboard · Return moves name → Dockerfile.
- Breakpoints 699/700, 899/900 and rotation keep selection, editor and focus.
- Hardware keyboard: ⌘F, ⌘R, ⌘N, ⌘E, ⌘S, ⌘0, Escape · Tab reaches every control.
- Measure: filter, Refresh, clear, New Recipe, Copy, state Refresh are ≥ 44 × 44. Hit-test, not just frame size: tap the search fields at the top and bottom of their 44 pt band, and Places, Edit and the trailing window-menu fixture at 44 × 44 around their centre. The fixture is trailing, whereas the real Apps phone frame centres a 56 × 44 control. Verify that position and size in the installed host.
- At widths of 900 pt or more, check sidebar titles (Images, Volumes, Networks) unbroken with "Unavailable" beneath · footer readable · sidebar says Containers, list says All Containers.
- Selected row, recipe and place: pale wash plus checkmark, text and state tone legible in light and dark · VoiceOver reports selected.
- Phone: scroll the long identity under the panel · nothing shows through or overlaps "Find a container" or "Search recipes" · prompts legible at rest at every width.
- Scroll edge: panel over the last row and scrolled content in both appearances · the last row stays reachable.

## Accessibility checks

Maximum Dynamic Type (`max` · otherwise the OS setting), Increase Contrast (+`contrast`), VoiceOver names of rows, controls and state, Reduce Transparency (panel opaque), Reduce Motion. Measure contrast of state tones and control blue on light and dark rows and the panel over changing content · propose token changes for review rather than altering approved tokens.

## Framework7 checks

Per 005's mapping: computed `backdrop-filter` and fallbacks in WebKit and Chromium, the state filter in a future approved port, rendered control sizes, installed window menu and safe areas.
