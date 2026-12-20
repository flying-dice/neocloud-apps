---
type: requirements-index
status: "DRAFT"
---

# Notes product requirements

Notes keeps a person's plain-text notes in folders on their NeoCloud node, and lets the agents working for them list, read, write and add to those notes. It is for anyone using NeoCloud who wants a quick place to write things down, on an iPhone, an iPad or a desktop browser, and to hand them to their agents.

## Objective

A person can write something down in one step, find it again by a word they remember, and trust that nothing they typed is lost, while their agents can read and add to the same notes.

## Stories

- [Browse notes](stories/001-browse-notes.md)
- [Write a note](stories/002-write-a-note.md)
- [Find a note](stories/003-find-a-note.md)
- [Pin a note](stories/004-pin-a-note.md)
- [Add and delete folders](stories/005-organise-in-folders.md)
- [Move a note to another folder](stories/006-move-a-note.md)
- [Delete and recover a note](stories/007-delete-and-recover.md)
- [Delete a note forever](stories/008-delete-forever.md)
- [Recover from a failure](stories/009-recover-from-a-failure.md)
- [See what agents change](stories/010-follow-agent-changes.md)
- [List notes as an agent](stories/011-list-notes-as-an-agent.md)
- [Read a note as an agent](stories/012-read-a-note-as-an-agent.md)
- [Create a note as an agent](stories/013-create-a-note-as-an-agent.md)
- [Add to a note as an agent](stories/014-add-to-a-note-as-an-agent.md)
- [Focus on one note](stories/015-focus-on-one-note.md)

## Designs

- [Notes](designs/001-notes.md): the prototype's handover
- [Notes API](designs/002-notes-api.md): the operations for agents

## Decisions

- [Notes is iOS 18 Notes in the house look](decisions/001-notes-is-ios-notes-in-the-house-look.md)
- [A note is one plain text](decisions/002-a-note-is-one-plain-text.md)
- [Deleting asks nothing, and nothing pops up after](decisions/003-deleting-asks-nothing.md)
- [A new folder is named in an alert](decisions/004-a-new-folder-is-named-in-an-alert.md)
- [A failed save is told in the note](decisions/005-a-failed-save-is-told-in-the-note.md)
- [Notes keeps the house tint](decisions/006-notes-keeps-the-house-tint.md)
- [No new note among the deleted](decisions/007-no-new-note-among-the-deleted.md)
- [Three columns on iPad, opening with no note](decisions/008-ipad-three-columns.md)
- [No Done in the bar: the keyboard goes away by the system's own means](decisions/009-no-done-in-the-bar.md)

## Non-functional requirements

- **Sizes.** Works from a 320-point-wide window (an iPhone SE, a narrow iPad window) to a full desktop browser; nothing scrolls or scales sideways at any of them.
- **Light and dark** follow the system, live, with every text at 4.5:1 or more against its ground and every symbol and control at 3:1.
- **Responsiveness.** Opening a note, a folder or the search shows its content within about a third of a second on the node's own network; typing never waits on the network.
- **Keyboard.** Every action can be reached with a hardware keyboard; Command-N starts a note, Command-F searches, Command-Z brings back the last deleted note.
- **Assistive technology.** Every control has a name a screen reader reads; a note's summary is read as title, date, preview and folder.
- **No lost text.** Text typed is kept on the page until it is saved, whatever fails (story 009).
- **Bundled.** Everything the app shows ships in its build; nothing loads from another origin.

## Assumptions

- One person's notes per node; no sharing between people.
- Notes are plain text; the agents' text and the person's are the same text.
- The backend's routes (`app/main.luau`) already serve every story; the redesign changes the interface, not the data.

## Out of scope

- Formatting, checklists, tables, attachments, drawings and the first line as a styled title ([A note is one plain text](decisions/002-a-note-is-one-plain-text.md)).
- Renaming folders, nested folders, sorting other than by date edited, sharing and locked notes.
- Selecting several notes to move or delete them at once.

## Open questions

- Should the app reopen the last note it showed, as iPadOS Notes does? (Today it opens on All Notes with none open.)
- Renaming a folder isn't a story; the Framework7 build couldn't either. Is it wanted?
- iOS 18 Notes isn't on the simulator: its bold first line and its dimmed compose in Recently Deleted are unproven, and the design follows the house where it can't check.
- A Done button in the bar while typing, to the left of compose, is proposed to the product owner as a house pattern; the design doesn't use it ([decision 009](decisions/009-no-done-in-the-bar.md)).

## Reference links

- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
- [Style guide](../../../packages/shell/STYLE-GUIDE.md)
