# Services

The machine's background services: what is running, what failed and what each runs, laid out as an iOS 18 Settings
page, and in three columns on iPad as iPadOS Notes. App id `services`. Rules and commands are in the
[root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen.

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions and the
  [design handover](requirements/designs/001-services.md).
- `requirements/prototype/`: the SwiftUI prototype for iPhone and iPad, the design. `bun run spec:extract` captures its
  screens into `requirements/prototype/spec/` (iPhone 16 Pro and iPad (7th generation), dark); the light baselines are
  in `requirements/prototype/screens/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`). It only reads services today (story 015).
- `src/`: the web UI. `tests/spec/`: the UI spec, with the prototype's sample data as the API's answers (`fixtures.js`).
- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.

## How it's built

Filters › the list › a service, in shell stacks; on iPad the three sit side by side in the kit's
`nc-split-view-controller` (Filters hidden at rest, the service's expand button hides the list). New Service is an
`nc-sheet`; Unregister and discarding a touched form ask in action sheets, and a refused change is told in an alert
(`nc-alert-controller`). Empty, loading and failed lists are the kit's `nc-content-unavailable-view`.

- `src/model.ts`: the rules, with no DOM (readings into services, the filters, order and summary, the form's checks).
- `src/store.svelte.ts`: the state and every change; `src/api.ts`: the backend's routes.
- `src/App.svelte` and the screens: `FiltersScreen`, `ListScreen` (with `ServiceRow`), `ServiceScreen` (with
  `ServicePage`) and `RegisterSheet`.

The shell has no row of three lines or label-over-value row, so `ServiceRow.svelte` (a state tile, the name, the state
line and two lines of description) and the value rows in `ServicePage.svelte` are the app's own, inside `nc-row`s.
The kit's text view has no placeholder or disabled state, so the form's multi-line fields draw their placeholder, and a
busy service's description is made inert inside a disabled row (`src/fields.ts`, `ServicePage.svelte`).

### The API

The reads are served today: `GET api/services` (`{ manager, services }`, a 503 with code
`service-provider-unavailable` when there is no manager) and `GET api/services/<unit>` (the definition). The web UI
also speaks the change routes the change stories (005 to 009) need, and offers them only when the manager says
`changes: true`. The backend doesn't send it yet, so the deployed app reads as decision 005 says (no action rows,
New Service greyed, one footer saying why).

- `POST api/services/<unit>/start|stop|restart`, `PATCH api/services/<unit>` (`enabled`, `restart_policy`,
  `description`), `POST api/services` (a registration), `DELETE api/services/<unit>`: each answers the service's record
  as the machine now has it; 403 is told as Not Allowed.
- Optional on the list: `read_at` (when the machine was read, for the stale note) and `manager.keeps_delay`;
  `enabled` and `restart_policy` may be `unsupported`.

## Checking the stories

Run `bun run features:prototype` here after changing a scenario in `tests/features/`. Commit the resulting
`prototype-results.json`, then run `bun run test:spec` for the same scenarios, the screen comparisons and the
additional Playwright checks in `tests/spec/boundaries.spec.js`.

Each test has its own in-memory service manager. Changes persist across reads within the test. No test starts a
real service or changes a machine’s settings. Story 013 needs an agent interface. Live manager reads, permission
handling, environment redaction at the source and host change notifications still need integration coverage.

## Where the design overrides the style guide

- **The list starts right under the search field** (`--nc-search-after: 0px` on the list's screen): it is a plain
  list with no first section header, as the prototype has it.

## Differences from the prototype (the kit's, reported)

- The pop-up menu hangs 4 pt inside the row's trailing edge; SwiftUI's Form picker hangs it from the value, 20 pt in
  (the restart menu's spec allows for it). Its value is grey with grey chevrons; the prototype's is tinted.
- The list's separators start at the row's margin; the prototype's start where the names do (the kit puts a custom
  row's separator at its layout margin).
- The loading view has the medium spinner; the prototype's is the large one.
- The search field shows its clear button, not the microphone, while it holds text, even when not editing.
- The refusal alert's own frame isn't compared: the kit's alert controller is the whole window behind its card.
