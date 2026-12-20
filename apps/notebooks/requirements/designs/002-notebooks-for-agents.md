---
type: design
---

# Notebooks for agents

The operations an agent uses to work with the person's notes. They are narrow: an agent lists, reads, searches and
writes notes, and never bookmarks, renames or deletes one, or makes or deletes a notebook.

## API proposal

A **notebook** is a name, unique ignoring capitals. A **note** is a title (unique in its notebook ignoring capitals, at
most 120 characters, without `[ ] | # ^`), a Markdown body (at most 200,000 characters) and when it last changed. Its
tags and links are read from its body (stories/004 and 006). `notebook` is optional everywhere, ignores capitals, and
means the first notebook when left out.

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_notes` | `{ "notebook": "Launch Plan", "tag": "#launch" }` | `{ "notebook": "Launch Plan", "notebooks": ["Launch Plan", "Research"], "notes": [{ "title": "Launch plan", "excerpt": "The public beta opens on 12 January.", "tags": ["launch", "planning"] }] }`, newest first; an unknown tag gives `"notes": []` | `There is no notebook called Plans.` |
| `read_note` | `{ "title": "launch PLAN" }` | `{ "title": "Launch plan", "notebook": "Launch Plan", "body": "# Launch plan…", "linkedFrom": ["Navigation map", "Beta feedback"] }` | `There is no notebook called Plans.`, `There is no note called Roadmap in Launch Plan.` |
| `search_notes` | `{ "query": "beta", "notebook": "Launch Plan" }` | `{ "notebook": "Launch Plan", "notes": [{ "title": "Beta feedback", "excerpt": "Twelve testers so far.", "tags": ["research", "launch"] }] }`: titles first, then newest, at most 50; the excerpt is the matching line; a blank query gives `[]` | the query is over 200 characters; an unknown notebook |
| `write_note` | `{ "title": "Beta feedback", "body": "Two more testers.", "append": true }` | `{ "title": "Beta feedback", "notebook": "Launch Plan", "created": false }` | a blank title, a title over 120 characters or with `[ ] \| # ^`, a body over 200,000 characters or an append that would pass it, an unknown notebook: one sentence each, and nothing changes |

`write_note` makes the note when no note has the title, and otherwise replaces its body, or with `append` adds the body
after a blank line (none when the note is empty). A person with the note open sees the change at once, or is asked to
choose when they have unsaved text of their own (stories/016). No operation crosses notebooks or makes a notebook.

## Related

- Story: [List notes as an agent](../stories/017-list-notes-as-an-agent.md)
- Story: [Read a note as an agent](../stories/018-read-a-note-as-an-agent.md)
- Story: [Write a note as an agent](../stories/019-write-a-note-as-an-agent.md)
- Story: [Search notes as an agent](../stories/020-search-notes-as-an-agent.md)
- Story: [Recover from a failure or an outside change](../stories/016-recover-from-a-failure.md)
