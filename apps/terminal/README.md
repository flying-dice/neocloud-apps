# Terminal

Shells on the host, several at once in one window, as Messages lists conversations. App id `terminal`. Rules and
commands are in the [root AGENTS.md](../../AGENTS.md).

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

## Not built yet

- **Titles cut in the middle in the bar** (decisions/008): the list cuts them in the middle; the session's bar shows
  the shell's title through the shell's `nc-screen` title, which cuts its end. The kit's bar has no middle cut.
- **8 sessions on the host** (story 013): the window refuses a ninth of its own; the host doesn't yet count sessions
  across windows or replace the one silent longest (`app/main.luau`).
- **End Session on touch and hold** in the list: the swipe and the session's ⋯ menu end a session; the row has no
  context menu yet.
