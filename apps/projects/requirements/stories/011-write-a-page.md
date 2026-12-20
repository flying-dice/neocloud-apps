---
type: story
importance: "Must have"
---

# Read and write a page

As a person documenting a project, I want to read a page quietly and edit it with room to write, so that writing and
reading each get what they need.

## Acceptance criteria

- A page opens for reading: its full title, when it was last changed, and its Markdown shown formatted (headings, lists,
  emphasis, code).
- The person can change the page's title and text together, and keep or discard the changes as one.
- A title stops at 120 characters and the text at 20,000. A page can't be kept with a blank title, and the person can
  read why.
- A new page opens ready to write, with its title to fill in first, and isn't made until it is kept.
- A save that fails keeps what the person typed and says why in one sentence.
- Text wraps wherever it must, a long word or address included; a code block keeps its lines and scrolls sideways
  inside its own space. Nothing else scrolls sideways, while reading or writing.

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [A page is kept when the person is done](../decisions/005-when-changes-are-kept.md)
- Story: [Keep or discard unsaved changes](014-keep-or-discard-changes.md)
