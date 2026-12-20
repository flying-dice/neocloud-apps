# Assistants

Add and register assistants, remote or in a container, as Contacts keeps people. App id `assistants`.

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen.

- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.
- `bun run deploy:dev -- assistants` (from the root) deploys it to the dev namespace.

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
