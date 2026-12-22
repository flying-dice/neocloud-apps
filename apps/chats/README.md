# Chats

Chat with assistants, one to one or in groups, as Messages does. App id `chats`.

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen. The stories are in
`requirements/stories/`.

- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.
- `bun run deploy:dev -- chats` (from the root) deploys it to the dev namespace.

## How it's built

Filters › the Chats list › a conversation, in shell stacks, on iPad in the kit's split view (below). Sheets are the kit's
`nc-sheet`, the questions its `nc-alert-controller`s (action sheets, as the prototype asks), both shown while the state
says so. Empty, loading and failed lists are the kit's `nc-content-unavailable-view`.

The shell has no Messages pieces, so these are Chats' own, from kit atoms: `Composer`, `MessageBubble` and `Markdown`
(the transcript), `ConversationHeader` (the picture over the name in the bar), `RecipientField` (New Chat's To: and Add:),
`PinnedGrid`, `ProfileHeader`, `ChatRow` (a chat as Messages lists it, 90 pt: the shell's `nc-message-row` is Mail's) and
`TileRow` (a row's content beside a tile or picture).

## Where the design overrides the style guide

- **The search field sits close under the bar**, as the prototype has it, not where the shell puts it
  (`--nc-search-after: -1px` on the Chats list's screen, against the shell's −10).

## On iPad

Chats lays out as iPadOS Notes: Filters, the Chats list and the conversation. Filters is hidden at rest (the list's
sidebar button shows it), and the conversation's expand button hides the list so the conversation fills the window.
New Chat sits top right of the rightmost panel, the conversation or "No Chat
Open" (`requirements/stories/001-hide-the-chat-list.md`; style guide rules 19 and 20).

## Behaviour checks

Run `bun run features:prototype` in this app before `bun run test:spec`.
Features 001 and 002 follow the two stories in `requirements/stories`.
The shared simulator uses the phone layout. Playwright also exercises the wide layout in light and dark.
The other groups describe behaviour inferred from the SwiftUI prototype in `requirements/prototype/Sources`.

- 003 covers browsing and selection in SidebarView and FiltersView.
- 004 covers the composer and commands in DetailView and new chats in SheetViews.
- 005 covers ChatDetailsView and the assistant card.

The browser checks use a fresh in-memory board for each test. They cover browser file selection,
failed writes and polling without contacting an assistant. Real agent execution, provider permissions,
durable storage, speech recognition and remote delivery still require integration checks.
