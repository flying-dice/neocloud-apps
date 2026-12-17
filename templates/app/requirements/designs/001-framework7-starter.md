---
type: design-note
status: "DRAFT"
---

# The Framework7 starter, 14 December 2026

On 14 December 2026 the product owner chose Framework7 Svelte with its iOS theme for every NeoCloud app ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). That choice supersedes the Fleet UI Kit guidance the template gave before ([#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-app-template/-/issues/1)). The template now starts every app on that stack ([#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-app-template/-/issues/2)). The Fleet UI Kit was only ever named in the template's guidance. It shipped no Kit dependency, code or assets, so the template has no historical files to keep.

## Baseline

The starter has no SwiftUI prototype or approved card. Its baseline is the iOS theme's own look: system colours and type, a large-title list and an inline-title detail. A generated app replaces the sample items and expresses its own prototype's design through Framework7's variables.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2, pinned exactly with the lockfile, as the Apps launcher pins them.
- `src/main.js` mounts the app with Svelte 5's `mount`, on Framework7's lite core with `Framework7.use(Framework7Svelte)`. The core has the router, View, Page, Navbar, List, Block, Button, Link and Preloader the starter uses, so it adds no component module. `src/App.svelte` is an `App` with `theme="ios"` and `darkMode="auto"`.
- Everything is bundled. The build's `notices.txt` lists every package the bundle carries, with its licence: clsx, dom7 4.0.6, framework7, framework7-icons, framework7-svelte, path-to-regexp, svelte, and ssr-window twice, dom7's nested 4.0.2 beside the root 5.0.1. Empty states use the bundled Framework7 Icons 5.0.5 font, inlined as WOFF2. The back glyph and chevrons are Framework7's own CSS.
- **Same origin.** The page resolves its assets and its `api/` requests against the app's mount, with or without the trailing slash. It loads nothing from another origin. It sets no Content Security Policy, and NeoCloud sends none, so `npm run dev:remote`'s reload script keeps working. Framework7 inserts one `<style>` element for its theme colours.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Navigation | `View` with the router, `masterDetailBreakpoint` 700 and `browserHistory` | The list is the master route and an item is its detail route. On a phone the item slides over the list with iOS's transition and edge swipe. From 700 pixels wide it opens beside the list without a transition. The address keeps the open item after the mount (`#!/items/<id>/`), so reloading and the browser's Back work. |
| Items | `Page`, `Navbar` with a large title, `List` (media list) with `ListItem` links | Each row shows the item's title over its summary. On a phone each row is an inset row with a chevron. Beside the item, the list is a menu list without chevrons, and the open row is selected and has `aria-current`. |
| Item | `Page`, `Navbar`, `Block`, `BlockTitle`, inset strong `List` | The navbar's title is the page's `h1`. |
| Back | `Link` with `back` and Framework7's `icon-back` | It shows Framework7's iOS back glyph alone, with the accessible name "Items". It appears on a phone only. |
| Loading, empty and failed states | `Block`, `Preloader`, `Button` | iOS's content-unavailable layout: a title, a message and, for a failed read, Try Again. The list and an item opened by its address show the same failed read; "Item Not Found" means the items loaded without it. |

### Material differences from iOS

- **The list beside the item** is Framework7's menu list, with its rounded selection, set to the phone's 17-pixel body type through Framework7's menu list variables. Framework7's selection is a tint wash in the light appearance and the solid tint in the dark one.
- **Pane width.** The list's pane is 320 of a 1032-pixel window, scaled with the window and never narrower than 280 pixels (`--f7-page-master-width`), as the portfolio's pane rule asks.
- **The phone on its side** (874 × 402) is wider than 700 pixels, so the item opens beside the list, as larger iPhones do in landscape. An app whose prototype keeps one pane there sets its own breakpoint (`src/viewport.svelte.js`).

## Keyboard and focus

- Safari's default keyboard setting skips links, buttons and checkboxes without a `tabindex`. `src/main.js` gives each one `tabindex="0"` as it appears, and again when Framework7 removes it from a re-enabled `Link`. A disabled `Button` is also disabled natively.
- Try Again is disabled, natively, while it reads, so it leaves the Tab order and a second press can't start a second read. Focus then returns to it if the read fails again, or moves to the Items title once the items arrive.
- On a phone, an item's title takes focus once its page has slid in. On Back, focus returns to the row it came from, and the list keeps its scroll position. Beside the list, focus stays on the chosen row, so Tab and Enter move through the items.
- The starter has no text field, so the software keyboard never opens. An app that adds a Searchbar or a form checks it on a device.

## Framework7 and Svelte 5: removed pages

Framework7 moves each routed page to the end of its View. With Svelte 5, the page's element is then outside the range of nodes that Svelte removes with the page's component. When the router drops a page (Back on a phone, or another item beside the list), Svelte destroys the component and the element stays behind, hidden, as the next page. `src/App.svelte` removes it on Framework7's `pageBeforeRemove`, once Svelte's update has run. `check_phone`, `check_split` and `check_rapid` fail without it.

## Rapid navigation

There are no popovers, sheets or dialogs in the starter. Its transient state is the page transition. Like iOS, Framework7 ignores a back link pressed while the item is still sliding in: the item ends in front with focus on its back link, and the next press goes back. The browser's Back pressed during the slide returns to the list, with focus on the row. Choosing several rows in one task beside the list leaves one item page, with its row selected.

## Verification

`npm run ci` checks the stack, the build and the notices, and exercises the packaged page in Chromium and WebKit ([browser checks](../../tests/browser/README.md)). Light and dark appearances are covered at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900. Touch is Playwright's touch emulation. Physical iPhone and iPad checks, including the edge swipe, Safari's keyboard settings on macOS and installed home-screen use, are each app's to do on its own design.
