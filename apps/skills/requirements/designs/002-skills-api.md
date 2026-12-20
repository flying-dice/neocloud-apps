---
type: design
---

# Skills API

The operations agents use to find and read skills. They never change a skill: adding, editing and deleting are the
person's, in the app.

## Domain types

| Type | Fields |
| --- | --- |
| Skill summary | `name` (string, the skill's id), `description` (string, empty when SKILL.md has none) |
| Skill | `name`, `skill` (SKILL.md's whole text, front matter included), `files` (list of `{ path, text }`, every file but SKILL.md, by path) |

## API proposal

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_skills` | none | `[{ "name": "release-check", "description": "Verify the evidence for a release…" }, { "name": "scratch", "description": "" }]`, by name | the node can't read its skills: `{ "error": "The skills couldn’t be read." }` |
| `get_skill` | `{ "name": "release-check" }` | `{ "name": "release-check", "skill": "---\nname: release-check\n…", "files": [{ "path": "checks.md", "text": "# Checks\n…" }] }` | no skill has the name: `{ "error": "There is no skill named “deploy”." }` |

Neither operation changes anything, and neither returns a skill's other details separately: the front matter is in
`skill`, exactly as the person reads it.

## Related

- Story: [List skills as an agent](../stories/009-list-skills-as-an-agent.md)
- Story: [Read a skill as an agent](../stories/010-read-a-skill-as-an-agent.md)
- Design: [Skills](001-skills.md)
