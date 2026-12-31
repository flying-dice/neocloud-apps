# Keychain

Where a NeoCloud node keeps passwords, for the person and for the agents and apps they run. Designed after iOS 18
Passwords ([requirements](requirements/index.md), [design](requirements/designs/001-keychain.md)).

App id `keychain`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype (XcodeGen, `-selftest` checks the stories' rules), which is the
  design; its spec (`requirements/prototype/spec/`) is what the web UI is checked against.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI, Svelte on `@neocloud/shell` (laid out as `apps/notes-svelte`). `bun run dev` serves it.
- `tests/features/`: run `bun run features:prototype` to record the iPhone scenarios before `bun run test:spec` replays
  them on the web. Copy scenarios use the Swift model’s clipboard and a page-local mock in Chromium.
- `tests/spec/`: the UI spec. `bun run test:spec` builds the app and checks every screen against the prototype, with the
  API answered by `tests/spec/fixtures.js` (the prototype's sample keychain); reports and the web's screenshots go to
  `build/spec/`.
- `tests/spec/boundaries.spec.js`: checks beyond shared steps, including late replies, character limits, persistence
  across reloads and the open-list part of story 012. An external addition is simulated through the fixture. Agent
  contracts (011 and 012), inter-app permissions (015), clipboard history and real keyring prompts need integration tests.
  Tests marked with `test.fail` and #28 reproduce known gaps.

## The web UI

| File | What it holds |
| --- | --- |
| `src/keychain.ts` | The rules, with no DOM: order (host2 before host10), places, search, the add form's refusals, the sentences. |
| `src/store.svelte.ts` | The state and what changes it: opening, the open place and item, Show (late answers change nothing), copy, delete, New Item. |
| `src/api.ts` | The backend's routes: `health`, `items`, `items/reveal`, `items/remove`. |
| `src/App.svelte` | The window: the kit's split view (three columns on iPad, one stack on a phone), the action sheets. |
| `src/PlacesScreen.svelte`, `ItemsScreen.svelte`, `ItemScreen.svelte`, `ItemPanel.svelte`, `NewItemSheet.svelte` | The screens. |

Rows are numbered in the order the window first sees them (the backend knows an item by its service and account), so
the spec's `item-<n>` are the prototype's numbers.

## The backend

**Keychain keeps no passwords on NeoC2's NeoCloud host.** The host gives apps no credential store, and its SQL and KV are
no place for secrets, so nothing is stored, not even the names of items.

- `GET /api/health` and `GET /api/capabilities` answer `status: "ok"` with `credential_access: false` and the `reason`. The
  window shows "No Keychain" with that reason, and offers nothing that needs one (story 014).
- `GET /api/items` and `POST /api/items`, `/api/items/reveal` and `/api/items/remove` answer 501 with a sentence in `error`.
  The body, which can hold a password, is not read. The list is a 501 too, because an empty one would say that there are
  no items.
- The host has no exports, so other apps can't ask for a password: `secrets_get` and `secrets_list` are gone (story 015).

Passwords in the credential store of a legacy host stay there; nothing here reads or moves them.

What the web UI is built for, and `tests/spec/fixtures.js` answers, is a host with a credential store: `POST /api/items`
with no password lists an item the keychain already holds (story 007), and refuses with 404 when it has none; with a
password it adds one, and refuses with 409 when the keychain already holds that service and account. A refusal from the
keychain itself is 423 (locked or said no) or 422 (not text); each reply carries the design's sentence. Deleting an item
the keychain no longer holds only takes it off the list.

## Where the design departs from iOS 18 Passwords and the style guide

- Where it differs from Passwords, the house style wins: small titles in a solid bar, Add Item top right, places as rows
  with a count and a chevron, item rows without one (rule 11).
- The search field sits closer under the bar than the shell puts it (`--nc-search-after: -1px`), as Chats and Assistants.
- The place rows and the item rows are drawn in the row (not with its `text`), so a long service or account stays on one
  line shortened in its middle, with the count beside it. Their separators start at the row's margin, not at the text as
  the prototype's do (a row with its own content has no way to say where its separator starts: reported).
- The opening state is the prototype's spinner over a subheadline line, not the kit's loading state (body text).
- Empty states without a button sit 12 pt higher than the kit centres them, as SwiftUI's ContentUnavailableView does
  (measured on the prototype).
- The item's bar has no title, as every house detail page: the service is named beside its tile and the back button
  keeps "All Items". On iPad an item panel narrower than 240 pt (the places shown in portrait) shows the item, or "No
  Item Open", in brief rather than breaking words (`requirements/decisions/008` and `009`).

## Not built yet, or not verified

- Every story that needs a credential store (001 to 013 and 015) waits for a host that gives apps one. For story 015,
  Keychain also shows no list of which apps may take a password (an open question in the index).
- The iPad layout is checked by eye in Chromium (three columns, the brief panel, expand), not by the spec, which covers
  the iPhone; it hasn't been run on the iPad simulator.
