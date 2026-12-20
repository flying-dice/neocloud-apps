# Terminal

Shells on the host, several at once in one window, as Messages lists conversations. App id `terminal`. Rules and
commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault (index, stories, decisions, the design page) and the SwiftUI prototype, the design
  (`requirements/prototype/`, `bun run spec:extract` for its spec).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 build: it moves onto `@neocloud/shell` to match the prototype in the build
  stage.

## Where the design overrides the style guide

- **A status strip at the bottom of a session** (decisions/004): starting, connection away and ended sessions say so
  where the typing happens, with their one next step. Not a bottom toolbar of actions (rule 4).
- **A Scroll to Latest button** over the output while scrolled back (story 003): iOS 18 has no control for it.
- **Two columns on iPad**, not three: Terminal has no places (decisions/006, rule 19).
