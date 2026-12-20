---
type: design
---

# Projects API

The operations agents use (stories 016 to 020). They are narrow: an agent can read issues and pages, add an issue, move
one, and write a page. An agent never creates, renames or deletes a project, and never deletes an issue or a page. The
rules are the prototype's (`../prototype/Sources/Model.swift`, "Agent operations"), checked by its self-test.

## Domain types

- **Issue**: `key` (WEB-12, never reused), `title` (1 to 200 characters), `description` (at most 5,000), `type` (`task`,
  `bug` or `story`), `priority` (`low`, `medium` or `high`), `status` (`todo`, `doing` or `done`).
- **Page**: `title` (1 to 120 characters), `body` (Markdown, at most 20,000), `parent` (the title of the page it sits
  under, empty for a top page), `updated`.
- **Project**: found by its key or its name, ignoring case and spaces at the ends; an exact key wins over a name.

Every failure is one plain sentence, and a refused operation changes nothing.

## API proposal

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_issues` | `{ "project": "web", "status": "doing" }` (both optional) | `{ "issues": [{ "key": "WEB-4", "title": "Move the blog to the new template", "description": "Keep the old addresses working.", "type": "story", "priority": "high", "status": "doing" }], "projects": [{ "key": "WEB", "name": "Website" }] }` | "There is no project called X.", "More than one project is called X. Use its key.", "A status is todo, doing or done." |
| `add_issue` | `{ "project": "Home Lab", "title": "Label the cables", "type": "task", "priority": "low" }` | `{ "key": "LAB-2", "title": "Label the cables", "status": "todo" }` | "An issue needs a title.", "A type is task, bug or story.", "A priority is low, medium or high.", "A title is at most 200 characters.", the unknown-project sentence |
| `move_issue` | `{ "key": "web-1", "status": "done" }` | the issue, as `list_issues` gives it | "There is no issue called X.", "A status is todo, doing or done." |
| `list_pages` | `{ "project": "WEB" }` | `[{ "title": "Design", "parent": "", "updated": "…" }, { "title": "Colours", "parent": "Design", "updated": "…" }]`, in tree order | the unknown-project sentence |
| `read_page` | `{ "project": "Website", "title": "design" }` | the page | "There is no page called X in Website.", "More than one page is called X in Website." |
| `write_page` | `{ "project": "WEB", "title": "FAQ", "body": "…", "under": "Design" }` (`under` optional) | `{ "project": "Website", "title": "FAQ", "created": true }`; `created` is false when a page with that title was replaced | a blank title, "A title is at most 120 characters.", "A page is at most 20,000 characters.", an unknown or ambiguous `under`, the unknown-project sentence |

An open window shows each change within about a second (story 021); a page the person is editing is left alone and
they are told ([decision 006](../decisions/006-the-person-wins.md)).

## Related

- Story: [List issues as an agent](../stories/016-list-issues-as-an-agent.md)
- Story: [Raise an issue as an agent](../stories/017-raise-an-issue-as-an-agent.md)
- Story: [Move an issue as an agent](../stories/018-move-an-issue-as-an-agent.md)
- Story: [Read pages as an agent](../stories/019-read-pages-as-an-agent.md)
- Story: [Write a page as an agent](../stories/020-write-a-page-as-an-agent.md)
- Design: [Projects](001-projects.md)
