# Notes

Plain-text notes in folders, as iOS 18 Notes in the house look, and the operations agents use to list, read, write and
add to them. App id `notes`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions, and the design's handover
  ([designs/001-notes.md](requirements/designs/001-notes.md)).
- `requirements/prototype/`: the design, a SwiftUI app for iPhone and iPad (`xcodegen && xcodebuild -scheme
  NotesPrototype …`, see `project.yml`); `-selftest` runs the stories' rules. `spec/screens.json` lists the screens the
  web UI is checked against; `bun run spec:extract` writes their specs and baselines.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI, Svelte on `@neocloud/shell`, laid out as `apps/notes-svelte`.
- `tests/spec/`: the UI spec. `bun run test:spec` builds the app and checks every screen against the prototype, the API
  answered by `tests/spec/fixtures.js` (the prototype's sample notes). Reports and the web's screenshots go to
  `build/spec/`.

`bun run dev` for the dev server (`NOTES_API_ORIGIN=https://<server>` proxies `/api` to a NeoCloud server), `bun run
build` and `bun run check`. From the root, `bun run neoc2:stage -- --target dev notes` builds and checks its archive for
NeoCloud. Only a person deploys it, with `bun run neoc2:deploy -- --target dev notes`.

## Checking the stories

Run `bun run features:prototype` on a Mac with the iPhone 16 Pro simulator, then `bun run test:spec`.
Commit [the generated results](tests/features/prototype-results.json) with the [features](tests/features/).
Changing a filename, scenario name or step makes its proof stale. The web run refuses missing or failed
proofs. Rerun after changing the prototype or a starting screen too, since those changes leave the words intact.

Each browser test gets a fresh copy of the sample board at the captured time. Changes survive the next poll.
[Playwright](tests/spec/notes.spec.js) covers keyboard undo, editor values, text limits, narrow and wide
windows, retries and the second writer in story 010. The SwiftUI sample has no agent connection, so the
browser test simulates an agent editing and creating notes during a connection drop.

Stories 011–014 need integration tests against a server for the agent operations, including validation,
folder lookup, append semantics and the 20,000-character limit. Database expiry after 30 days, recovery
when the original folder is gone and delivery between live clients also need a server.

## How it's built

Folders › a place's notes › a note, in shell stacks: on a phone one stack opening on All Notes with Folders behind its
back button; on iPad the kit's split view in three columns (Folders hidden at rest, the note's expand button gives it the
whole window, compose top right of the rightmost panel). `src/store.svelte.ts` holds the state and the requests,
`src/model.ts` the rules and wording (titles, groups, times, limits, a folder name's checks). The questions (New Folder,
a taken name, Delete Folder, Delete Now, leaving a note that didn't save) are the kit's `nc-alert-controller`s; empty,
loading and failed lists its `nc-content-unavailable-view`. The board is read every 2 s while the window shows, so what
agents change appears (story 010).

The shell has no pieces for these, so they are Notes' own, from kit atoms:

- `NoteRow`: a note as Notes lists it, title, time and first line, and the folder on a third line; `nc-row`'s subtitle
  wraps and has no third line.
- The note's page (`NoteScreen`): the folder and date line over one text area that fills the screen and scrolls inside
  itself, with the red "Not saved" line and Try Again in its place (decision 005). `nc-content` pads the page 16 pt
  from the bar and grows the text area with its text; the prototype puts the line 8 pt under the bar and the text
  right under it, filling the screen.
- Folders' rows set the kit's list content (one line, the name cut with an ellipsis) with the count as a label
  accessory: `nc-row`'s `value` drops a long name's count under it.
- `src/symbols.ts` registers the symbols the kit doesn't draw yet (`pin`, `pin.slash` and their fills,
  `folder.badge.plus`, the expand arrows) as the app's own custom symbols.

## Where the design overrides the style guide

- **The notes list keeps UIKit's whole header spacing under the search field**: the first group starts 10 pt lower
  than the shell puts it (`--nc-search-after: 0px` on the list's screen, against the shell's −10), as the prototype
  has it.

## Where the spec is widened, and why

`requirements/prototype/spec/screens.json` gives each reason beside it (`$tolerance`, `$ignore`): the web keyboard's
form bar (compose, New Folder), the kit's alerts named on their window-wide host (an alert's title isn't compared; its
message and buttons are), its submenus opening in place, menu items recorded as whole rows, and the search field's
microphone giving way to its clear button. The search's words are read from each request in
`tests/spec/prototype.spec.js`, since the spec tooling hands the fixtures the path without its query.
