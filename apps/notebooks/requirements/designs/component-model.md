# Notebooks component model

The NoteTile atom maps the first tag to a tone and glyph. Dated notes retain the tone and display a calendar. NotebookEntry combines that tile with the title, bookmark, excerpt, timestamp and tags on a selectable link. NoteList supplies the localised time and query-aware excerpt. The workspace still handles delegated navigation.

[Playwright checks](../../tests/ui/notebook-entry.spec.js) use fixed timestamps and local selection to cover [browsing](../stories/001-browse-notes.md) and [bookmark presentation](../stories/011-bookmark-a-note.md). No notebook is loaded or modified.

## Notebook results

NotebookResults combines the displayed rows and the empty, filtered, search and load-failure states. NoteList prepares the current excerpt, tags and time for each note. The workspace retains query filtering and all navigation. The selected row is marked only when the reader shares the screen.

The [results checks](../../tests/ui/results.spec.js) distinguish a new notebook from an empty bookmark filter, a query without matches and a failed load. Only a failed load offers a recovery action.

See the [Phase 2 layout and interaction checks](phase-2.md).
