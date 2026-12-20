---
type: requirements-index
status: "DRAFT"
---

# Notebooks product requirements

Notebooks keeps Markdown notes on VOS, in separate notebooks. A note links to another by its title (`[[Title]]`), is
gathered with others by `#tags`, and shows which notes link to it. It is for a person who thinks in linked notes (a
plan, its decisions, a daily journal), and for the agents working beside them, which list, read, search and write the
same notes.

## Objective

A person can capture a thought in a note in a moment, find it again by name, text or tag, and walk from it to the notes
around it, trusting that nothing they write is lost, while agents keep the same notes up to date.

## Stories

- [Browse a notebook's notes](stories/001-browse-notes.md)
- [Write a note](stories/002-write-a-note.md)
- [Read a note](stories/003-read-a-note.md)
- [Link notes](stories/004-link-notes.md)
- [See what links here](stories/005-see-what-links-here.md)
- [Tag notes and browse by tag](stories/006-tag-and-browse-by-tag.md)
- [Find a note](stories/007-find-a-note.md)
- [Go to a note by name](stories/008-go-to-a-note.md)
- [Open today's note](stories/009-open-todays-note.md)
- [Rename a note](stories/010-rename-a-note.md)
- [Bookmark a note](stories/011-bookmark-a-note.md)
- [Delete a note](stories/012-delete-a-note.md)
- [Manage notebooks](stories/013-manage-notebooks.md)
- [See the graph of links](stories/014-see-the-graph.md)
- [Tick tasks while reading](stories/015-tick-tasks.md)
- [Recover from a failure or an outside change](stories/016-recover-from-a-failure.md)
- [List notes as an agent](stories/017-list-notes-as-an-agent.md)
- [Read a note as an agent](stories/018-read-a-note-as-an-agent.md)
- [Write a note as an agent](stories/019-write-a-note-as-an-agent.md)
- [Search notes as an agent](stories/020-search-notes-as-an-agent.md)

## Designs

- [Notebooks](designs/001-notebooks.md): the SwiftUI prototype's handover, iPhone and iPad.
- [Notebooks for agents](designs/002-notebooks-for-agents.md): the operations agents use.

## Decisions

- [Notebooks is laid out as iOS 18 Notes](decisions/001-laid-out-as-notes.md)
- [Notebooks are chosen in place](decisions/002-notebooks-chosen-in-place.md)
- [A note rests ready to read](decisions/003-read-then-write.md)
- [The title is written at the top of the note](decisions/004-title-at-the-top.md)
- [The graph is a place](decisions/005-graph-is-a-place.md)
- [Results show where they happen](decisions/006-no-banners.md)

## Non-functional requirements

- **Responsive.** Opening a notebook, a place or a note, and every search keystroke, shows its result within about a
  third of a second for a notebook of 1,000 notes.
- **Kept.** Nothing typed is lost to a failed save, a lost connection or an outside change (stories/016).
- **Sizes.** It works on an iPhone (one column) and an iPad (three columns), in portrait and landscape, and in any window
  down to 320 points wide, with nothing cut off or scrolling sideways except code blocks and tables, which scroll in
  their own box.
- **Light and dark.** Both, following the system as it changes, with the house bar and grounds.
- **Accessible.** Every control has a name assistive technology reads, targets are at least 44 points, text meets 4.5:1
  contrast and graphics 3:1 in both appearances, and everything can be done with a hardware keyboard.
- **Plain text.** A note is its Markdown: what the person writes is what is stored and what an agent reads.
- **Bundled.** Everything the app shows ships with it; nothing loads from another origin.

## Assumptions

- One person uses a NeoCloud node's notes; agents on the same node read and write them through the operations in
  [Notebooks for agents](designs/002-notebooks-for-agents.md).
- Notes are short enough (at most 200,000 characters) to load and save whole.

## Out of scope

- Sharing notebooks between people, and collaborative editing in real time.
- Attachments, images and drawing in notes.
- Folders inside notebooks (tags gather notes instead).
- Version history and undo of a delete.
- Links between notebooks.

## Open questions

- A text editor's toolbar (Markdown shortcuts above the keyboard) against the house's rule 4: not settled by the style
  guide, and iOS 18 Notes isn't on the simulator to show its own. The prototype has none.
- Whether the house's place rows on iPhone carry a chevron (rule 11; iOS 18 Files' Browse does) when Chats' Filters,
  the first app built this way, has none. Notebooks follows rule 11.
- Whether Today should show the date it will open, as a value on its row.

## Reference links

- The prototype: [requirements/prototype/](prototype/project.yml)
- The house style: `packages/shell/STYLE-GUIDE.md`
- The Notes pattern: `packages/docs/src/patterns/NotesApp.stories.js`
