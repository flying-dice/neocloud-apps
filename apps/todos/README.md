# Todos

Keep track of your todos with smart lists and lists of your own, as Reminders does. App id `todos`. Rules and commands
are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (iPhone and iPad, light and dark), designed after iOS
18 Reminders in the house style; its handover is [`requirements/designs/001-todos.md`](requirements/designs/001-todos.md).
The stories, decisions and open questions are in [`requirements/index.md`](requirements/index.md).

- `requirements/`: the vault (stories, decisions, designs) and the prototype.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI, Svelte on `@neocloud/shell`, laid out as `apps/notes-svelte`. `todos.ts` holds the rules (no
  DOM), `api.ts` the backend's routes, `store.svelte.ts` the window's state; one stack on a phone (Lists › a list › a
  todo, opening on Today) and the kit's three-column split view on iPad (`App.svelte`).
- `tests/spec/`: the UI spec. `fixtures.js` answers the API with the prototype's sample data; `bun run test:spec` builds
  and checks every screen against `requirements/prototype/spec/` (reports and `*.web.png` in `build/spec/`).
- `bun run spec:extract` captures the prototype's spec; `bun run dev` serves the web UI (`TODOS_API_ORIGIN` points its
  `/api` at a node); `bun run check` type-checks it.

The backend's `PUT /api/lists/<id>` (a list's name and colour, story 015) was added for List Info.

It runs on [NeoC2's NeoCloud host](../../AGENTS.md#neoc2s-neocloud-host), with its own PostgreSQL database. Only a person
deploys it, with `bun run neoc2:deploy -- --target dev todos`.

## Not available on this host

**The agents' operations** (stories 011–013): the exports `tools_list_todos`, `tools_add_todo` and `tools_complete_todo` are
gone, because the host has no calls between apps. Nothing replaces them yet, so agents can't find a list by its name, or
list, add or complete todos as [their design](requirements/designs/002-agent-operations.md) says. The window still follows
every change to the board that another client makes (story 010).

## Behaviour checks

Run `bun run features:prototype` on a Mac with the iPhone 16 Pro simulator. Commit
[`prototype-results.json`](tests/features/prototype-results.json) alongside the [story scenarios](tests/features/).
Then run `bun run test:spec`. A changed scenario needs a fresh prototype pass before the web check can run.

- Stories 001–009 and 014–015 have shared scenarios. Each web test starts with its own sample board. Changes persist
  through subsequent reads in that test, so a poll can expose a lost edit.
- [Board checks](tests/spec/board.spec.js) exercise things the shared steps cannot observe, including saved fields,
  keyboard undo, retry requests and a second writer (010). They simulate the node. Agent tool contracts (011–013)
  aren't checked, because the host can't offer them.
- [Issue #28](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/issues/28) tracks the missing draft
  after a refused addition. The web test runs on every build. Remove its expected failure once the draft survives.

## Where the design overrides the style guide

- **The first group sits 16 pt under the search field** on the overview, as Reminders' does, not 20 pt to a header: the
  first group has no header (the first section's `--nc-m-list-grouped-section-spacing`).
- **The iPad's sidebar button is the list's own**, not the system's, so the todo's bar holds only the expand arrows
  when the list is hidden (rule 19).

## Built app-locally (shared needs, reported)

- **Rows of 44 pt with a 30 pt tile** (`TileLabel.svelte`): the shell's `nc-row symbol tile` draws Settings' 29 pt tile
  with 11 pt above and below (51 pt rows); the prototype's rows are 44 pt.
- **Tiles that follow dark** (`Tile.svelte`): the kit's `iconTile` fills its square with UIKit's light values in both
  appearances (Settings' icons), where the prototype's tiles take the dark ones (sampled in dark: blue 10,132,255, not
  0,122,255), as its titles and swatches do. The tile is one image: the white symbol from `iconTile` on a clear square,
  the square its background in the colour's CSS variable.
- **Row separators** (`src/rows.css`), three gaps in the kit and shell, each seen on every list (Chats' too):
  - *Drawn at all, one device pixel thick.* The kit's hairline is a box of 1/scale px, which Chromium on macOS lays out
    in whole CSS pixels: measured on Work, the line under row 2 (y 162.67–163.0) was never drawn and the My Lists lines
    were 3 device px. A 1 px box scaled to the hairline draws one device pixel wherever it falls.
  - *From the text*, where the row's content is the app's own (the checklist, the places, Details' Due Date and Flag):
    the kit starts it at the row's margin (20 pt), the prototype at the title (59 pt; 62 and 65 pt after a tile). Each
    such content names its kind (`data-separator`) and the separator starts there.
  - *Under a plain list's last row*: the shell's `nc-section` hides the last row's separator in every list; Reminders'
    checklist (and the kit's own plain list) draws it. Drawn by the app as the last row's `::after` (it doesn't slide with
    a swipe, as the kit's does).
- **A solid menu platter** (`src/menu.css`): the kit's menu is a backdrop blur under a 64% tint; where the blur isn't
  drawn (the spec's Chromium; WebKit's screenshot path) the rows behind read through it (Work › ⋯). The page's own
  colour under the panel gives the same platter (31 over black, 245.5 over white) and keeps it solid everywhere.
- **A multi-line text field** (`AutoText.svelte`, the title and notes): `nc-text-field` is one line and `nc-text-view`
  has no placeholder or input events.
- **The colour-swatch row** (design, Known limits 6) and **the refused field's sentence** (decision 010; Known limits 7).
- **The flag symbol** (`flag.fill`), drawn in `main.ts` until the kit has it.
- **The inline date picker in a Form row**: SwiftUI's weeks are 45.67 pt apart there, the kit's 43.67 (UIKit's list
  row); set with the picker's `--cal-row`. The kit also names today's day without "Today, ", has no "Month" header
  element, and draws the selected day, when it is today, tinted rather than filled.

The spec's `ignore`s each say why in `requirements/prototype/spec/screens.json` (`$ignore`): the coloured title the
prototype's principal toolbar item reports twice, the kit's alert title on its window-wide host (as Notes), the name
field's frame XCUITest widens to the card, the date picker's names, and the search field's mic while editing.

## Not built yet

- Undo on a touch screen (story 006): ⌘Z only, as the design's open question says.
- Not run on the iOS simulators in this stage: the spec runs in Chromium at the iPhone 16 Pro's size; iPad checked in
  Chromium at 810 × 1060, light and dark.
