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

## Where the design overrides the style guide

- **The first group sits 16 pt under the search field** on the overview, as Reminders' does, not 20 pt to a header: the
  first group has no header (the first section's `--nc-m-list-grouped-section-spacing`).
- **The iPad's sidebar button is the list's own**, not the system's, so the todo's bar holds only the expand arrows
  when the list is hidden (rule 19).

## Built app-locally (shared needs, reported)

- **Rows of 44 pt with a 30 pt tile** (`TileLabel.svelte`): the shell's `nc-row symbol tile` draws Settings' 29 pt tile
  with 11 pt above and below (51 pt rows); the prototype's rows are 44 pt.
- **A row's separator from its text** where the row's content is the app's own (the checklist, the places): the kit
  starts it at the content's edge (20 pt), the prototype at the title (59 pt, 82 pt on the overview).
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
