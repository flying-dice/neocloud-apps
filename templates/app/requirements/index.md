---
type: requirements-index
status: "DRAFT"
---

# NeoCloud app starter requirements

A developer can generate a fresh repository, change the app identity in `app/neocloud.json`, and publish a working app through the NeoCloud catalog. The app is a Framework7 Svelte page over a Luau API, ready to grow into the app's own design.

## Acceptance criteria

- A tagged build creates a versioned release archive with `neocloud.json` at its root and the built page under `public/`. The manifest version matches the tag.
- The release installs through the catalog with its declared permissions. Its page opens at `/apps/<app>/`, with or without the trailing slash, and its API returns `{"status":"ok"}` at `/api/health`.
- The page lists the API's items under a large Items title. Choosing an item shows its details: beside the list from 700 pixels wide, with the chosen row selected, and over the list on a phone, with a back link to Items. The browser's Back and the address follow the open item.
- The page says what is happening while the items load, when they fail to load (with Try Again, disabled while it reads), when there are none, and beside the list before an item is chosen.
- Every control is reachable by Tab, including in Safari, and focus follows navigation: to the item's title when it slides in, and back to its row on Back.
- The page follows the device's light or dark appearance and fits 402 × 874 and 874 × 402 phones, 834 × 1210 and 1032 × 1376 tablets and a 1280 × 900 desktop window.
- Each generated repository has an independent identity and can publish through GitHub Actions using its repository token.

Replace this starter vault with the app's product requirements before implementing its features. [Design note: the Framework7 starter](designs/001-framework7-starter.md)

[Product Requirements](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874067) · [SwiftUI Prototyping](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817) · [Framework7 Svelte](https://framework7.io/svelte/introduction.html)

## iOS layout inherited by generated apps

Use the starter's shared iOS frame with Framework7 Navbar, List and Searchbar. In the installed launcher the first toolbar starts at the safe top and fits its window menu. Direct visits keep the device inset. At the default type size, reserve 44 points for toolbar actions, 10 points before the next block and 52 points for large titles. Keep text rows at least 52 points high and subtitle rows at least 62, growing to fit content.

## Shared iOS controls

Use the starter’s shared blue for controls in both appearances. Keep colours that communicate status or distinguish content. This supersedes individual prototype tints.

Centre the shared Framework7 Svelte `EmptyState` in the remaining scroll area, with a 44-point symbol, 20-point heading and 15-point copy. Reserve its rounded action for recovery. Keep creation separate, at the lower right of phone collections, beside search where available. Preserve the action in populated lists and the pane controls on larger screens.

## Component development

The [component model](designs/component-model.md) defines how a generated app composes its UI. Storybook renders production components using local examples. Playwright Test exercises the built stories in Chromium and WebKit using stable test IDs. The release remains independent of Storybook.
