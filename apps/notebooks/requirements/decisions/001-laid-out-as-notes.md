---
type: decision
decided_on: 2026-12-20
---

# Notebooks is laid out as iOS 18 Notes

Notebooks follows iOS 18 Notes, the nearest iOS 18 app: a list of places (the notebooks, the open notebook's library,
its tags), a place's notes, and the note. On iPhone they are one stack that opens on the open notebook's notes, as Notes
opens on the last folder. On iPad they are three columns as iPadOS Notes, by the house's rule 19: the places hidden at
rest, the notes beside the note, the note's expand button giving it the whole window, and New Note top right of the
rightmost panel (rule 20).

The library is four places: All Notes, Today (which opens today's note among All Notes), Bookmarked and Graph. Tags are
places too, one row each, as iOS 18 Files lists its tags under Browse.

## Rationale

- Notes is a notebook app: folders of text notes, pinned notes first, notes grouped by date, tags. Notebooks has the
  same parts under other names (notebooks, bookmarks), plus links, which Notes lacks.
- Notes isn't on the iOS 18.6 simulator, so its layout is taken from the house's Notes pattern
  (`packages/docs/src/patterns/NotesApp.stories.js`) and the style guide, which were built against it.
- What the simulator could show was checked there (**Measured**, iOS 18.6, iPhone 16 Pro): Files' Browse lists tags as
  rows in inset groups with a chevron, under its locations; Settings' choice lists (Contacts › Sort Order) mark the
  chosen row with a tinted checkmark and no chevron.
- The old Framework7 design's coloured tile per note (by its first tag) is dropped: rule 11 makes a note's row its
  title over a grey line with its time and the start of its text, as Notes'.

Proposed in the design stage of the move to the shell; awaiting the product owner's approval in NEOC-580.

## Related

- Story: [Browse a notebook's notes](../stories/001-browse-notes.md)
- Story: [Tag notes and browse by tag](../stories/006-tag-and-browse-by-tag.md)
- Story: [Open today's note](../stories/009-open-todays-note.md)
- Design: [Notebooks](../designs/001-notebooks.md)
