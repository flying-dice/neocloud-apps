# Notebooks

Read and write Markdown notes with links, backlinks and tags, in separate notebooks, laid out as iOS 18 Notes. App id
`notebooks`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen.

- `requirements/`: the vault: the [index](requirements/index.md), the stories, the decisions and the designs.
- `requirements/prototype/`: the SwiftUI prototype, the design for iPhone and iPad (`project.yml`, `Sources/`), its light
  baselines in `screens/`, and the spec the web UI is checked against in `spec/` (`bun run spec:extract`).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. `bun run dev` for the dev server (`NOTEBOOKS_API_ORIGIN` proxies its `/api` to a deployed
  Notebooks), `bun run build` for the release build, `bun run check` to type-check.
- `tests/spec/`: the UI spec; `fixtures.js` answers the API with the prototype's sample data.
- `bun run neoc2:stage -- --target dev notebooks` (from the root) builds and checks its archive for NeoCloud. Only a
  person deploys it, with `bun run neoc2:deploy -- --target dev notebooks`.

## How it's built

The places (notebooks, the library, tags) › a place's notes (or the graph) › the note, in shell stacks; on iPad the kit's
`nc-split-view-controller` shows them as three columns, as iPadOS Notes (rule 19). Go to Note and New Notebook are the
kit's `nc-sheet`s, the questions `<notebooks-alert>`s (`src/alert.ts`, the kit's alert as UIKit's: below), both shown while
the state says so. Empty, loading and
failed lists are the kit's `nc-content-unavailable-view`.

- `src/rules.ts`: the prototype's rules (`Model.swift`'s `Rules`) with no DOM: tags, links, excerpts, times, date
  groups, title and name checks, Go to Note's ranking, the graph's layout, and the Markdown's blocks and inline runs.
- `src/store.svelte.ts`: the state and what changes it, over `src/api.ts` (the backend's routes). Writing is kept about
  0.8 s after typing stops; every 3 s the app asks for what changed elsewhere, and an agent's change to a note with
  unsaved text, or a note deleted elsewhere, is a question (stories/016).
- The shell has no pieces for a note, so these are the app's own, from kit atoms: `NoteRow` (a note as Notes lists it:
  the title over the time and the start of the text), the notebooks' rows in `PlacesScreen` (a checkmark for the open
  one), `Markdown` and `Inline` (the formatted note, with tasks that tick), the graph in `GraphScreen`, and the reader
  and writer in `NoteScreen`.
- What the kit doesn't do yet, the app's own until a second app needs it (reported for the kit):
  - `src/alert.ts`: `<notebooks-alert>`, the kit's alert that stacks its two actions (cancel last) when a title won't
    fit on one line in half the alert, as UIKit's does ("Save as New Note"), and whose dialog is the card, named by its
    title.
  - `src/symbols.ts`: the note.text symbol, which the kit has the measured box for but no glyph (it draws an empty frame).
  - The held note's back button (`NoteScreen`): the kit's can't be turned off, so a dimmed bar item draws it in its place,
    chevron and title where the back button's are.
  - Row separators (`App.svelte`): the kit's one-pixel box vanishes or thickens in Chromium's emulated 3x; the app draws
    the same hairline as a gradient. Place rows start theirs under the name (`PlacesScreen`).

The backend gained two things the design needs: each notebook's note count in the workspace (the places show it), and
`GET /api/workspace/:id`, the same as `?notebook=` with the notebook in the path.

## Where the design overrides the style guide

- **Done is not the outermost item while writing** (rule 4's selection precedent puts it trailing): Edit and Done share
  the second place so New Note stays outermost and the bar doesn't move (requirements/decisions/003-read-then-write.md).
- **The notes start lower under the search field** than the shell puts them, as the prototype has it
  (`--nc-search-after: 0px` on the notes' and Go to Note's screens, against the shell's −10).
