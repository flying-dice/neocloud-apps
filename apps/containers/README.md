# Containers

The containers on this node's Docker (through the native `bollard` module), its Compose stacks, images, volumes and
networks, and the person's own image recipes. Modelled on iOS 18 Files, in the house style.

App id `containers`. Rules and commands are in the [root AGENTS.md](../../AGENTS.md).

- `requirements/`: the vault. [index](requirements/index.md), stories (what a person achieves), decisions, and the
  design pages: [Containers](requirements/designs/001-containers.md) (the screens) and
  [Containers API](requirements/designs/002-containers-api.md) (the agents' operations).
- `requirements/prototype/`: the SwiftUI prototype, the design (`project.yml`, `Sources/`), and `spec/`, the screens the
  web UI is checked against (`bun run spec:extract`). Its baselines are `spec/<device>/<screen>.png` (dark) and
  `screens/` (light).
- `app/`: manifest (`neocloud.json`) and Luau backend (`main.luau`).
- `src/`: the web UI. Still the Framework7 one: the shell build follows the design.

## Where the design departs from the style guide

- The search field sits closer under the bar than the shell puts it, as in Chats and Assistants (the style guide's open
  question).
- Items' cards draw no title in the bar (the header names the item), as Assistants' card, as Contacts.
