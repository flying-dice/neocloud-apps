# Assistants

Add and register assistants, remote or in a container, as Contacts keeps people. App id `assistants`.

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen.

- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.
- `bun run neoc2:deploy -- --target dev chats assistants` (from the root) deploys it to the dev server, with Chats, which
  it needs. Only a person starts it.

## What works on NeoC2's NeoCloud host

The page reads and writes the registry through Chats' API (`/apps/chats/api/`) on the same server, so without Chats the
list says that it couldn't load. This app's own backend stores nothing. It only answers `GET /api/health`, and 501 for
`GET /api/items`, which was always empty.

Listing, editing, deleting and sharing assistants work, and so does registering a remote one. Not available, because
the host has no containers, outgoing connections, Keychain or calls between backends:

- **Chatting.** No kind of assistant can. The card says why, and Message, Start Chat and Logs are off.
- **Choosing an image, a Keychain item or a skill.** The server can't list any, and the editor shows its reason. An
  existing container assistant keeps its image, secrets and skills when it is edited. A new one can't be completed in
  the editor, because it has no image to choose.
- **A real check.** Check always says Not Ready, with the reason. It contacts nothing.

[Chats' README](../chats/README.md#what-works-on-neoc2s-neocloud-host) has the answers of each operation.

## How it's built

Lists › an A–Z list › an assistant's card, in shell stacks; on iPad the list sits beside the card in the kit's
`nc-split-view-controller`. The editor and the logs are `nc-sheet`s and the questions `nc-alert-controller`s, shown
while the state says so. Empty, loading and failed lists are the kit's `nc-content-unavailable-view`.

The shell has no record header or edit form, so two pieces are the app's own, from kit atoms: `ProfileHeader.svelte`
(the picture or monogram, the name and the quick actions, as Contacts) and `Form.svelte` (the editor's rows: text
fields, pop-up choices, and repeating fields with ⊖ and ⊕).

## Where the design overrides the style guide

- **The search field sits close under the bar**, as the prototype and Contacts have it, not where the shell puts it
  (`--nc-search-after: -1px` on the list's screen, against the shell's −10).

## Behaviour checks

There is no Assistants story folder. The groups in `tests/features/` describe behaviour inferred from the existing
SwiftUI design in `requirements/prototype/Sources/`. They are not newly approved product stories.

| Feature | Prototype evidence |
| --- | --- |
| Browse assistants | ListsView and AgentListView scope, search and unavailable states |
| Inspect a registration | AgentCardView details, checks and logs |
| Register an assistant | AgentListView starting kind and AgentFormView draft cancellation |
| Maintain registrations | AgentCardView editor, AgentFormView cancellation and AgentListView confirmed removal |

Run `bun run features:prototype` first, then `bun run test:spec`. The web suite also checks browser interactions and
registry responses in `tests/spec/registry.spec.js`. Each test gets a fresh in-memory copy of the sample registry.
The fixture models successful writes and selected failures from Chats. It never connects to an assistant, starts a
container, reads Keychain values or hands data to a real share target. Persistence, access control, validation limits,
chat cleanup on deletion, live readiness and log delivery require integration coverage with Chats.
