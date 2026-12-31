# DNS

The names a home network's machines are reached by, and the DNS server that answers for them. App id `dns`. Rules and
commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (nearest iOS 18 app: Settings, with the names as
Contacts' list and Notes' list and item), and the web UI is built from it on `@neocloud/shell`, laid out as
`apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen.

- `bun run dev` for the dev server (`DNS_API_ORIGIN` proxies `/api` to a running node), `bun run build` for the release
  build, `bun run check` to type-check.
- `bun run neoc2:deploy -- --target dev dns` (from the root, by a person) deploys it to the dev server.
- `requirements/stories/`: what the app must do. `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).

## How it's built

`src/App.svelte` lays the screens out. On a phone, one stack: DNS › Names › a name, and DNS › Log or a setting; it
opens on Names. On iPad, the kit's `nc-split-view-controller`: while Names is chosen, three columns as iPadOS Notes
(the DNS page hidden at rest, Names, the open name with Full Screen and New Name in its bar); with the log or a setting
open, two columns as iPadOS Settings (the DNS page, its row highlighted, beside the page). `src/store.svelte.ts` holds
the state and follows the prototype's Navigation (one path for the stack, the open thing for the columns);
`src/model.ts` holds the rules (spelling of names and addresses, sorting, the server's state in words), `src/api.ts` the
routes. New Name is an `nc-sheet`; delete and discard are `nc-alert-controller` action sheets; empty, failed, removed and
no-log states are `nc-content-unavailable-view`. The board is read every 2 seconds, so changes made elsewhere show
(story 015); a name open when it is removed elsewhere says so in place.

Pieces the shell lacks are the app's own, from kit atoms:

- `RowLabel.svelte`: a row's content as the prototype draws it (a 29 pt Settings tile, the title, a second line in
  subheadline grey, a value). The shell's `nc-row` draws a tile row 51 pt tall and its `subtitle` in caption type; the
  prototype's rows are 44 pt (66 pt with a second line) with the subtitle in subheadline.
- `Footer.svelte`: a section footer that turns red with a field's problem.
- The upstream servers' list with ⊖ and Add Server ⊕ (`UpstreamScreen.svelte`), as Assistants' repeating fields.
- `field.ts`: drives an `nc-text-field` from the state, and sets a switch row's `on` (Svelte reads an attribute named
  `on` as an event handler, so it can't be written in markup).

## Where the design overrides the style guide

- **The list sits 10 pt below the search field** on Names (`--nc-search-after: 0px`), as the prototype and Contacts
  have it, where the shell puts the first header close under the field.

## The API

`GET board`, `POST records`, `DELETE records?name&address` and `PUT settings/port|upstream|log_every` are in
`app/main.luau`. The window also uses `PUT server` `{ enabled }`, `POST server/retry`, `GET log` (`{ lines }`, null
before the server has first run) and `PUT docker` `{ address }`, and reads the server's `busy`, `docker_reachable`,
`docker` (`{ address, version, image }`) and `capabilities` (`control`, `log`, `docker`), as `tests/spec/fixtures.js`
answers them. `GET|POST|DELETE agent/records` are the agents' operations (stories 011 to 013).

## What works on NeoC2's NeoCloud host

The host gives apps no DNS server, no ports and no Docker, so **nothing answers for these names**. What is saved is the
wanted configuration for a host that can run the server (story 016), in the app's own database.

- **Kept:** adding, listing and deleting names (500 at most), and the port, upstream servers and logging settings, for the
  person and, for names, for agents.
- **Said in each answer:** the server is `supported: false`, `enabled: false`, `state: "absent"`, with no capabilities and
  the reason in `problem`. Its `port` is the saved one, on which nothing listens. The window shows "Not available on this
  host" with the switch disabled, and hides the Docker setting.
- **Answers 501, and changes nothing:** `PUT server`, `POST server/retry`, `GET log` and `PUT docker`.
- **Not carried over:** names and settings from the legacy host. Add them again.

## Not built or not verified

- The problem row at the top of Names is built as the prototype has it, though decision 006 marks it a proposal awaiting
  the product owner.
- Only the iPhone is checked by the spec (the manifest's device); the iPad layout was looked at in Chromium at
  810 × 1060, not compared screen by screen.
