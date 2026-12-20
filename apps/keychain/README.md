# Keychain

Where a NeoCloud node keeps passwords, for the person and for the agents and apps they run. Designed after iOS 18
Passwords ([requirements](requirements/index.md), [design](requirements/designs/001-keychain.md)).

App id `keychain`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/stories/`: what the app must do.
- `requirements/prototype/`: the SwiftUI prototype of the design.
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the Svelte UI. `bun run dev` serves it.

## Design notes

- The prototype (`requirements/prototype/`, XcodeGen, `-selftest` checks the stories' rules) is the design; its spec
  (`requirements/prototype/spec/`) is what the web UI is checked against.
- Where it differs from iOS 18 Passwords, the house style wins (small titles in a solid bar, Add Item top right, places as
  rows). The places rows carry a count and a chevron and the item rows none, on iPhone and iPad, as the style guide
  (rule 11) and Assistants. Where it differs from the style guide: the search field sits closer under the bar than the
  shell puts it, as Chats and Assistants (the guide's open question).
