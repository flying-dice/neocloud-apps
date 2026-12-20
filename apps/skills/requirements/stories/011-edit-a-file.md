---
type: story
importance: "Must have"
---

# Edit a file

As a person writing a skill, I want room to write each file, and to see how Markdown will read, so that I can write comfortably and check the result before saving.

## Acceptance criteria

- Editing a file gives the whole window to its text, in a fixed-width face, and names the file being edited.
- The person can see how many lines and characters the file has as they type.
- For a Markdown file the person can switch between writing and seeing it rendered as it will read (without SKILL.md's front matter), and back, without losing anything.
- Saving is possible only once the text differs from what was saved and, for SKILL.md, isn't blank.
- Saving writes that file alone, at once, and returns to reading it with the new text.
- A line longer than the width wraps, writing and rendered; nothing scrolls sideways except a wide code block or table in the rendering, inside its own box.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [The editor takes the whole window](../decisions/006-the-editor-takes-the-whole-window.md)
