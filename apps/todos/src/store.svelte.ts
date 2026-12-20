// The window's state and what changes it: the board the node holds, the open place and todo, adding in place, the
// sheets and the alerts. Screens read `app` and call these functions; nothing else changes it. As the prototype's Store
// (requirements/prototype/Sources/Model.swift), over the node's routes (app/main.luau).
import * as api from './api.ts';
import type { ApiError, TodoFields } from './api.ts';
import {
  isSmart, listById, nameProblem, newTodoFields, nextColour, targetList, titleProblem, titleTooLong, todoById, todosIn, today,
  type Board, type Colour, type Place, type Todo,
} from './todos.ts';

export type Sheet =
  | { kind: 'new-todo'; title: string; notes: string; list: number; closing: boolean }
  | { kind: 'list'; id: number | null; name: string; colour: Colour; closing: boolean };
export type Alert =
  | { kind: 'delete-list'; id: number }
  | { kind: 'refused'; message: string; retry: () => void };

export const app = $state({
  phase: 'loading' as 'loading' | 'ready' | 'failed',
  board: { lists: [], todos: [], listsCreated: 0 } as Board,
  /** The open place; null while the overview shows on a phone (back from the list). Opens on Today (decision 003). */
  place: 'today' as Place | null,
  /** The open todo. */
  todo: null as number | null,
  /** The overview's search (story 014). */
  query: '',
  /** Adding in place (story 002): a new row at the foot of the open list, its field focused. */
  adding: false,
  draft: '',
  /** The open todo's days of the month. */
  calendar: false,
  sheet: null as Sheet | null,
  alert: null as Alert | null,
  /** The last deletion, which ⌘Z brings back (story 006). */
  undo: null as { token: string; list: number } | null,
  /** One column (a phone, a narrow window) rather than the split view's columns. */
  compact: true,
  /** iPad: the todo has the window (the expand button). */
  expanded: false,
  /** Today's day, kept current past midnight. */
  now: today(),
});

/** The place the list column shows: on iPad there is always one. */
export const shownPlace = (): Place => app.place ?? 'today';
export const openTodo = (): Todo | undefined => todoById(app.board, app.todo);
export const shownTodos = () => todosIn(app.board, shownPlace(), app.now);
export const canAdd = () => app.phase === 'ready' && !!targetList(app.board, shownPlace());
export const draftRefused = () => titleTooLong(app.draft);

// ---- Loading (stories 001, 009, 010) ----

/** Writes on their way to the node: a refresh waits for them, so it never shows a change undone. */
let writing = 0;
let queue: Promise<unknown> = Promise.resolve();

function take(board: Board) {
  app.board = board;
  app.phase = 'ready';
  settle();
}

/** What the board now holds decides what stays open: a deleted list gives All; a todo gone from the place closes. */
function settle() {
  if (app.place !== null && !isSmart(app.place) && !listById(app.board, app.place)) { app.place = 'all'; app.adding = false; }
  if (app.todo !== null && !todosIn(app.board, shownPlace(), app.now).some(todo => todo.id === app.todo)) closeTodo();
  if (app.undo && !listById(app.board, app.undo.list)) app.undo = null;
  if (app.adding && !canAdd()) endAdding();
}

export async function load(quiet = false) {
  if (!quiet) app.phase = app.phase === 'ready' ? 'ready' : 'loading';
  try {
    const board = await api.board();
    if (!writing) take(board);
  } catch {
    if (!quiet || app.phase !== 'ready') app.phase = 'failed';
  }
}

export async function retryLoad() {
  app.phase = 'loading';
  await load();
}

/** Story 010: the board follows what agents change, every two seconds while the window is seen. */
export function follow() {
  const poll = setInterval(() => { if (!document.hidden && app.phase === 'ready') void load(true); }, 2000);
  const again = () => { if (!document.hidden) void load(true); };
  const midnight = setInterval(() => { if (app.now !== today()) { app.now = today(); settle(); } }, 30000);
  document.addEventListener('visibilitychange', again);
  window.addEventListener('online', again);
  return () => {
    clearInterval(poll);
    clearInterval(midnight);
    document.removeEventListener('visibilitychange', again);
    window.removeEventListener('online', again);
  };
}

// ---- Changing (decision 002: kept at once; story 009: a refusal is told, and can be tried again) ----

/**
 * A change: shown at once, then sent, one after another. If the node refuses it, the board is put back as it was, and
 * an alert says why, with Try Again (the same change) and OK (the todos as the node has them).
 */
function change(apply: (board: Board) => void, send: () => Promise<unknown>, failed: string) {
  const before = $state.snapshot(app.board) as Board;
  apply(app.board);
  settle();
  writing++;
  const sent = queue.then(async () => {
    try {
      const answer = await send();
      if (answer && typeof answer === 'object' && 'todos' in answer) take(answer as Board);
      return answer;
    } catch (error) {
      app.board = before;
      settle();
      const status = (error as ApiError).status ?? 0;
      app.alert = { kind: 'refused', message: status >= 400 && status < 500 ? (error as Error).message
        : `The node didn’t answer, so ${failed} Check your connection, then try again.`,
      retry: () => change(apply, send, failed) };
      return undefined;
    } finally {
      writing--;
    }
  });
  queue = sent;
  return sent;
}

const quoted = (title: string) => `“${title.length > 60 ? title.slice(0, 59) + '…' : title}”`;
const fieldsOf = (todo: Todo): TodoFields => ({ title: todo.title, notes: todo.notes, due: todo.due, flagged: todo.flagged });
const edit = (id: number, update: (todo: Todo) => void) => (board: Board) => { const todo = todoById(board, id); if (todo) update(todo); };

/** Story 003: done leaves the open lists and is first in Completed; restored, it is back in its place. */
export function toggleDone(id: number) {
  const todo = todoById(app.board, id);
  if (!todo) return;
  const done = todo.completed === null;
  const order = Math.max(0, ...app.board.todos.map(t => t.completed ?? 0)) + 1;
  void change(edit(id, t => { t.completed = done ? order : null; }), () => api.complete(id, done),
    `${quoted(todo.title)} wasn’t ${done ? 'completed' : 'restored'}.`);
}

/** Stories 004 and 005: the open todo's title, notes, day and flag, each kept at once. */
export function updateTodo(id: number, fields: Partial<TodoFields>) {
  const todo = todoById(app.board, id);
  if (!todo) return;
  const next = { ...fieldsOf(todo), ...fields };
  void change(edit(id, t => Object.assign(t, fields)), () => api.updateTodo(id, next), `the change to ${quoted(next.title)} wasn’t saved.`);
}

export const setFlag = (id: number, flagged: boolean) => updateTodo(id, { flagged });
export function setDue(id: number, due: string) {
  updateTodo(id, { due });
  app.calendar = !!due;
}

/** Story 006 (decision 005): gone at once, asking nothing; ⌘Z brings it back. */
export async function deleteTodo(id: number) {
  const todo = todoById(app.board, id);
  if (!todo) return;
  if (app.todo === id) closeTodo();
  const answer = await change(board => { board.todos = board.todos.filter(t => t.id !== id); }, () => api.deleteTodo(id),
    `${quoted(todo.title)} wasn’t deleted.`) as { undo?: string } | undefined;
  if (answer?.undo) app.undo = { token: answer.undo, list: todo.list };
}

export function undoDelete() {
  const undo = app.undo;
  if (!undo) return;
  app.undo = null;
  void change(() => {}, () => api.undoDelete(undo.token), 'the todo wasn’t brought back.');
}

// ---- Adding (story 002, decision 004) ----

let temporary = -1;

/** Adds a todo to a list: shown at once with a stand-in id, then the board as the node has it. */
function add(list: number, fields: TodoFields) {
  const id = temporary--;
  void change(board => { board.todos.push({ id, list, ...fields, completed: null }); },
    async () => { await api.addTodo(list, fields); return api.board(); },
    `${quoted(fields.title)} wasn’t added.`);
}

export function startAdding() {
  if (!canAdd()) return;
  app.expanded = false;
  app.adding = true;
}

/** Return in the new row: adds what's typed and keeps going, or, on an empty row, ends adding (Reminders). */
export function submitDraft() {
  if (!app.draft.trim()) { endAdding(); return; }
  if (titleProblem(app.draft)) return;
  const list = targetList(app.board, shownPlace());
  if (list) add(list.id, { title: app.draft.trim(), notes: '', ...newTodoFields(shownPlace(), app.now) });
  app.draft = '';
}

/** Done: what's typed is added, then adding ends. */
export function finishAdding() {
  if (draftRefused()) return;
  if (app.draft.trim()) submitDraft();
  endAdding();
}

export function endAdding() {
  app.adding = false;
  app.draft = '';
}

// ---- Places and todos ----

export function openPlace(place: Place) {
  if (app.place !== place) { closeTodo(); endAdding(); }
  app.place = place;
}

/** A phone's back button to the overview. */
export function showOverview() {
  closeTodo();
  endAdding();
  app.place = null;
}

export function openTodoById(id: number) {
  if (app.todo !== id) app.calendar = false;
  app.todo = id;
}

export function closeTodo() {
  app.todo = null;
  app.calendar = false;
  app.expanded = false;
}

// ---- Sheets (stories 002, 007, 015) ----

export function newTodo() {
  const first = app.board.lists[0];
  if (!first) return;
  app.sheet = { kind: 'new-todo', title: '', notes: '', list: first.id, closing: false };
}

export function addFromSheet() {
  const sheet = app.sheet;
  if (sheet?.kind !== 'new-todo' || titleProblem(sheet.title)) return;
  add(sheet.list, { title: sheet.title.trim(), notes: sheet.notes, due: '', flagged: false });
  closeSheet();
}

export function newList() {
  app.sheet = { kind: 'list', id: null, name: '', colour: nextColour(app.board), closing: false };
}

export function listInfo(id: number) {
  const list = listById(app.board, id);
  if (list) app.sheet = { kind: 'list', id, name: list.name, colour: list.colour, closing: false };
}

export const listSheetProblem = () => app.sheet?.kind === 'list' ? nameProblem(app.board, app.sheet.name, app.sheet.id ?? undefined) : undefined;
export const canSaveList = () => app.sheet?.kind === 'list' && !!app.sheet.name.trim() && !listSheetProblem();

/** Done in New List (the new list opens, ready for its first todo) or List Info. */
export async function saveList() {
  const sheet = app.sheet;
  if (sheet?.kind !== 'list' || !canSaveList()) return;
  const name = sheet.name.trim();
  closeSheet();
  if (sheet.id !== null) {
    const id = sheet.id;
    void change(changeListIn(id, name, sheet.colour), () => api.changeList(id, name, sheet.colour), `the list ${quoted(name)} wasn’t changed.`);
    return;
  }
  const answer = await change(() => {}, async () => { const made = await api.addList(name, sheet.colour); const board = await api.board();
    return { ...board, made: made.id }; }, `the list ${quoted(name)} wasn’t added.`) as (Board & { made?: number }) | undefined;
  if (answer?.made) openPlace(answer.made);
}

const changeListIn = (id: number, name: string, colour: Colour) => (board: Board) => {
  const list = listById(board, id);
  if (list) { list.name = name; list.colour = colour; }
};

export function closeSheet() {
  if (app.sheet) app.sheet.closing = true;
}
export function sheetGone() {
  app.sheet = null;
}

// ---- Deleting a list (story 008) ----

export const canDeleteLists = () => app.board.lists.length > 1;

export function askDeleteList(id: number) {
  if (canDeleteLists()) app.alert = { kind: 'delete-list', id };
}

/** Its todos go with it, then All shows. */
export function deleteList(id: number) {
  const list = listById(app.board, id);
  app.alert = null;
  if (!list || !canDeleteLists()) return;
  app.place = 'all';
  void change(board => { board.lists = board.lists.filter(l => l.id !== id); board.todos = board.todos.filter(t => t.list !== id); },
    () => api.deleteList(id), `the list ${quoted(list.name)} wasn’t deleted.`);
}

// ---- Refusals (story 009) ----

export function dismissRefusal(refusal: Alert, tryAgain: boolean) {
  if (app.alert === refusal) app.alert = null;
  if (refusal.kind !== 'refused') return;
  if (tryAgain) refusal.retry();
  else void load(true);
}
