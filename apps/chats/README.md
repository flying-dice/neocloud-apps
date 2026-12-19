# Chats

Chat with assistants, one to one or in groups, as Messages does. App id `chats`.

An empty skeleton made from `templates/app`: the page loads and shows its empty state, and the app registers itself on
the desktop. The design is the SwiftUI prototype in `requirements/prototype/`; the web UI is built from it once it has
been reviewed.

- `bun run dev` for the dev server, `bun run build` for the release build.
- `bun run deploy:dev -- chats` (from the root) deploys it to the dev namespace.
