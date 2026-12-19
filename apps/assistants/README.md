# Assistants

Add and register assistants, remote or in a container, as Contacts keeps people. App id `assistants`.

An empty skeleton made from `templates/app`: the page loads and shows its empty state, and the app registers itself on
the desktop. The design is the SwiftUI prototype in `requirements/prototype/`; the web UI is built from it once it has
been reviewed.

- `bun run dev` for the dev server, `bun run build` for the release build.
- `bun run deploy:dev -- assistants` (from the root) deploys it to the dev namespace.
