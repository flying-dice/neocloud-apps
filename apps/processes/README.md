# Processes

The programs running on the machine behind a NeoCloud node, how busy the machine is, and ending a program safely.
App id `processes`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault: [index](requirements/index.md), stories, decisions and the
  [design](requirements/designs/001-processes.md).
- `requirements/prototype/`: the SwiftUI prototype, the design (iPhone and iPad, light and dark). Its nearest iOS 18
  apps are Contacts (the list and a program's page) and Reminders (the ⋯ menu's Sort By submenu), laid out on iPad as
  iPadOS Notes.
  `bun run spec:extract` captures its screens into `requirements/prototype/spec/`.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 build: it is to be rebuilt on `@neocloud/shell` from the prototype.

## Where the design overrides the style guide

- **The search field sits close under the bar**, as Chats' and Assistants' prototypes have it (the style guide's open
  question).
