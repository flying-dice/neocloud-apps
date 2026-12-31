# Processes

The programs running on the machine behind a NeoCloud node, how busy the machine is, and ending a program safely.
App id `processes`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen. The stories are in
`requirements/stories/`.

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions and the
  [design](requirements/designs/001-processes.md).
- `requirements/prototype/`: the SwiftUI prototype, the design (iPhone and iPad, light and dark). Its nearest iOS 18
  apps are Contacts (the list and a program's page) and Reminders (the ⋯ menu's Sort By submenu), laid out on iPad as
  iPadOS Notes. `bun run spec:extract` captures its screens into `requirements/prototype/spec/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. `bun run dev` for the dev server (`PROCESSES_API_ORIGIN=<node> bun run dev` proxies the API to a
  node), `bun run build` for the release build, `bun run check` to type-check.

## What works on NeoCloud

**No program or machine can be read, and no program ended.** NeoCloud's host gives apps neither the machine's processes
nor its measurements, and the native `sysinfo` module that Processes used doesn't load there. What is left is the page,
its entry on the desktop and an API that says so. All Processes and This Machine show "Readings Unavailable" with the
host's sentence and Try Again.

| Route | Answer |
| --- | --- |
| `GET api/health` | 200 `{ "status": "ok" }` |
| `GET api/processes`, `GET api/machine` | 501 `{ "error", "code": "unsupported" }` |
| `POST api/processes/<id>/terminate` and `/force-terminate` | 501 `{ "error", "code": "unsupported" }`, before the request is read; nothing is signalled |

The list, a program's page, endings and the machine's parts (stories 001 to 012) are therefore not available. The web
UI for them is kept, and the UI spec plays it against sample data, which doesn't mean that it works on this host.

## How it's built

Processes › All Processes (or This Machine) › a program (or a part), in shell stacks, on iPad in the kit's split view:
the places hidden at rest (the list's sidebar button shows them, choosing one hides them again), the program or part
beside the list with its expand button. `src/store.svelte.ts` holds the window's state (the last good reading, what is
open, the order and the refresh rate, what each ending did) and reads the node; `src/model.ts` holds the rules (order,
search, units, durations, the words of each ending and refusal); `src/api.ts` the routes.

The question before an ending is the kit's `nc-alert-controller` as an action sheet (a popover from the ending row on
iPad). Empty, no-results and unavailable states are the kit's `nc-content-unavailable-view`.

The shell has no rows of these shapes, so these are the app's own, from kit atoms: `ProcessRow` (name over PID and user,
CPU over memory), `PartRow` (a tile, a figure and a bar under the name), `UsageRow` (a figure with its bar), `FailedNotice`
(the failed-reading notice with Try Again), `Path` (a command or executable, monospaced, wrapping after each slash), and
the program's header row and its parent and child rows (one line each, the name cut with an ellipsis).

## What the API carries

The web UI speaks the routes [above](#what-works-on-neocloud), for a node that gives readings. The shapes are in
`src/types.ts`. Two of the fields are optional:

- a program's `refusal` (`permission_denied`, `own_process`, `too_soon`, `released`): why the node won't end it, said
  before the person tries (story 010). Without it the reason is said when the ending is refused, from the error's code;
  a zombie (state `Z`) is known from its state.
- the machine's `cores` (each core's use, for Processor's page, story 012) and `endings` (the ways it can end a program;
  both when absent).

`tests/spec/fixtures.js` sends them, from the prototype's sample data.

## Where the design overrides the style guide

- **The search field sits close under the bar**, as the prototype has it, not where the shell puts it
  (`--nc-search-after: -1px` on the list's screen, against the shell's −10), as Chats and Assistants.

## Where the web differs from the prototype (the kit's, reported)

`requirements/prototype/spec/screens.json` widens or ignores these, each with its reason:

- The kit has no `arrow.up.arrow.down` or `timer` symbol, so ⋯'s Sort By and Refresh rows show none.
- The kit opens a submenu in place where iOS 18 moves it up under the bar (14 pt); on iPad it opens the menu from the
  button's leading edge.
- The kit's search bar hides the dictation button whenever the field has text; iOS 18 keeps it while not editing.
- The kit's grouped list keeps 35 pt after its last group; SwiftUI's ends at the last footer.
- SwiftUI wraps an empty state's description narrower than the kit.
- Separators between some rows don't show at fractional row positions (the kit cell's transformed slide layer covers
  the hairline).
