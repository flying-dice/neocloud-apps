# Notes component model

The NoteTime atom places the formatted edit time in the subtitle on a phone or the footnote in a wider pane. The NoteRow molecule owns the accessible link, title, pin, preview and optional folder context. NoteList supplies the ordered groups, localised clock, folder lookup and selection. The NoteGroups organism assembles labelled sections and interprets gestures across their rows.

[Browse notes](../stories/001-browse-notes.md) and [pinning](../stories/004-pin-a-note.md) require one edit time and an audible indication of a pinned row. [Playwright](../../tests/ui/note-row.spec.js) checks the rendered link and its menu target against fixed times and IDs.

## Grouped browsing

Across folders, every result includes its folder. Within one folder the same rows omit that repeated information. A horizontal swipe or a context menu on an active note targets its own identity. Vertical scrolling, cancelled pointers and recently deleted notes must never open a note menu. [Group checks](../../tests/ui/groups.spec.js) exercise both phone and wide presentation using fixed times.

See the [Phase 2 layout and interaction checks](phase-2.md).
