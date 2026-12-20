---
type: requirements-index
status: "DRAFT"
---

# Projects product requirements

Projects keeps a person's pieces of work in one place: for each project, its issues (what needs doing, and where each
one stands) and its pages (what was written about it). It is for a person running their own work on NeoCloud from a
phone or a tablet, and for the agents working beside them, which read and change the same issues and pages.

## Objective

A person can tell at a glance what is next and what is moving in each project, capture a task the moment they think of
it, keep the writing about a project beside its work, and trust that what agents change shows up without reloading and
never overwrites what they are typing.

## Stories

- [Browse projects](stories/001-browse-projects.md)
- [Create a project](stories/002-create-a-project.md)
- [Delete a project](stories/003-delete-a-project.md)
- [See where a project's work stands](stories/004-see-the-board.md)
- [Add an issue](stories/005-add-an-issue.md)
- [Move an issue](stories/006-move-an-issue.md)
- [Find an issue](stories/007-list-all-issues.md)
- [Edit an issue](stories/008-edit-an-issue.md)
- [Delete an issue](stories/009-delete-an-issue.md)
- [Browse a project's pages](stories/010-browse-pages.md)
- [Read and write a page](stories/011-write-a-page.md)
- [Add a page under a page](stories/012-add-a-page-under-a-page.md)
- [Delete a page](stories/013-delete-a-page.md)
- [Keep or discard unsaved changes](stories/014-keep-or-discard-changes.md)
- [Recover from a failure](stories/015-recover-from-a-failure.md)
- [List issues as an agent](stories/016-list-issues-as-an-agent.md)
- [Raise an issue as an agent](stories/017-raise-an-issue-as-an-agent.md)
- [Move an issue as an agent](stories/018-move-an-issue-as-an-agent.md)
- [Read pages as an agent](stories/019-read-pages-as-an-agent.md)
- [Write a page as an agent](stories/020-write-a-page-as-an-agent.md)
- [See agents' changes arrive](stories/021-keep-in-step-with-agents.md)
- [Work on a phone or a tablet](stories/022-use-the-fleet-workspace.md)

## Designs

- [Projects](designs/001-projects.md)
- [Projects API](designs/002-projects-api.md)

## Decisions

- [Projects follows iOS 18 Reminders, and its pages follow Notes](decisions/001-nearest-app-is-reminders.md)
- [A move shows where it happens, with no undo banner](decisions/002-no-undo-banner.md)
- [Typing stops at a limit instead of being refused](decisions/003-typing-stops-at-the-limit.md)
- [One issue is found by searching, not by a list of every issue](decisions/004-find-by-search.md)
- [An issue is kept as it is changed; a page is kept when the person is done](decisions/005-when-changes-are-kept.md)
- [The person's version of a page wins over an agent's, once they are told](decisions/006-the-person-wins.md)
- [On iPad with no project to show, the item panel is blank and offers New Project](decisions/007-ipad-with-no-project.md)
- [On iPad the board takes the window, and an issue opens over it](decisions/008-the-board-takes-the-window-on-ipad.md)

## Non-functional requirements

- **Sizes.** Every story can be done on an iPhone (320 to 440 points wide) and an iPad (from a third of the screen to
  the full 13-inch screen), portrait and landscape. Nothing on any screen scrolls or scales sideways except a board's
  statuses and a code block, each inside its own box.
- **Touch and keyboard.** Every action is reachable by touch and by a hardware keyboard (Tab, arrows, Return, Escape),
  and every control has a target of at least 44 by 44 points.
- **Assistive technology.** Every control and row has a name VoiceOver reads; a status, a priority and a type are never
  told by colour alone.
- **Light and dark.** Every screen works in both, following the system live. Text meets 4.5:1 contrast against its
  ground, and large text and symbols 3:1.
- **Responsiveness.** A change the person makes shows within about a third of a second; a change an agent makes shows in
  an open window within about a second, with no reload.
- **Offline.** When the node can't be reached, the person is told in one sentence and can try again; nothing they typed
  is lost.
- **Self-contained.** Everything the app shows is served from the app's own origin, at both `/apps/projects/` and
  `/apps/projects`; nothing loads from another site, and the app lists every bundled package with its licence.

## Assumptions

- One person uses a node's projects; there is no sharing, assignment or permission between people.
- Agents reach projects only through the operations in stories 016 to 020; they never create or delete projects.
- A page is Markdown, and its title is unique enough within a project for an agent to name it.

## Out of scope

- Due dates, assignees, labels, sprints, estimates and comments on issues.
- Moving an issue or a page between projects; renaming a project or changing its key or colour.
- Searching the text of pages beyond their titles and first lines.
- Attachments and images in pages.

## Open questions

- A project's colour tints its name and its add button, as iOS 18 Reminders does. Measured against the bar, in light
  seven of the eight colours fall short of 4.5:1 for a 17-point title (orange 2.1, green 2.1, teal 2.4, red 3.4, pink
  3.5, blue 3.8, purple 3.9; indigo 5.4), as the system blue every bar button uses does (3.8); in dark only indigo does
  (3.4). Follow iOS (as now), or use darker colours for text in light and keep these for tiles?
- Should an agent be able to delete an issue or a page? Today it can't (stories 016 to 020).

## Reference links

- [NeoCloud app migration (NEOC-580)](https://flying-dice.atlassian.net/browse/NEOC-580)
- [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049)
