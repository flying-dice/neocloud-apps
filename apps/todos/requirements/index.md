---
type: requirements-index
status: "DRAFT"
---

# Todos product requirements

Todos keeps track of the things a person has to do, gathered by day and flag (Today, Scheduled, All, Flagged,
Completed) and by lists of their own. Agents working for the person can read, add and complete todos too, so the person
and their agents share one list of what's left. It is for anyone using NeoCloud on an iPhone, an iPad or a desktop
browser.

## Objective

Nothing the person means to do is lost or forgotten: a todo is captured in a moment, shows up on the day it matters, and
is ticked off in one step, whoever (person or agent) added it.

## Stories

- [See what needs doing](stories/001-browse-todos.md) (Must)
- [Capture a todo](stories/002-add-a-todo.md) (Must)
- [Tick a todo off, and bring it back](stories/003-complete-and-restore-a-todo.md) (Must)
- [Reword a todo](stories/004-rename-a-todo.md) (Must)
- [Add notes, a day and a flag](stories/005-set-notes-due-and-flag.md) (Must)
- [Delete a todo](stories/006-delete-a-todo.md) (Should)
- [Start a list](stories/007-add-a-list.md) (Must)
- [Delete a list](stories/008-delete-a-list.md) (Must)
- [Know when a change didn't go through](stories/009-recover-from-a-failure.md) (Must)
- [Follow changes an agent makes](stories/010-follow-agent-changes.md) (Should)
- [List todos as an agent](stories/011-list-todos-as-an-agent.md) (Must)
- [Add a todo as an agent](stories/012-add-a-todo-as-an-agent.md) (Must)
- [Complete a todo as an agent](stories/013-complete-a-todo-as-an-agent.md) (Must)
- [Find a todo](stories/014-find-a-todo.md) (Should)
- [Rename a list or change its colour](stories/015-change-a-list.md) (Could)

## Designs

- [Todos](designs/001-todos.md): the app, on iPhone and iPad, light and dark
- [Todos for agents](designs/002-agent-operations.md): the operations agents use

## Decisions

- [Todos is designed after iOS 18 Reminders, in the house style](decisions/001-reminders-is-the-nearest-app.md)
- [Changes to a todo are kept at once](decisions/002-changes-are-kept-at-once.md)
- [Todos opens on Today](decisions/003-opens-on-today.md)
- [A new todo stays where it was added](decisions/004-a-new-todo-lands-where-it-was-added.md)
- [Deleting a todo asks nothing, and can be undone](decisions/005-deleting-a-todo-asks-nothing.md)
- [A failed change is told in an alert](decisions/006-failures-are-told-not-toasted.md)
- [Smart lists are rows, like the person's own lists](decisions/007-smart-lists-are-places.md)
- [A todo's details are a page, and the iPad's third column](decisions/008-details-are-a-page.md)
- [A due day is a day, with no time](decisions/009-a-due-day-has-no-time.md)
- [A refused title or name says why under its field](decisions/010-a-refused-field-says-why-under-it.md)

## Non-functional requirements

- **Responsive.** Ticking a todo off, opening one and moving between lists show their result within about a tenth of a
  second, before the node answers; a change the node then refuses is undone and told (story 009).
- **Sizes.** Works from a 375-point-wide phone in portrait to a 13-inch iPad in landscape and a desktop browser. On a
  window wide enough for two columns, the list and the open todo sit side by side.
- **Light and dark.** Follows the system's appearance, live, with text at 4.5:1 contrast or better and symbols and
  controls at 3:1 in both.
- **Touch and keyboard.** Every target is at least 44 points square; everything can be done with a hardware keyboard
  alone, and Return adds the next todo while adding.
- **Assistive technology.** Every control has a name a screen reader says (a todo's circle says "Complete" with the
  todo's title, or "Restore" in Completed).
- **Offline.** With no connection the person is told the todos didn't load, and can try again; nothing typed is lost.

## Assumptions

- One person's todos per NeoCloud node; agents act for that person.
- Lists are few (tens) and todos are hundreds, so every list and count can be loaded at once.

## Out of scope

- Times, alarms, notifications, repeating todos, locations, priorities, tags, subtasks and attachments.
- Sharing a list with other people.
- Moving a todo to another list, and ordering todos by hand.

## Open questions

- **Undo on a touch screen in the web app.** iOS 18 undoes a deletion by shaking the phone or with ⌘Z. The web app can
  offer ⌘Z, but a web page can't use shake without asking for motion access. Story 006 needs a way for a touch-only
  person to undo, decided by the product owner: none (the deletion stands), or a house pattern for Undo that is not a
  toast.
- **Story 015 needs the backend.** Renaming a list or changing its colour has no route today.
- **The colour-swatch row and the refused field's sentence are proposed patterns.** Story 007's seven colours need a
  swatch row the shell and kit don't have (the docs' colour well offers any colour), and no house rule says where a
  refused value's sentence goes. Both are built app-locally and proposed for the product owner to decide (design,
  Known limits 6 and 7).

## Reference links

- The prototype: [requirements/prototype](prototype/)
- House style: `packages/shell/STYLE-GUIDE.md`; the developer docs' Reminders pattern, `packages/docs/src/patterns/RemindersApp.stories.js`
