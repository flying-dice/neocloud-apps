# Chats

Chat with assistants, one to one or in groups, as Messages does. App id `chats`.

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it; `bun run test:spec`
checks the web UI against it screen by screen. The stories are in `requirements/stories/`.

- `bun run dev` for the dev server, `bun run build` for the release build.
- `bun run deploy:dev -- chats` (from the root) deploys it to the dev namespace.

## On iPad

Chats lays out as iPadOS Notes: Filters, the Chats list and the conversation. Filters is hidden at rest (the list's
sidebar button shows it), and the conversation's expand button hides the list so the conversation fills the window.
New Chat sits top right of the rightmost panel, the conversation or "No Chat
Open" (`requirements/stories/001-hide-the-chat-list.md`; style guide rules 19 and 20).
