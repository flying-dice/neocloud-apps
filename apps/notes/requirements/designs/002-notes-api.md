---
type: design
---

# Notes API

The operations agents use (stories 011 to 014). They are narrow: they never delete, pin or move a note, never touch a deleted note's text, and never create or delete a folder.

## API proposal

A **note** as agents see it: `id` (number), `title` (its first non-blank line, at most 120 characters, or "New Note"), `preview` (the next non-blank line), `folder` (the folder's name), `pinned`, `edited` (ISO 8601), and, when read whole, `text`.

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_notes` | `{ "folder": "work", "query": "deploy" }`, both optional | `{ "notes": [{ "id": 6, "title": "Deploy checklist", "preview": "Build, seal, upload…", "folder": "Work", "pinned": false, "edited": "2026-12-11T10:05:00Z" }] }`, newest edit first, deleted notes left out | an unknown folder: "There is no folder called “Travel”."; a query over 100 characters |
| `read_note` | `{ "id": 6 }` | the note with its whole `text` | missing or deleted: "There is no such note." |
| `create_note` | `{ "text": "Call the plumber", "folder": "Notes" }`, folder optional (the first folder) | `{ "id": 31, "folder": "Notes" }` | blank: "A note needs some text."; over 20,000 characters; an unknown folder |
| `append_to_note` | `{ "id": 6, "text": "Check the listener." }` | `{ "id": 6, "title": "Deploy checklist" }`; the text goes on a new line and the edited time moves | missing: "There is no such note."; deleted: "A deleted note cannot be changed: recover it first."; blank: "There is nothing to add."; the result over 20,000 characters |

`list_notes` and `read_note` change nothing. After `create_note` and `append_to_note`, an open window shows the change within about 2 seconds ([See what agents change](../stories/010-follow-agent-changes.md)).

## Related

- Story: [List notes as an agent](../stories/011-list-notes-as-an-agent.md)
- Story: [Read a note as an agent](../stories/012-read-a-note-as-an-agent.md)
- Story: [Create a note as an agent](../stories/013-create-a-note-as-an-agent.md)
- Story: [Add to a note as an agent](../stories/014-add-to-a-note-as-an-agent.md)
- Story: [See what agents change](../stories/010-follow-agent-changes.md)
