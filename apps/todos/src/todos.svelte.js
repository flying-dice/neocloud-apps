import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';
import { colourNames, colourTitle, dayOffset, invalid, isSmart, length, listTint, localDay, scopeName, todosIn } from './board.js';

const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
// Framework7 animates its sheets and alert unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * The window's state. `pane` is the visible pane below the wide layout: lists, board or detail (decision 007).
 * `drafts` holds edits the service has not acknowledged yet; a failed save keeps them (story 009).
 * The transient controls: `sheet` is the form shown in the sheet (Due Day or New List), `popup` the mounted Framework7
 * Popup that shows it ({ key, open }; Sheet.svelte), which closes once `sheet` is cleared. `menu` is the open Popover
 * menu ({ key, title, entries, target, closing, next }; Menu.svelte).
 */
export const app = $state({
  board: { lists: [], todos: [], listsCreated: 0 },
  scope: 'today', selected: null, received: false, failure: '', day: localDay(),
  pane: 'board', compact: compact.matches, wide: wide.matches,
  drafts: {}, titleBlank: false, toggling: {},
  composer: '', composerError: '', capturing: false,
  undo: null, announcement: '', deleting: false,
  sheet: null, popup: null, menu: null,
});

// Bookkeeping for saves in flight; none of it is drawn.
const pending = new Map();
const saveTimers = new Map();
let version = 0, loadVersion = 0, saveQueue = Promise.resolve(), retryEdit = null, undoTimer;
let transientKey = 0, sheetTrigger = null;
let alert = $state.raw(null);
export const modalOpen = () => Boolean(app.sheet || alert);

const element = id => document.getElementById(id);
const visible = control => control?.isConnected && !control.closest('[inert]')
  && (control.checkVisibility ? control.checkVisibility({ visibilityProperty: true }) : control.getClientRects().length > 0);
async function focus(id) {
  await tick();
  element(id)?.focus({ preventScroll: true });
}
const escapeHtml = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

export const rows = (scope = app.scope) => todosIn(app.board, scope, app.day);
export const title = () => scopeName(app.board, app.scope);
export const currentTodo = () => app.board.todos.find(t => t.id === app.selected);
export const listFor = id => app.board.lists.find(list => list.id === id);
export const scopeList = () => app.board.lists.find(list => String(list.id) === app.scope);
export const draftOf = todo => app.drafts[todo.id] || todo;
export const canCompose = () => app.received && app.board.lists.length > 0 && app.scope !== 'completed';
export const canDeleteList = () => app.board.lists.length > 1 && !!scopeList();

/** Writes a result into the window's one live region (App.svelte). It empties first, so a repeated result is heard. */
export async function announce(message) {
  app.announcement = '';
  await tick();
  app.announcement = message;
}

async function api(path, method = 'GET', data) {
  const response = await fetch(new URL(`api/${path}`, document.baseURI), {
    method,
    ...(data === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }),
    cache: 'no-store',
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'The board couldn’t be reached.');
  return payload;
}

export async function load(showError = true) {
  const requestVersion = ++loadVersion;
  try {
    const fresh = await api('board');
    if (requestVersion !== loadVersion) return;
    app.board = fresh;
    if (!app.received) app.failure = '';
    app.received = true;
    if (!isSmart(app.scope) && !app.board.lists.some(list => String(list.id) === app.scope)) app.scope = 'all';
    reconcileSelection();
    if (app.undo && !app.board.lists.some(list => list.id === app.undo.list)) clearUndo();
  } catch (error) {
    if (requestVersion !== loadVersion) return;
    if (showError || !app.received) app.failure = error.message;
  }
}

// ---- Panes and focus (decision 007) ----

export function showPane(next) { app.pane = next; }

function reconcileSelection() {
  if (app.selected !== null && !rows().some(todo => todo.id === app.selected)) closeDetail();
}
function closeDetail() {
  const returnToBoard = element('todos-detail')?.contains(document.activeElement)
    || app.sheet?.kind === 'due' || (compact.matches && app.pane === 'detail');
  app.selected = null;
  app.titleBlank = false;
  if (app.sheet?.kind === 'due') closeSheet();
  if (app.pane === 'detail') showPane('board');
  if (returnToBoard) void focus('board-title');
}

export function selectScope(key) {
  app.scope = key;
  closeDetail();
  app.failure = '';
  retryEdit = null;
  showPane('board');
  void focus('board-title');
}
export function openTodo(id) {
  app.selected = id;
  app.titleBlank = false;
  showPane('detail');
  void focus('detail-title');
}
export function showLists() {
  showPane('lists');
  void focus('lists-title');
}
export function goBack() {
  const previous = app.pane;
  showPane('board');
  void focus(previous === 'detail' ? `todos-open-${app.selected}` : 'lists-control');
}

// ---- Changes ----

async function change(path, method, data, onSuccess = () => {}) {
  try {
    const answer = await api(path, method, data);
    app.failure = '';
    onSuccess(answer);
    await load();
    return true;
  } catch (error) {
    app.failure = error.message;
    retryEdit = null;
    return false;
  }
}

export function stage(key, value) {
  const todo = currentTodo();
  if (!todo) return;
  const updated = { ...draftOf(todo), [key]: value };
  app.drafts[todo.id] = updated;
  clearTimeout(saveTimers.get(todo.id));
  const stamp = ++version;
  pending.set(todo.id, stamp);
  if (invalid(updated)) return;
  saveTimers.set(todo.id, setTimeout(() => save(todo.id, updated, stamp), key === 'title' || key === 'notes' ? 260 : 0));
}
function save(id, data, stamp) {
  saveQueue = saveQueue.then(async () => {
    if (pending.get(id) !== stamp) return;
    try {
      const result = await api(`todos/${id}`, 'PUT', { title: data.title, notes: data.notes, due: data.due, flagged: data.flagged });
      // A second field can change while the follow-up GET is in flight.
      // Base that edit on the acknowledged row so it retains the first change.
      const index = app.board.todos.findIndex(todo => todo.id === id);
      const confirmed = result.todos.find(todo => todo.id === id);
      if (index !== -1 && confirmed) app.board.todos[index] = confirmed;
      app.failure = '';
      if (pending.get(id) === stamp) {
        pending.delete(id);
        delete app.drafts[id];
        if (retryEdit === id) retryEdit = null;
      }
      await load();
    } catch (error) {
      app.failure = error.message;
      retryEdit = id;
    }
  });
  return saveQueue;
}
async function finishEditsBeforeDelete(id) {
  const editAtClick = pending.get(id);
  if (editAtClick === undefined) return true;
  // An edit that the server has already started can still change what Undo restores.
  await saveQueue;
  if (app.failure && retryEdit === id && pending.get(id) === editAtClick) return false;
  while (pending.has(id)) {
    const stamp = pending.get(id);
    const data = app.drafts[id];
    if (invalid(data)) break;
    clearTimeout(saveTimers.get(id));
    await save(id, data, stamp);
    if (pending.get(id) === stamp) return false;
  }
  return true;
}

/** A blank title is refused on leaving the field: the saved title comes back with the reason (story 004). */
export function leaveTitle(value) {
  const todo = currentTodo();
  if (!value.trim() && todo) {
    stage('title', todo.title);
    app.titleBlank = true;
  }
}

export async function retry() {
  app.failure = '';
  const data = app.drafts[retryEdit];
  if (data && !invalid(data)) await save(retryEdit, data, pending.get(retryEdit));
  else await load();
}

export async function toggle(todo) {
  app.toggling[todo.id] = true;
  const ok = await change(`todos/${todo.id}/${todo.completed ? 'restore' : 'complete'}`, 'POST');
  delete app.toggling[todo.id];
  if (ok) {
    announce(todo.completed ? 'Todo restored.' : 'Todo completed.');
    await tick();
    if (document.activeElement === document.body) element('board-title')?.focus();
  }
}

export async function addTodo() {
  if (app.capturing) return;
  const text = app.composer.trim();
  if (!text) return;
  if (length(text) > 500) { app.composerError = 'A title can have at most 500 characters.'; return; }
  const list = scopeList();
  app.capturing = true;
  await change('todos', 'POST', {
    title: text, ...(list ? { list: list.id } : {}),
    due: app.scope === 'today' || app.scope === 'scheduled' ? localDay() : '', flagged: app.scope === 'flagged',
  }, () => {
    if (app.composer.trim() === text) app.composer = '';
    element('composer')?.focus();
    announce('Todo added.');
  });
  app.capturing = false;
}

export async function deleteTodo() {
  const item = currentTodo();
  if (!item || app.deleting) return;
  app.deleting = true;
  if (await finishEditsBeforeDelete(item.id)) {
    await change(`todos/${item.id}`, 'DELETE', undefined, result => {
      pending.delete(item.id);
      delete app.drafts[item.id];
      clearTimeout(saveTimers.get(item.id));
      clearUndo();
      app.undo = { token: result.undo, list: item.list, expires: Date.now() + 10000 };
      undoTimer = setTimeout(tickUndo, 10000);
      if (app.selected === item.id) {
        closeDetail();
        void focus('board-title');
      }
    });
  }
  app.deleting = false;
}

// ---- Undo Delete (decision 005) ----

export function clearUndo() {
  clearTimeout(undoTimer);
  app.undo = null;
}
function tickUndo() {
  if (!app.undo) return;
  if (Date.now() < app.undo.expires || element('undo')?.matches(':hover, :focus-within')) undoTimer = setTimeout(tickUndo, 700);
  else clearUndo();
}
export async function undoDelete() {
  if (app.undo) await change('todos/undo', 'POST', { undo: app.undo.token }, () => { clearUndo(); announce('Deletion undone.'); });
}

// ---- Transient controls: Due Day and New List are a Framework7 Popup (Sheet.svelte), the list and colour menus a
// Popover (Menu.svelte), Delete List's confirmation a Dialog. Each popup and menu carries a key, so one dismissed or
// replaced while it opens or closes clears only its own state. ----

/** Focus goes back to the control that opened a sheet, menu or alert, or to the control with its ID if a refresh
 *  replaced it. */
export function restoreFocus(trigger) {
  if (visible(trigger)) trigger.focus({ preventScroll: true });
  else if (trigger?.id) element(trigger.id)?.focus({ preventScroll: true });
}

/** A menu of choices from the control that opened it. A menu asked for while another is open waits for that one to
 *  close: Framework7 keeps a popover's outside-click handler until it reports it closed. */
function openMenu(title, entries, target = document.activeElement) {
  dismissAlert();
  const menu = { key: ++transientKey, title, entries, target, closing: false, next: null };
  if (!app.menu) app.menu = menu;
  else Object.assign(app.menu, { closing: true, next: menu });
}
export function forgetMenu(key) {
  if (app.menu?.key === key) app.menu = app.menu.next;
}

function openSheet(form) {
  dismissAlert();
  if (app.menu) Object.assign(app.menu, { closing: true, next: null });
  app.sheet = { ...form, trigger: app.sheet?.trigger ?? document.activeElement };
  app.popup ??= { key: ++transientKey, open: false };
}
export function closeSheet() {
  if (app.sheet) sheetTrigger = app.sheet.trigger;
  app.sheet = null;
}
/** The popup has closed: it is unmounted, or mounted afresh if a form was asked for while it closed. Focus goes back
 *  to the control that opened the form, unless something else has taken it. */
export function forgetPopup(key) {
  if (app.popup?.key !== key) return;
  app.popup = app.sheet ? { key: ++transientKey, open: false } : null;
  const active = document.activeElement;
  if (!app.sheet && (!active || active === document.body || active.closest('.popup'))) afterModal(sheetTrigger);
}
/** Focus the sheet's first control once it is open: New List's name, or Due Day's first choice. */
export function focusSheet() {
  if (!app.popup?.open) return;
  element(app.sheet?.kind === 'new-list' ? 'list-name' : 'due-today')?.focus({ preventScroll: true });
}

export function showDue() {
  const todo = currentTodo();
  if (!todo) return;
  openSheet({ kind: 'due', todo: todo.id, due: draftOf(todo).due });
}
export function pickDue(days) { if (app.sheet) app.sheet.due = days === null ? '' : dayOffset(days); }
export function saveDue() {
  if (currentTodo()?.id === app.sheet?.todo) stage('due', app.sheet.due);
  closeSheet();
}

export function newList() {
  openSheet({ kind: 'new-list', name: '', colour: colourNames[app.board.listsCreated % colourNames.length], error: '', busy: false });
}
/** New List's colours as a single-choice menu from its Colour row, each with its swatch. */
export function chooseColour(target) {
  const sheet = app.sheet;
  if (sheet?.kind !== 'new-list') return;
  openMenu('Colour', colourNames.map(colour => ({
    label: colourTitle(colour), tint: listTint(colour), checked: colour === sheet.colour, test: 'todos-colour-' + colour,
    run: () => { if (app.sheet === sheet) sheet.colour = colour; },
  })), target);
}
export async function addList() {
  const sheet = app.sheet;
  if (sheet?.kind !== 'new-list' || sheet.busy) return;
  const name = sheet.name.trim();
  if (!name) return;
  if (length(name) > 60) {
    sheet.error = 'A list name can have at most 60 characters.';
    void focus('list-name');
    return;
  }
  sheet.busy = true;
  try {
    const result = await api('lists', 'POST', { name, colour: sheet.colour });
    // The board's title takes focus, not the New List button that opened the sheet.
    sheet.trigger = null;
    closeSheet();
    app.scope = String(result.id);
    app.failure = '';
    closeDetail();
    showPane('board');
    await load();
    void focus('board-title');
  } catch (error) {
    if (app.sheet === sheet) {
      sheet.error = error.message;
      sheet.busy = false;
      void focus('list-name');
    }
  }
}

/** The list's More menu (story 008): Delete List, for a list of one's own while another remains. */
export function listActions(target) {
  const list = scopeList();
  if (!list || !canDeleteList()) return;
  openMenu(list.name, [{ label: 'Delete List', danger: true, test: 'todos-delete-list', run: () => confirmDeleteList(list, target) }], target);
}

async function afterModal(trigger) {
  await tick();
  if (!modalOpen() && !app.menu) restoreFocus(trigger);
}

// Wrap at the edges of the frontmost modal. A colour menu handles its own keys.
function wrapFocus(event) {
  const surface = alert?.instance.el ?? document.querySelector('.td-sheet');
  if (!surface) return;
  const controls = [...surface.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
    .filter(el => el.tabIndex >= 0 && !el.disabled && !el.closest('[aria-disabled="true"], .disabled') && visible(el));
  const first = controls[0];
  const last = controls.at(-1);
  if (!controls.includes(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

function dismissAlert() { alert?.dismiss(); }

/** Delete List's confirmation as the prototype's alert: Cancel and Delete, in red. Focus starts on Cancel. */
function confirmDeleteList(list, opener = document.activeElement) {
  dismissAlert();
  let closed = false;
  const instance = f7.dialog.create({
    title: 'Delete List?', text: `“${escapeHtml(list.name)}” and all of its todos will be deleted.`, cssClass: 'td-alert',
    destroyOnClose: true, animate: !reducedMotion.matches,
    buttons: [{ text: 'Cancel' }, { text: 'Delete', strong: true, color: 'red', onClick: () => deleteList(list.id) }],
    on: {
      close() {
        closed = true;
        if (alert?.instance === instance) alert = null;
        const active = document.activeElement;
        if (!active || active === document.body || instance.el.contains(active)) afterModal(opener);
      },
    },
  });
  const dialog = instance.el;
  dialog.dataset.testid = 'todos-delete-list-sheet';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.querySelector('.dialog-title').id = 'delete-list-title';
  dialog.querySelector('.dialog-text').id = 'delete-list-message';
  dialog.setAttribute('aria-labelledby', 'delete-list-title');
  dialog.setAttribute('aria-describedby', 'delete-list-message');
  const [cancel, remove] = dialog.querySelectorAll('.dialog-button');
  cancel.id = 'delete-list-cancel';
  remove.dataset.testid = 'todos-confirm-delete-list';
  for (const button of [cancel, remove]) Object.assign(button, { type: 'button', tabIndex: 0 });
  alert = { instance, dismiss: () => { if (!closed) instance.close(false); } };
  instance.open();
  cancel.focus();
}
async function deleteList(id) {
  await change(`lists/${id}`, 'DELETE', undefined, () => { selectScope('all'); announce('List deleted.'); });
}

// ---- Lifecycle ----

function resize() {
  app.compact = compact.matches;
  app.wide = wide.matches;
  if (wide.matches && app.pane === 'lists') showPane(app.selected !== null ? 'detail' : 'board');
  // A menu's control can move or leave with the arrangement: the menu closes, as Framework7's own popovers do.
  if (app.menu) Object.assign(app.menu, { closing: true, next: null });
}

/**
 * Resizing across a breakpoint changes the arrangement, not the state. Focus that a change hid moves to what took its
 * place: the todo's heading for its Back, the Lists heading once Lists is docked, else the Lists button. Focus still
 * visible stays.
 */
function followBreakpoints() {
  let lastFocus = null;
  const root = element('todos-workspace');
  const remember = () => { if (root.contains(document.activeElement)) lastFocus = document.activeElement; };
  const forget = event => { if (!event.composedPath().includes(root)) lastFocus = null; };
  const fallback = previous => {
    if (previous.id === 'todos-detail-back') return element('detail-title');
    if (wide.matches) return element('lists-title');
    if (compact.matches && app.pane === 'detail') return element('detail-title');
    return element('lists-control');
  };
  let frame;
  const changed = () => {
    resize();
    cancelAnimationFrame(frame);
    // After Svelte and the browser have applied the new arrangement.
    frame = requestAnimationFrame(async () => {
      await tick();
      const previous = lastFocus;
      if (!previous || !document.hasFocus() || alert || app.menu || app.sheet) return;
      const active = document.activeElement;
      if (visible(previous)) {
        if (active !== previous && (!active || active === document.body)) previous.focus({ preventScroll: true });
        return;
      }
      const target = fallback(previous);
      if (visible(target)) target.focus({ preventScroll: true });
    });
  };
  document.addEventListener('focusin', remember, true);
  document.addEventListener('pointerdown', forget, true);
  for (const query of [compact, wide]) query.addEventListener('change', changed);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('focusin', remember, true);
    document.removeEventListener('pointerdown', forget, true);
    for (const query of [compact, wide]) query.removeEventListener('change', changed);
  };
}

export function start() {
  const stopFollowing = followBreakpoints();
  const keys = event => {
    if (event.defaultPrevented) return;
    if (event.key === 'Tab' && modalOpen() && !app.menu) {
      wrapFocus(event);
      return;
    }
    // Framework7 draws bar items and rows as links: Space presses them as it does a button.
    if (event.key === ' ' && event.target.matches?.('a[role="button"]')) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (event.key === 'Escape') {
      // The front-most transient control closes first: the alert, a menu (Menu.svelte closes itself), the sheet.
      if (alert) { event.preventDefault(); dismissAlert(); }
      else if (app.menu) return;
      else if (app.sheet) { event.preventDefault(); closeSheet(); }
      else if (!wide.matches && app.pane === 'lists') goBack();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && app.undo && !app.sheet && !alert && !app.menu
      && !event.target.matches('input, textarea')) {
      event.preventDefault();
      void undoDelete();
    }
  };
  const online = () => load();
  const visibleAgain = () => { if (!document.hidden) load(false); };
  document.addEventListener('keydown', keys);
  window.addEventListener('online', online);
  document.addEventListener('visibilitychange', visibleAgain);
  const poll = setInterval(() => { if (!document.hidden) load(false); }, 4000);
  const midnight = setInterval(() => {
    const date = localDay();
    if (app.day !== date) { app.day = date; reconcileSelection(); }
  }, 1000);
  resize();
  load();
  return () => {
    stopFollowing();
    dismissAlert();
    document.removeEventListener('keydown', keys);
    window.removeEventListener('online', online);
    document.removeEventListener('visibilitychange', visibleAgain);
    clearInterval(poll);
    clearInterval(midnight);
  };
}
