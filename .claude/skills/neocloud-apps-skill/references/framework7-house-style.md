# Framework7 house style

House-style apps look and behave like Apple's own apps on iPadOS/iOS 27 (Liquid Glass). They're built with **Framework7 v9** from the CDN, one `index.html` per app, with no build step. The notes app (`flying-dice/neocloud-notes`, `app/public/index.html`) is the worked example. Every rule below came from a correction, so treat them as binding.

## Setup

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/framework7@9/framework7-bundle.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/framework7-icons@5/css/framework7-icons.css">
<script src="https://cdn.jsdelivr.net/npm/framework7@9/framework7-bundle.min.js"></script>
```

```js
const f7 = new Framework7({
  el: "#app", component: App, name: "Notes", theme: "ios", darkMode: "auto", store,
  colors: { primary: "#dcb03c" },            // the app's one accent colour
  view: { masterDetailBreakpoint: 700 },     // list beside detail from 700 px
  panel: { visibleBreakpoint: 900 },         // sidebar always shown from 900 px
  popup: { closeOnEscape: true },
  routes: [ /* master route with detailRoutes */ ],
});
```

- Components are Framework7 router components (`$h` templates, a `store`). Icons are Framework7 Icons, named like SF Symbols (`square_pencil`, `folder`, `trash`, `sidebar_left`, `ellipsis`, `plus_slash_minus`, `divide`); the full list is https://framework7.io/icons/. Check a name renders: an unknown one shows its name as text, so `<i class="f7-icons">name</i>` measuring wider than ~30 px means it doesn't exist.
- In a component's `$h` template, close void elements yourself (`<input … />`, `<br />`, `<img … />`). A bare `<input>` breaks the parse: Framework7 throws `Cannot create property 'elm' on string 'div,[object Object],…'` and the whole view stays blank.
- Call the backend relative to the page so `@revision` previews work: `fetch(new URL("api/" + path, document.baseURI))`. Opened without its trailing slash (`/apps/notes`), relative URLs resolve one level too high, so on load rewrite the address with `history.replaceState` (no reload needed: `document.baseURI` follows it).
- A render or handler chained on a promise must catch its own errors: one exception in a promise chain (a key-press queue, say) stalls every later step silently. End queues with `.catch((e) => { console.error(e); f7.toast.show({ text: "…" }); })`.
- Text limits count graphemes (`Intl.Segmenter`), the same rule as the backend's `lib:unicode`.

## Material: glass for controls, white for content

- **Glass is Framework7's, for navigation and controls only:** navbar button groups, toolbars, the searchbar's input, popovers, sheets. Never draw your own glass (`backdrop-filter`, blurred gradients), never override Framework7's glass, and never put content (rows, text, cards) on glass. A double edge or odd tint on a popover means something is fighting Framework7's material; remove the override, don't add another.
- **Content surfaces are white** (`#fff`; `#000` in dark): the list and the detail. Grey content was the biggest single complaint. Only a sidebar is grey (Notes: `#ecebe8` light, `#1c1c1e` dark).
  ```css
  .view-main { --f7-page-bg-color: #fff; }
  .view-main .page { background: var(--f7-page-bg-color); }
  @media (prefers-color-scheme: dark) { .view-main { --f7-page-bg-color: #000; } }
  ```
- **No harsh lines.** No hard border under a navbar: the bar's scroll-edge effect is the separation. Column dividers and row separators are hairlines: `0.5px rgb(60 60 67 / 0.18–0.29)` light, `rgb(84 84 88 / 0.5–0.65)` dark.
- **Dark mode is checked separately.** Framework7's root paints a background of its own: anything that must show through (a wallpaper) is set on `#app, #app.framework7-root`, not `body`.
- **Secondary text** is `color-mix(in srgb, currentColor 56%, transparent)`, and a quiet fill is `8%`, so both work in light and dark. **Destructive** actions are red (`var(--f7-color-red)`).

## Layouts

Pick the layout from what the app is:

- **A library of things** (notes, files, items): sidebar, list, detail, below. The template is this layout.
- **A single-surface tool** (a calculator, a timer, a converter): one page, no sidebar or list, usually no title bar. Its main control may be custom (a keypad) when Framework7 has no component for it: draw it with system colours and system type, keep 44 pt minimum targets, give every control an accessible name and a visible focus ring, and still use Framework7 for everything around it (toasts, dialogs, popovers, sheets). "Never hand-roll" is about glass and Framework7's own components, not about a control Framework7 doesn't have.
- **A settings or form app:** a Framework7 inset list of rows, grouped, with footers for explanations and errors.

A **custom control** needs, beyond its look: a pressed state (and a pending one where it applies), a focus ring that shows on every key in both appearances (two-tone when the control's colours vary), full keyboard use (typed characters, Return, Backspace, Escape, Tab order, Space on the focused key), and contrast computed for every state. **Text fitted to a width** (a calculator's result) doesn't scale exactly linearly: measure after scaling and step down again until it fits, rather than computing one scale.

**Where logic runs:** in the backend whenever agents or another client must get the same answer (one rule, one place); the page keeps only presentation state. Queue the page's requests so presses apply in order while one is in flight.

The design page decides; these are the defaults when it doesn't.

## Layout: sidebar, list, detail

- **Three columns** on an iPad: sidebar (Panel, `--f7-panel-width: 280px`), list (master, `--f7-page-master-width: 340px`), detail. Below 900 px the sidebar is a drawer over the list; below 700 px it's one column (list, then detail with Back), with the drawer at `min(86vw, 320px)`.
- **The sidebar is flush** and full height, in its own grey, with its buttons in its bar on the trailing edge and no large title. Its rows are one continuous inset list; the selected row is a grey capsule (`rgb(120 120 128 / 0.16)`). A grouped list rounds only its first and last rows, so force the capsule: `li > a.item-content { border-radius: 21px !important; }`.
- **Rows are content, not links:** set `a.item-content { color: inherit; }` or every row title takes the accent colour.
- **The list** is plain rows on white: a bold title, then "date  preview" in secondary text, hairlines between rows from the text to the edge, section headings (`Today`, `Previous 7 Days`) at 22 px bold. The **selected row is solid accent** with white text and no hairlines around it. The list's navbar title is leading-aligned with a count under it ("Recently Deleted / 2 Notes").
- **The detail** is a readable column (`max-width: 680px`). In Notes the first line is the title (28 px bold, `letter-spacing: -0.4px`) and the body is 17 px / 26 px. A read-only view uses the same sizes as an editable one.
- **Changing the selection doesn't animate** on a wide screen: the detail's content just changes (`router.navigate(url, { animate: !wide() })`). No sheet sliding in on load or on selection.
- **The same at every width.** Font sizes, gaps and surfaces don't change between breakpoints; only the number of columns does. A narrow layout is the wide one with fewer columns, not a different design.

## Bars and buttons

- **Navbar groups** (`.left`, `.right`) are Framework7's glass capsules. Put related buttons in one group (sidebar + new folder; share + more).
- **Hide empty groups.** A group with nothing in it still renders as a blank glass circle, so whenever a view drops its buttons (Recently Deleted has no search or compose):
  ```css
  .navbar .left:not(:has(> *)), .navbar .right:not(:has(> *)) { display: none !important; }
  .navbar .navbar-inner > .right { margin-left: auto !important; }   /* stays trailing without a left group */
  ```
- **Always put `.left` in the DOM**, even empty (the rule above hides it). A `.right` that is the bar's only child is positioned absolutely by Framework7 and its capsule runs off the corner.
- **Don't render a hidden Back.** A Back link hidden with CSS still widens its group's glass; render it only when it can be used (`!wide()`).
- **Compose** sits in the detail's navbar (leading group) as in Notes, and in the empty-detail page too. A sidebar toggle shows only while the sidebar is hidden.
- **Text buttons** in a bar (Recover, Delete) sit in a group on the trailing edge; the destructive one is red.

## Components

- **Searchbar:** Framework7's Searchbar, expandable behind a magnifier in the list's bar or inline on a landing page, with its own glass on the input: `f7.searchbar.create({ el, customSearch: true, disableButton: false })` and filter in your own code. Don't style an `<input>` to look like one.
- **Popover menus:** Framework7's Popover with a List of links, icons leading, destructive last and red. Round it with `--f7-popover-border-radius: 22px`; leave the glass alone.
- **Swipe actions** (`swipeout`): v9's rows are translucent, so closed actions under a row catch taps. Turn them off until opened:
  ```css
  .swipeout:not(.swipeout-opened) .swipeout-actions-right { pointer-events: none; }
  .swipeout.swipeout-opened .swipeout-actions-right, .swipeout-actions-right a { pointer-events: auto; }
  ```
- **Dialogs** for confirmations (permanent delete), **toasts** with an Undo for reversible ones (moved to Recently Deleted), **popups** for small forms. A popup's primary button is a filled capsule (`border-radius: 999px`).
- **Forms** follow iPadOS: an error shows in the row's footer, the primary button is disabled until the form is valid, no error banner.
- **Empty states:** a large secondary-colour icon, a 20 px semibold title, one line of secondary text, centred ("No Note Selected / Pick a note, or start one.").

## The NeoCloud desktop (`flying-dice/neocloud-apps`)

The desktop is a vOS-style home screen that opens apps as framed windows (iframes). Its rules, so other apps fit inside:

- A 28 px status bar (date and time, version, search) over a wallpaper; a home grid of icons from the `registry` KV namespace; the Framework7 Searchbar filters it.
- **Windows:** a white grabber bar (`#000` in dark) with a centred "•••" that opens a glass popover: Window, Full Screen, Split Left, Split Right, then Reload and Close. No title in the bar. A vOS corner-arc grip resizes. Corners 14 px.
- **Bands:** a full-screen window leaves equal 36 px bands, measured from the screen edges, top and bottom (the status bar sits in the top band, the home bar in the bottom), and 10 px at the sides. Splits are halves with a 10 px gap, quarters likewise. Drag a window to an edge or corner to snap it, with a preview of the box.
- **The home bar** is 134 × 14 px, fully rounded, centred across the screen and in the bottom band, with a hit area covering the band.
- **Narrow screens** (< 700 px) show one window at a time, in the full-screen box: same bands, gaps and corners as a wide full screen, never flush and square.
- An app inside a window must look right at any window size, since a split makes an iPad-sized app a phone-sized one.

## Compare against the real app

When matching an Apple app, compare by looking, not by guessing:

1. Get a screenshot of the real app (ask the user, or use one they gave) in the same state (same folder, a note open, sidebar shown).
2. Render the web app at the same size and state, light and dark. Give the app a demo mode for repeatable states: `?demo&keys=view:deleted,select:3` with a fixed clock and locale.
3. Look at both side by side and catalogue every difference in `design/<app>-comparison.md`: what, where, the real app's value, ours, and a status. Look with your eyes; don't diff pixels with PIL.
4. Work through the list, biggest first (surfaces and colour, then layout and spacing, then type, then details). Re-shoot after each batch.

## Verify before saying it's fixed

Drive the page with playwright-core and measure. A copy is at `~/Projects/celld-test/node_modules/playwright-core` (the playwright MCP browser may be held by another session). Keep the scripts in the scratchpad.

```js
import { chromium } from "/Users/jonathanturnock/Projects/celld-test/node_modules/playwright-core/index.mjs";
const browser = await chromium.launch();
for (const colorScheme of ["light", "dark"]) {
  const page = await browser.newPage({ viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, colorScheme });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${process.env.BASE ?? "http://127.0.0.1:18500"}/apps/notes/`);   // your scratch node await page.waitForTimeout(2500);
  // measure: boxes, computed styles, counts of what shouldn't be there
  const empties = await page.evaluate(() => [...document.querySelectorAll(".navbar .left, .navbar .right")]
    .filter((el) => el.offsetParent && el.getBoundingClientRect().width > 0 && el.children.length === 0).length);
  await page.screenshot({ path: `${process.argv[2]}/main-${colorScheme}.png` });
  console.log(JSON.stringify({ colorScheme, empties, errors }));
}
await browser.close();
```

- **Expected 4xx replies** (a 422 for divide by zero) appear in the console as `Failed to load resource`; filter those out instead of counting every console error. Count `pageerror`s strictly.
- **Tab order:** reload the page before walking it; `blur()` doesn't reset where Tab starts.
- Sizes to check: the design's own sizes first (its minimum, e.g. 320 × 480, and landscape 852 × 393), then iPhone 390 × 844, just under and over each breakpoint (690, 710, 890, 910), iPad 11" 1194 × 834, iPad 13" 1376 × 1032. Inside the desktop, check a window at full screen and at a split.
- Report numbers ("16 px from the trailing edge, as on an ordinary note"), and look at the screenshot before you say it's done.
