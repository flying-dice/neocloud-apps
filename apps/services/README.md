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
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`). It can't reach any services on NeoCloud
  ([below](#what-works-on-neocloud)).
- `src/`: the web UI. `tests/spec/`: the UI spec, with the prototype's sample data as the API's answers (`fixtures.js`).
- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.

## What works on NeoCloud

**No service can be read or changed.** NeoCloud's host gives apps no service manager, and the native `service_manager`
module that Services used doesn't load there. What is left is the page, its entry on the desktop and an API that says
so. The list shows "No Service Manager" with the host's sentence, and New Service is greyed.

`GET api/health` answers 200 `{ "status": "ok" }`. Every route under [The API](#the-api), reads and changes, answers 501
`{ "status": "unavailable", "code": "service-provider-unavailable", "error" }` before the request is read, so nothing is
ever started, stopped, changed, registered or unregistered. Browsing and reading services (stories 001 to 004, 011 and
015) and changing them (005 to 009) are therefore not available. The web UI for them is kept, and the UI spec plays it
against sample data, which doesn't mean that it works on this host.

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

This is what the web UI speaks, for a host with a service manager. On NeoCloud each route answers 501, as
[above](#what-works-on-neocloud). The reads are `GET api/services` (`{ manager, services }`, or an error with code
`service-provider-unavailable` when there is no manager) and `GET api/services/<unit>` (the definition). The changes are
the routes that stories 005 to 009 need, and the web UI offers them only when the manager says `changes: true`.
Without it, the app reads as decision 005 says (no action rows, New Service greyed, one footer saying why).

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
