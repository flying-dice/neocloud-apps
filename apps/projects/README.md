# Projects

A person's projects, each with its issues by status and its pages, as iOS 18 Reminders keeps lists. App id `projects`.
Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (iPhone and iPad), laid out as Chats' prototype; the
vault (`requirements/index.md`, stories, decisions, designs) says what it must achieve and why. The handover is
`requirements/designs/001-projects.md`, and the agents' operations are `requirements/designs/002-projects-api.md`.

- `bun run spec:extract -- --udid <iPhone 16 Pro>` (and `-- --device "iPad (7th generation)" --udid <iPad>`) captures
  the prototype's screens into `requirements/prototype/spec/`, the baselines the web UI is checked against.
- The prototype's rules: launch it with `-selftest` (`xcrun simctl launch --console-pty <device>
  dev.neocloud.projects.prototype -selftest`).

## How it's built

The web UI in `src/` is Svelte on `@neocloud/shell`, laid out as `apps/notes-svelte`, built from the prototype:
Projects › a project (its issues or its pages) › an issue or a page, in shell stacks; on iPad in the kit's split view.
`bun run test:spec` checks it against the prototype screen by screen (`tests/spec/`, the API answered with the
prototype's sample data); `bun run check` type-checks it. `app/` is the manifest (`neocloud.json`) and the Luau backend
(`main.luau`), unchanged.

- `src/model.ts` holds the rules (statuses, keys, limits, search, the page tree, Markdown), `src/store.svelte.ts` the state
  and the requests (`src/api.ts`). The workspace is fetched again every second while the window shows, so an agent's
  change appears within about a second (story 021); a page being edited is left alone and the person is told.
- Sheets are the kit's `nc-sheet`, questions its `nc-alert-controller`s, empty, loading and failed lists its
  `nc-content-unavailable-view`, Issues or Pages its `nc-segmented-control`, an issue's Status, Type and Priority its
  pop-up menus, an issue's long press its `NCContextMenuInteraction`.
- The shell has no Reminders pieces, so these are the app's own, from kit atoms: `TwoLines` (a row's title over its grey
  line: an issue's up to three lines, a page's with when it changed), the status headers with their counts, the board
  (`Board.svelte`), the page reader and its Markdown (`PageScreen.svelte`, `Markdown.svelte`: the prototype's blocks,
  a bullet as its own text), the page editor's fields, `QuickAdd` (a new issue typed in place) and dragging an issue to
  another status (`drag.ts`, HTML drag and drop).
- A press and hold with a mouse or trackpad opens an issue's menu too (`menus.ts`), as iPadOS does with a pointer: the
  kit answers only a touch's long press and a secondary click.

## Where the design overrides the style guide

- **The list sits 10 pt lower under the search field** than the shell puts it, as the prototype has it
  (`--nc-search-after: 0px` on Projects).
- **Issues or Pages is a segmented control under the bar**, where the house puts search, as the prototype has it. On the
  web it scrolls with the list; the prototype pins it.

## Spec exceptions

`requirements/prototype/spec/screens.json` says, beside each, why a check is widened or left out: the kit's alert
reports its alertdialog role on the whole window, its context menu hangs below the row where iOS 18 put it above, its
back button truncates a long title where UIKit says Back, its search field shows the clear button where the prototype
keeps dictation, and the web's keyboard is taller by Safari's form bar.

## Not built yet

- Colours follow the order projects were made (the backend keeps no colour): a project's colour is its id's place in
  the rotation, so deleting the newest project lets the next one take its colour again.
- A project's view (list or columns) is kept on the device, not in the backend.

## On iPad

Three columns, as iPadOS Notes (style guide rule 19): Projects (hidden at rest), the project's issues or pages, and the
open issue or page. The add button (New Issue or New Page) sits top right of the rightmost panel (rule 20). A project's
board takes the window beside the hidden projects instead, and an issue opens over it (decision 008).
