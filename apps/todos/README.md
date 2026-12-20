# Todos

Keep track of your todos with smart lists and lists of your own, as Reminders does. App id `todos`. Rules and commands
are in the [root AGENTS.md](../../AGENTS.md).

The design is the SwiftUI prototype in `requirements/prototype/` (iPhone and iPad, light and dark), designed after iOS
18 Reminders in the house style; its handover is [`requirements/designs/001-todos.md`](requirements/designs/001-todos.md).
The stories, decisions and open questions are in [`requirements/index.md`](requirements/index.md).

- `requirements/`: the vault (stories, decisions, designs) and the prototype.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. It is still the Framework7 one; it moves onto `@neocloud/shell` in the build stage.
- `bun run spec:extract` captures the prototype's spec (`requirements/prototype/spec/screens.json`); `bun run dev` serves
  the web UI.

## Where the design overrides the style guide

- **The first group sits 16 pt under the search field** on the overview, as Reminders' does, not 20 pt to a header: the
  first group has no header.
- **The iPad's sidebar button is the list's own**, not the system's, so the todo's bar holds only the expand arrows
  when the list is hidden (rule 19).

## Not built yet

- Every story: the web UI is to be rebuilt from the prototype.
- Story 015 (rename a list or change its colour) needs a backend route.
