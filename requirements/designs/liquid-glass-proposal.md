# Liquid Glass proposal for Apps — design handover

**Proposal for review (#4). Nothing here is approved.** The [requirements](../index.md) and the installed Home Screen remain the baseline. #2 is still open. The requirements' *Installed phone layout* records its intent, and this proposal builds on that without settling it. Theme choice stays in #3. See the [independent evidence and limitations](liquid-glass-evidence.md).

Prototype: [`../prototype`](../prototype), SwiftUI for iOS and iPadOS 27 (`com.flyingdice.apps.glass4`). Launch states are in the [brief](liquid-glass-brief.md). [Portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/040e263795eb439754ccf1bc366ee1549a2a9e61/design/2026-12-12-portfolio-decisions.md).

## Principle

Glass goes only on shell controls over solid content: Search, the phone dots, the tablet window-menu button and the snap preview. The wallpaper, tiles, status cards, title bars and frames are solid. There's no nested glass and no glass inside menus. Menus, confirmations, sheets and empty states are system components.

## Stays, changes, why

| Area | Baseline | Proposal | Source |
|---|---|---|---|
| Registry | 15 apps, title order, generic glyph for unknown icons | **Stays.** These are the shipping 15, each taken from its own product repo's `app/main.luau` on main, with their colours and descriptions and the nearest SF Symbols. Tasks is a legacy test fixture (`-legacy`), not a product card. | Find and open apps |
| Wallpaper | CSS: three elliptical radial gradients over `#2a1f5c` | **Stays.** It is redrawn with the CSS radii, centres, stops and paint order. `-wallpaper light`/`dark` are stress variants only. | Find and open apps |
| Search | Opaque F7 Searchbar, neutral border, 22 px ends, 12 px above the inset or keyboard | **Proposed change:** a tinted glass capsule in the same place. Magnifier, placeholder and Clear use primary ink. Reduce Transparency, Increase Contrast and `-search opaque` show the baseline field. | Search layout, *needs a decision* |
| Search behaviour | Enter opens the first match; Clear and Escape refocus; Cmd/Ctrl+K; 44 pt targets | **Stays.** The field is outside every results state, so focus and the keyboard survive zero results. The whole capsule is the target. | Find and open apps |
| Home on tablet | Grid capped at 720 px with Search beneath it | **Stays.** Grid and Search form one centred group, at most 720 pt wide. Its height is the full grid's, so Search doesn't move as results shrink. | Find and open apps |
| Home states | Registry refreshes without a reload | **Added (proposed wording):** solid cards that fit their content (and scroll at large text) for loading, failed, offline and an empty registry, separate from zero results. Try Again is offered once. A refresh never closes an open window, even if its app has left the registry. | — |
| Phone window | Edge to edge; three dots at the top centre fade while the target stays; Home Screen, Reload, Close | **Stays.** The 88 × 44 target lies entirely below the top inset, over the bar and clear of the Dynamic Island. In portrait the dots sit at the top of the target and the title is lowered within the 44 pt bar, so there's no new row. In landscape they take the bar's centre slot and the title moves to the leading edge. They stay visible while the menu is open. With Reduce Motion they hold longer and don't animate. | Installed phone layout; Shared iOS app frame |
| Window menu | F7 popover: segmented layout row, Reload, Close | **Stays in shape.** A SwiftUI popover anchored to the button (a popover on iPhone too), with flat rows of 48 pt and no glass inside. On tablets a layout row of four 44 pt buttons marks the current layout. Home Screen and Reload follow, and Close is last and red. | Manage app windows |
| Tablet window | Float, resize, full, halves; edge and corner previews | **Stays.** One solid title bar holds a 44 × 44 glass menu button, the only title (the drag handle) and the app's action. Snapped windows keep an 8 pt gap. | Manage app windows |
| Going Home | Returning Home keeps windows loaded | **Stays.** Editing ends in every mounted frame, so the keyboard goes down and drafts are kept. Focus goes to the front app's tile, or stays put if the tile is absent. | Find and open apps (deviation: Search isn't focused) |
| Losing work | — | **Added (proposed):** Close or Reload with an unsaved draft asks first, in a native alert that names the app. It has an explicit Cancel and a destructive Discard. | Accessibility, safest choice |
| Legacy frame | Separate menu | **Stays.** Tasks draws its own bar, title and menu. The shell doesn't repeat the title. | Shared iOS app frame |

Rejected alternatives:
- **Glass dock or tab bar:** a second set of shell controls.
- **Glass window chrome:** puts glass under content and hurts status bar legibility.
- **Top toolbar search:** moves Search away from the approved position.
- **Glass tiles:** changes the approved artwork.

## Proposed wording (not approved)

- “Search apps may use the platform glass material with full-strength ink. With Reduce Transparency or Increase Contrast, it uses the opaque field.”
- “While the registry loads, Home shows progress. If the load fails or the device is offline, Home says so and offers Try Again. A registry with no apps says so. Open apps stay loaded.”
- “Closing or reloading an app with an unsaved draft asks first.”

## Accessibility proposals (tokens unchanged)

- **Tile titles:** keep white, adding a tight dark halo where they cross the gold and pink regions.
- **Search ink:** primary for all symbols, 75 % for the placeholder, over a tint (white 65 % light, black 50 % dark).
- **Home state cards:** use solid system backgrounds rather than text on the gradient.
- **Contrast:** the [evidence](liquid-glass-evidence.md#rendered-results-and-limits) records indicative pixel measurements of the placeholder and a caption. They can't certify minimum contrast, and white captions over pink remain at risk. Decide before any token change.

## Metrics for the template owner

| | |
|---|---|
| Phone | width < 700 pt or height < 500 pt, measured without the keyboard |
| Columns | 3 below 500 pt, 5 below 700 pt, otherwise 6 within the 720 pt group; two fewer at accessibility sizes (minimum 2) |
| Home | 24 pt padding, 18 pt row gap, Search 12 pt above the inset or keyboard; Search is 48 pt tall and up to 420 pt wide, Clear is 44 × 44 |
| Dots | Target 88 × 44 from the top inset down; dots at its top in portrait (title lowered 14 pt), centred in landscape |
| Window menu | Popover 280 pt wide; rows ≥ 48 pt; layout buttons ≥ 44 pt |
| Tablet window | 52 pt solid title bar; 44 × 44 menu button and action; 8 pt between snapped neighbours, 4 pt at the stage edge (the stage itself sits 8 pt inside the safe area) |
| Snap preview | Above every window and never hit-tested: one glass layer with a 2.5 pt white outline over a 5 pt dark outline |

## Framework7 mapping (pinned: framework7 and framework7-svelte 9.4.0, framework7-icons 5.0.5, Svelte 5.59.2, Vite 8.4.0)

The browser baseline computes `saturate(1.8) blur(16px)` on the search **input**, beneath its opaque fill, in WebKit and Chromium. The Searchbar wrapper computes `none`. `.popover-inner` uses the same filter, and `.popover` and `.desk-menu` compute `none`. **Don't add a second filter on the wrapper.** Any glass port would change the input's fill opacity and tint, not add layers.

| Native | Framework7 | Note |
|---|---|---|
| Glass Search | Searchbar input (existing filter) | Change only the fill and ink. Keep the opaque fallback for `prefers-reduced-transparency` and `prefers-contrast: more`. |
| Anchored popover with flat rows | Popover, segmented row and list | Shipping. Its filter stays on `.popover-inner`. |
| Phone dots | Installed frame contract: `--nc-menu: 0px` on the phone ([`AppWindow.svelte`](../../src/AppWindow.svelte)) | The dots take no row. Use this, not the older 52 px guidance. |
| Confirmation | F7 Dialog | New |
| Status cards | Block and button | New |

Native-only effects: refraction, specular highlights, interactive morphing and automatic accessibility adaptation. Material parity is not promised, and shared components are not patched here.

## Gaps and open decisions

1. Glass or opaque Search.
2. Whether tiles should show a dot for open apps.
3. Whether to ask before discarding a draft, and whether Reload should clear unsaved state as an iframe reload does.
4. In landscape the phone title moves to the leading edge to clear the dots.
5. Frames are native stand-ins: continuity is modelled, not WebKit.
6. Multi-window means in-app windows; iPadOS scenes are out of scope.
7. Review the caption contrast and Dynamic Type findings in the evidence. VoiceOver remains untested.
