# Pages

Publish folders of this machine as sites that others on the network read in a browser, laid out as iOS 18 Settings.
App id `pages`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` ([design](requirements/designs/001-pages.md)), and the
web UI is built from it on `@neocloud/shell`, laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the
prototype screen by screen. The vault (`requirements/`) holds the [index](requirements/index.md), the stories, the
decisions and the designs.

- `bun run dev` for the dev server (`PAGES_API_ORIGIN=<node>` sends its `/api` to a running Pages), `bun run build` for
  the release build, `bun run check` to type-check.
- `bun run spec:extract -- --udid <simulator>` writes the prototype's spec and baselines to `requirements/prototype/spec/`;
  `bun run test:spec` builds and checks every screen (reports and `*.web.png` in `build/spec/`).
- `bun run neoc2:deploy -- --target dev pages` (from the root, by a person) deploys it to the dev server.
- `app/`: the manifest (`neocloud.json`) and the Luau backend (`main.luau`).

## How it's built

The places › a place's sites (or Log, or Settings) › a site (or a setting's page), in shell stacks; on iPad three
columns in the kit's `nc-split-view-controller` (STYLE-GUIDE rule 19): the places hidden at rest, the sites beside the
open site, and Log and Settings in the item column beside the list (decision 007). Add Site is top right of the list on
a phone and of the item column on iPad (rule 20). The form is an `nc-sheet`, the questions (remove, discard) the kit's
action sheets, popovers from their button on iPad. Empty, loading and failed states are `nc-content-unavailable-view`.

- `src/model.ts`: the rules (the checks a site's values pass, what a row and the status say), ported from the
  prototype's `Model.swift`. `src/store.svelte.ts`: the state and what changes it. `src/api.ts`: the backend's routes.
- `tests/spec/fixtures.js`: the prototype's sample data in the API's shapes, a scenario per screen (`web.api` in
  `requirements/prototype/spec/screens.json`). `tests/spec/prototype.spec.js` runs the swipe screens' drag itself.

Pieces the shell doesn't have, Pages' own from kit atoms:

- `content.ts`: a site's and the status's rows are the kit's content configuration on the shell's `nc-row` (a 29 pt
  picture, body over a subheadline line, 64 pt rows), as the prototype draws them; the row's attributes give UIKit's
  subtitle cell (a caption line, 44 pt).
- `Spinner.svelte`: the spinner in place of a row's picture while its site turns on or off (decision 006).
- `FieldRow.svelte`: a value's name, then its field (the form, the port and the Docker address), as Settings' Other
  Network sheet. The name turns red while the form refuses that value: the docs have no pattern for an invalid field,
  so this is proposed for the shell or kit (a field row with a label and an invalid state). Its red is set per scheme
  with a media query: the build rewrites `light-dark()` in a stylesheet to depend on a `color-scheme` the stylesheet
  doesn't set, which left the name white.
- `Footer.svelte`: a section footer that turns red when it refuses a value or says why a site isn't served.
- `SitesScreen.svelte`'s `removeAsks`: Remove has no full swipe (decision 005); the shell's swipe actions always do.
- `SiteScreen.svelte` sets the switch row's `on` as a property: Svelte reads an attribute named `on` as an event handler.
- `SiteScreen.svelte`'s Remove Site drops `destructive` while a change is in flight: the shell's `nc-row` draws a
  destructive row red even when it is `disabled`, where iOS greys it (as the prototype does).

## Where the design overrides the style guide

- **The list sits 10 pt further under the search field** than the shell puts it (`--nc-search-after: 0px` on the
  sites' screen, against the shell's −10), as the prototype has it (the open question the style guide lists).

## Checking the stories

Run `bun run features:prototype` here to play stories 001–015 and 019 on the SwiftUI simulator. Commit the
result with any changed scenarios. Then run `bun run test:spec` to replay them against the built web app,
check the captured screens and exercise web boundaries, including refreshes and refused writes.

Each test uses an isolated in-memory API. Opening a site checks the browser call without visiting the site.
The fixtures model the intended contracts below. They cannot verify Docker, folder access, HTTP serving,
the live node’s health or request checks, or agent list, add and removal (016–018). Those need integration tests.

## What works on NeoC2's NeoCloud host

**Pages can't publish sites there.** The host gives apps no Docker for the web server and no folders of the machine, so
Pages keeps no sites either: story 019 asks for none, and nothing that offers to add one, on such a node.

- `GET|POST workspace/sites`, `PATCH|DELETE workspace/sites/<id>`, `PUT workspace/settings`, `POST workspace/server` and
  `GET workspace/log` answer 501 with a sentence in `error` and `code: "unsupported"`, and change nothing. A request that
  isn't from Pages itself still gets 403 first.
- For the 501 of the list, the window shows "Hosting Unavailable" with that sentence, also in Log and Settings, and Add
  Site is disabled. It takes a 200 with `hosting: false` (and maybe a `reason`) the same way, as the fixtures answer.
- Sites on a legacy host are containers of its Docker. They stay there, and are not listed here.

## Not built yet

- Publishing: the one shared server rebuilt on every change (decision 002), hostnames, another machine's Docker and the
  log. All need a host that can serve folders. The web UI and `tests/spec/fixtures.js` have their contract.
- Story 019's question (who turns hosting on for a node that can't host) is open.
