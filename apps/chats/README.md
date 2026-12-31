# Chats

Chat with assistants, one to one or in groups, as Messages does. App id `chats`.

The design is the SwiftUI prototype in `requirements/prototype/`, and the web UI is built from it on `@neocloud/shell`,
laid out as `apps/notes-svelte`; `bun run test:spec` checks it against the prototype screen by screen. The stories are in
`requirements/stories/`.

- `bun run dev` for the dev server, `bun run build` for the release build, `bun run check` to type-check.
- `bun run neoc2:deploy -- --target dev chats` (from the root) deploys it to the dev server. Only a person starts it.

## What works on NeoC2's NeoCloud host

The backend (`app/`) uses HTTP, JSON, SQL, KV, URL and Unicode only. It keeps the assistants, which the Assistants app
edits through this API, and the chats with them. The host runs no containers and lets no app connect to anything, so
**no assistant can answer here**: this server is for reading and organising the records.

| Works | |
| --- | --- |
| Chats | Read them with their history. Rename, pin, archive, mute, mark read or unread, move to Recently Deleted, restore, delete for good, set the permission mode and effort, and take an assistant out of a group |
| Assistants | List, register, edit and delete them, with their notes and pictures. Deleting one deletes its chats |
| `POST /api/chats/:id/cancel` | Only ends a turn that the record still shows as going on, such as in data from another server. There is nothing running to stop |
| `GET /api/agents/:id/check` | Always `ok: false`, with the reason. It reads the registration and checks nothing else |

These answer 501 with `{ "error": … }`, before anything is written:

| Not available | Why |
| --- | --- |
| Starting a chat (`POST /api/chats`), sending a message (`/messages`), running a turn (`/run`) | No containers, no outgoing connections and no queue. A message isn't stored either, attached files included |
| Answering a permission request (`/permissions/:item`) | No assistant waits for the answer |
| Adding an assistant to a group (`members` of `PATCH /api/chats/:id`) | None can take part |
| An assistant's logs (`GET /api/agents/:id/logs`) | They are the container's |
| Images, Keychain items and skills to choose from (`GET /api/choices`) | No Docker, and no calls between the backends of apps |
| Attaching a Keychain item that the assistant didn't have before | No Keychain. An edit can keep the references that are stored, which are names and never values |

`providers` in `GET /api/agents` says for each kind that it isn't supported, and why. The page shows that, turns
sending off and doesn't poll. A chat's permission mode and effort can still be changed from the composer's + menu, and
Stop still ends a turn left open. A plain environment variable is stored as it is typed, and is no place for a secret.

The host starts an app with an empty database of its own: the chats and assistants of the legacy host aren't copied. The
tables and the KV keys are the same as there.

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
failed writes and polling without contacting an assistant. The board is one of a server that can run container
assistants, which NeoC2's host can't. Durable storage, the 501 answers and speech recognition still require
integration checks.
