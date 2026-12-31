# Containers

The containers on a node's Docker, its Compose stacks, images, volumes and networks, and the person's own image recipes.
Modelled on iOS 18 Files, in the house style. On NeoC2's NeoCloud host only the recipes work
([below](#what-works-on-neoc2s-neocloud-host)).

App id `containers`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault. [index](requirements/index.md), stories (what a person achieves), decisions, and the
  design pages: [Containers](requirements/designs/001-containers.md) (the screens) and
  [Containers API](requirements/designs/002-containers-api.md) (the agents' operations).
- `requirements/prototype/`: the SwiftUI prototype, the design (`project.yml`, `Sources/`), and `spec/`, the screens the
  web UI is checked against (`bun run spec:extract`). Its baselines are `spec/<device>/<screen>.png` (dark) and
  `screens/` (light).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI, Svelte on `@neocloud/shell`, laid out as `apps/notes-svelte` (below).
- `tests/spec/`: the UI spec. `bun run test:spec` builds the app and checks every screen of the prototype on the web
  build, with the API answered by `fixtures.js` (the prototype's sample data); reports go to `build/spec/`.

`bun run dev` for the dev server (`CONTAINERS_API_ORIGIN=https://<node>` answers the API from a node), `bun run build`
for the release build, `bun run check` to type-check, `bun run neoc2:deploy -- --target dev containers` (from the root, by a person)
to deploy.

## Running the stories

Run `bun run features:prototype` in this folder to record the scenarios in `tests/features/` on the iPhone
simulator. Then run `bun run test:spec` to replay them on the web build and check the captured screens.
`tests/spec/boundaries.spec.js` also checks form values, requests, refusal paths and changes between reads.
Each browser test gets a fresh sample Docker. The tests never contact a daemon.

Stories 001–020, 023 and 025 have interface scenarios. The agent operations in 021, 022 and 024 have no exports
in the app manifest. They need separate integration tests, as do dependency ordering, rollback, storage and
permissions, launcher and installed URLs, and delivery of external Docker changes. The simulator and browser
tests check examples of each flow, not full acceptance of every criterion.

Known gaps under #28 include the following.

- Open logs show the last 200 lines once. The browser test for new output within two seconds runs as an expected failure.
- The app polls the container list every five seconds. Resources refresh during pulls. This doesn't cover
  subsecond bursts, all external resource changes or automatic recovery from disconnection.
- The form splits commands on whitespace. Shell quoting, host address, mount and variable validation still need work.

## How it's built

Places › a place's list › an item's card › its logs (or a recipe's build output), in shell stacks; on iPad the kit's
`nc-split-view-controller` in three columns (rule 19), the place's + top right of the item's panel (rule 20). The state
and its rules are `src/store.svelte.ts` and `src/model.ts`; the backend's routes are `src/api.ts`. Sheets are `nc-sheet`s
(`ContainerSheet.svelte`, `Sheets.svelte`), questions and refusals `nc-alert-controller`s (`Alerts.svelte`), empty and
failed states `nc-content-unavailable-view`. A container's swipe actions are `nc-action swipe` children of its row; its
touch-and-hold menu is the list's `contextMenuProvider`, so the list lifts the row held and a hold never also opens it.

The shell has no state tile, item row, card header or repeating form field, so these are the app's own, from kit atoms:
`Tile.svelte` (a state or resource as a Settings icon, its symbol at 45 % of the tile in points as the prototype's, where
the kit's `iconTile` fits every symbol to 70 % of it; a spinner while Docker works), `ItemRow.svelte` (Files' row, its
name shortened in the middle), `CardHeader.svelte` (Assistants' card header with its action tiles) and the forms' −/⊕
rows.

What the node's Docker shares (story 025) comes from `operations` in `GET workspace/docker`: `start`, `stop` and
`restart` make starting and stopping, `logs` logs, `create` changes, `images`, `volumes` and `networks` their places,
`build` building. Until the node answers, everything is taken as shared. With `supported: false` there is no Docker at
all: every place but Recipes says that it isn't available, with the node's `reason`.

## What works on NeoC2's NeoCloud host

The host gives apps no Docker, so there is nothing to show or change but recipes.

- **Kept:** listing, adding, changing and removing recipes, in the app's own database. A request holds 256 KB at most.
- `GET workspace/docker` answers `supported: false`, no `operations` and the `reason`.
- **Answers 501 with `code: "not-supported"`, and changes nothing:** `PUT workspace/docker`, everything under
  `workspace/containers`, `stacks`, `images`, `volumes` and `networks`, also the lists, because an empty list would say
  that Docker has none, and `POST|DELETE recipes/<id>/build`.
- **Not carried over:** recipes from the legacy host. Add them again.

## The routes of a node with Docker

The web UI is built for these, and the fixtures answer them. No backend serves them now. `GET workspace/containers[/<id>]`,
`POST workspace/containers`, `POST workspace/containers/<id>/start|stop|restart`, `GET workspace/containers/<id>/logs`,
`GET workspace/images|volumes|networks`, `DELETE workspace/containers/<id>[?volumes=1]`, `PUT workspace/containers/<id>` (recreate), `POST
workspace/stacks/<name>/start|stop|restart` (a refusal names `container` and `started`), `DELETE workspace/stacks/<name>`,
`POST workspace/images/pull`, `POST workspace/images/pull/cancel`, `POST workspace/images/prune` (`freed` bytes), `DELETE
workspace/images/<id>`, `POST|DELETE workspace/volumes[/<name>]`, `POST workspace/volumes/prune` (`removed` names), `POST|DELETE
workspace/networks[/<name>]`, `PUT workspace/docker` (`address`), `POST|DELETE recipes/<id>/build`. It reads
an inspection's `command`, `entrypoint`, `restart_retries`, `health`, `mounts` (a
list), `networks`, `env`; a row's `pending` (Docker starting or stopping it); images with `name`, `digest`, `size`
(bytes), `created` (Docker's words) and `containers` (names); volumes and networks with `created`, `containers`,
`builtin`; recipes with `last`, `building`, `cancelled` and `output`. The `images`, `volumes` and `networks` operations
also offer pulling, creating, pruning and removing. The fixture uses short sample IDs for navigation.

## Where the design departs from the style guide

- The search field sits closer under the bar than the shell puts it, as in Chats and Assistants (the style guide's open
  question).
- Items' cards draw no title in the bar (the header names the item), as Assistants' card, as Contacts.
- The search field stays under the bar as the list scrolls (the prototype's), where the shell lets it scroll away.
- Empty states on a page without search sit about 12 pt above the middle, as SwiftUI sets them (measured).

## Shared needs (the kit and the spec tools)

- Symbols not in the kit's bundled set: `opticaldisc` (Images: drawn by the app, `src/symbols.ts`), `arrow.clockwise.circle.fill` (the
  restart tile: `arrow.clockwise`), `arrow.right` (a port's arrow: the → character).
- `nc-alert-controller`'s card has no `alertdialog` role or name (the app sets them); its message runs paragraphs
  together; its action sheet's header sits a few points off UIKit's (screens.json `tolerance`).
- The kit's context menu for a lifted row was fixed with this app (`packages/kit`, `context-menu.ts`): a list row (the
  shell's `nc-row` too) lifts as a copy, an inset card at most the window's width less 16 pt each side (a plain row
  shrinks to it, as iOS 18 does); its menu goes above the row when below it would run into the bottom safe area, lines
  up with the leading edge under a row as wide as the window, and the screen behind is blurred itself, so nothing at
  its foot stays sharp. `hold` is checked at the default tolerance.
- `nc-row` has no way to size its `symbol` (the list's default is the large scale); the app sets a content configuration.
- `NCContextMenuInteraction` on a list row doesn't stop the row's own tap: a hold both opens the menu and opens the row.
  The list's `contextMenuProvider` doesn't have this, so the app uses it.
- `nc-content-unavailable-view`'s secondary button fires nothing (the app slots its own).
- `nc-list-section` takes a footer's spacing only when it updates itself, not when the section before it gains a footer.
- The spec tools have no `swipeRight` step, and their `longPress` uses the mouse, which the kit's context menu ignores:
  `tests/spec/prototype.spec.js` makes both gestures as a finger does.
