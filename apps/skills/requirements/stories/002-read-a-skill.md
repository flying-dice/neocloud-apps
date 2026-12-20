---
type: story
importance: "Must have"
---

# Read a skill and its files

As a person using VOS, I want to read a skill the way an agent will receive it, rendered or as its exact text, so that I can check it without risking a change.

## Acceptance criteria

- Opening a skill shows what it is for (its description, in full), its details from SKILL.md's front matter (name, version, tags and any other field), and every file it holds, SKILL.md first and the rest by path.
- For each file the person can tell what kind it is and how long it is before opening it.
- Any file can be read. A Markdown file can be read rendered or as its exact text; any other file is read as its exact text.
- Read as exact text, every line carries its number, and a line too long for the width wraps and keeps its number beside its first part.
- Rendered, SKILL.md shows the instructions without the front matter, since its fields are already shown with the skill.
- A SKILL.md with no front matter is called out, with a sentence on what to add so agents know when to use the skill.
- Nothing read can be changed by accident: changing a file is a separate, deliberate step.
- Long unbroken text (a word, a path, a URL) wraps within the width; a code block or table wider than the width scrolls on its own, not the page. A long file name is shortened in the middle so its start and extension both show.
- A file keeps the way it was last read (rendered or exact) while the app is open, through refreshes; a file not read before opens rendered.
- Going back from a file returns to the skill, and from the skill to the list, at the place the person left.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [A skill opens on its details and files](../decisions/002-a-skill-opens-on-its-details-and-files.md)
- Decision: [Rendered or exact text is a way of viewing](../decisions/003-rendered-or-exact-is-a-way-of-viewing.md)
