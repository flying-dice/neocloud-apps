---
type: decision
decided_on: 2026-12-20
---

# A skill opens on its details and files; a file's text is one step in

Opening a skill shows its description, its details (name, version, tags, any other front-matter field) and its files,
SKILL.md first. Each file, SKILL.md included, is read on a page of its own.

## Rationale

The Framework7-era design put the properties, the file list and SKILL.md's text on one long page, so the files were
either above a long text or buried under it. Weighed in the prototype (built: the details-and-files page; reasoned only:
the text first with the files at its foot, and the text first with the files behind an Info button). The chosen page
answers "what is this skill and what does it hold" at a glance in both widths, keeps a page of text on the white ground
(rule 10) and the skill's places on the grey (rule 10), and matches Files, where a folder's contents and its Info are
what you see before opening a document. The cost is one more step to read SKILL.md; SKILL.md is always the first file,
so the step is always in the same place.

## Related

- Story: [Read a skill and its files](../stories/002-read-a-skill.md)
- Design: [Skills](../designs/001-skills.md)
