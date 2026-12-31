# Terminal

Shells on the host, several at once in one window, as Messages lists conversations. App id `terminal`. Rules and
commands are in the [root AGENTS.md](../../AGENTS.md).

## What works on NeoCloud

**No shell can be opened.** NeoCloud's host gives apps no terminals and no processes, and the native `portable_pty`
module that Terminal used doesn't load there. What is left is the page, its entry on the desktop and an API that says
so. Opening Terminal, New Session and Try Again each show "Could not start" with the host's sentence.

| Route | Answer |
| --- | --- |
| `GET api/health` | 200 `{ "status": "ok" }` |
| `GET api/session` | 200 `{ "available": false, "error", "code": "unsupported" }` |
| `POST api/session`; `GET api/session/<id>/output`; `POST api/session/<id>/input` and `/resize`; `DELETE api/session/<id>` | 501 `{ "status": "unavailable", "error", "code": "unsupported" }`, before the request is read |

Not available, in terms of the stories: opening a shell, typing, output, window size, exit codes, reconnecting and
ending a shell on the host (001 to 005, 007, 008, 010, 011, 013, 016, 017 and 019). The web UI for them is kept, and
the UI spec plays it against sample data, which doesn't mean that it works on this host. For a session that
couldn't start, Session Info says "Unavailable" for the shell, its folder and the terminal type.

## Where things are

- `requirements/`: the vault (index, stories, decisions, the design page) and the SwiftUI prototype, the design
  (`requirements/prototype/`, `bun run spec:extract` for its spec).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI, Svelte on `@neocloud/shell` (laid out as `apps/notes-svelte`): `App.svelte` (the window, the
  iPad's two columns, the alerts), `SessionList.svelte`, `SessionScreen.svelte`, `InfoSheet.svelte`; `terminal.svelte.ts`
  (the window's sessions, each with its own xterm and connection), `connection.ts` (the backend's routes),
  `session.ts` (the rules, no DOM). xterm (`@xterm/xterm`, pinned here: only Terminal uses it) draws the output.
- `tests/spec/`: the UI spec (`bun run test:spec`), the API answered with the prototype's sample data
  (`fixtures.js`); the sample window's shells are handed to the page as `window.terminalSample` (`src/main.ts`).

## Where the design overrides the style guide

- **A status strip at the bottom of a session** (decisions/004): starting, connection away and ended sessions say so
  where the typing happens, with their one next step. Not a bottom toolbar of actions (rule 4).
- **A Scroll to Latest button** over the output while scrolled back (story 003): iOS 18 has no control for it.
- **Two columns on iPad**, not three: Terminal has no places (decisions/006, rule 19).
