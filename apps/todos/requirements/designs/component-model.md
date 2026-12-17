# Todos component model

CompletionCheck owns the checkbox state, accessible action name and pending lock. TodoRow combines that control with an independent detail link and the relevant list, date and flag. The board decides which tasks belong in the current scope, formats due dates and writes changes.

[Completion and restoration](../stories/003-complete-and-restore-a-todo.md) require a separate 44-point target. [Playwright](../../tests/ui/todo-row.spec.js) exercises completion, restoration, opening and a pending write using one fixed task. The preview keeps that task visible to demonstrate both actions.

## List presentation

TodoList composes rows and loading placeholders. The board supplies ordered tasks, the current day, list lookup, selection and pending IDs. A smart list includes each source list. A personal list omits that repeated label. A completed row is never marked overdue and a pending write locks only its own checkbox.

[Collection checks](../../tests/ui/list.spec.js) compare smart and personal lists and ensure loading placeholders expose no task actions.

While a sheet or Delete List confirmation is active, the workspace is inert. Tab and Shift+Tab loop through the modal. Closing restores the opener after the workspace can receive focus again. The browser suite covers both directions and rapid replacement of dialogs.

See the [Phase 2 layout and interaction checks](phase-2.md).
