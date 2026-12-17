import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';
import { find, limits, oversized, shortened, statuses, tabs } from './project.js';

const wide = matchMedia('(width >= 900px)');
const overlayWidth = matchMedia('(width >= 700px)');
// Framework7 animates its sheet, alerts and toast unless the reader asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// The workspace and its transient controls. `menu` is the open Popover menu (Menu.svelte): { key, title, entries,
// target }. `sheet` is the mounted Popup (Editor.svelte): { key, open }; it shows `editor` (a form) or `reader` (a page)
// and closes once neither is set. `announcement` is the text of the workspace's live region (App.svelte).
export const app = $state({
  projects: [], issues: [], pages: [], project: null, tab: 'Board', error: '', loaded: false,
  sidebarOpen: false, wide: wide.matches, overlay: overlayWidth.matches, menu: null, sheet: null, editor: null,
  reader: null, dragging: null, announcement: '',
});

let refreshId = 0;
let readerTrigger = null;
let transientKey = 0;
let alert = $state.raw(null);
export const alertOpen = () => Boolean(alert);
export const modalOpen = () => Boolean(app.editor || app.reader !== null || alert);
let toastInstance = null;

export const byTestId = id => (id ? document.querySelector(`[data-testid="${CSS.escape(id)}"]`) : null);
export const current = () => find(app.projects, app.project);
export const projectIssues = id => app.issues.filter(issue => issue.project_id === id);
export const projectPages = id => app.pages.filter(page => page.project_id === id);

async function api(path, method = 'GET', body) {
  const response = await fetch(new URL(`api/${path}`, location.href), {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return;
  const answer = await response.json().catch(() => null);
  if (!response.ok || !answer) {
    throw Object.assign(new Error(answer?.error || 'Projects did not answer.'), { status: response.status });
  }
  return answer;
}

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

/** Writes a result into the workspace's one live region (App.svelte). The region stays in the page and empties first,
 *  so screen readers announce each result, a repeated one too. */
async function announce(text) {
  app.announcement = '';
  await tick();
  app.announcement = text;
}

/** A Framework7 toast: the visual layer of a result, which `announce` speaks. With `undo`, its button takes the change
 *  back once. */
export function toast(text, undo) {
  announce(text);
  toastInstance?.close(false);
  const instance = f7?.toast.create({
    text: escapeHtml(text), closeTimeout: 10000, destroyOnClose: true, cssClass: 'pj-toast',
    closeButton: Boolean(undo), closeButtonText: 'Undo',
    on: {
      open(opened) {
        opened.el.dataset.testid = 'toast';
        const button = opened.el.querySelector('.toast-button');
        if (button) button.dataset.testid = 'undo-move';
      },
      closeButtonClick() {
        const run = undo;
        undo = null;
        run?.();
      },
      closed() { if (toastInstance === instance) toastInstance = null; },
    },
  });
  toastInstance = instance;
  instance?.open(!reducedMotion.matches);
}

/** The project list: docked from 900, an overlay from 700, its own screen below. */
export async function setLibrary(open, focus = true) {
  app.sidebarOpen = open && !wide.matches;
  if (!focus) return;
  await tick();
  if (app.sidebarOpen) (byTestId('sidebar-back') ?? byTestId('projects-sidebar-title'))?.focus();
  else byTestId('sidebar-toggle')?.focus();
}

export async function chooseProject(id) {
  if (app.project !== id) app.tab = 'Board';
  app.project = id;
  setLibrary(false, false);
  await tick();
  byTestId('project-title')?.focus({ preventScroll: true });
}

export function setTab(index) {
  app.tab = tabs[index] ?? 'Board';
}

export async function refresh({ renderError = true } = {}) {
  const id = ++refreshId;
  try {
    const next = await api('workspace');
    if (id !== refreshId) return;
    const changed = !['projects', 'issues', 'pages'].every(key => JSON.stringify(next[key]) === JSON.stringify(app[key]));
    if (changed || app.error || !app.loaded) {
      Object.assign(app, { projects: next.projects, issues: next.issues, pages: next.pages, error: '', loaded: true });
      if (!current()) {
        app.project = app.projects[0]?.id ?? null;
        app.tab = 'Board';
        if (!app.projects.length && app.sidebarOpen) {
          setLibrary(false, false);
          void tick().then(() => byTestId('new-project-empty')?.focus());
        }
      }
    }
    const editor = app.editor;
    if (editor?.page) {
      const page = find(app.pages, editor.page.id);
      if (!page) editor.message = { text: 'This page was deleted elsewhere. You can copy your draft.' };
      else if (page.revision !== editor.revision && !editor.saving) {
        editor.message = { text: 'This page changed elsewhere. Saving replaces its text with your draft.' };
        editor.revision = page.revision;
        editor.stale = true;
      }
    } else if (editor?.issue && !find(app.issues, editor.issue.id) && !editor.saving) {
      closeEditor();
      toast('This issue was deleted elsewhere.');
    } else if (app.reader !== null && !find(app.pages, app.reader)) {
      closeReader();
    }
  } catch (failure) {
    if (id !== refreshId || !renderError) return;
    app.error = failure.message;
  }
}

// ── Transient controls: a menu is a Framework7 Popover (Menu.svelte), a confirmation a Framework7 Dialog. Each menu
// carries a key, so one dismissed or replaced while it opens or closes clears only its own state. ──

// Safari before 17.4 has no checkVisibility. Focus moves run inside Framework7's close events and must not throw.
const visible = element => element?.isConnected && !element.closest('[inert]')
  && (element.checkVisibility ? element.checkVisibility({ visibilityProperty: true }) : element.getClientRects().length > 0);

/** Focus goes back to the control that opened a sheet, menu or alert, or to the control with its test ID if a refresh
 *  replaced it. */
export function restoreFocus(trigger) {
  if (visible(trigger)) trigger.focus({ preventScroll: true });
  else byTestId(trigger?.dataset?.testid)?.focus({ preventScroll: true });
}

/** A menu of choices from the control that opened it: { label, test, danger, run }. A menu asked for while another is
 *  open waits for that one to close: Framework7 keeps a popover's outside-click handler until it reports it closed. */
export function openMenu(title, entries, target = document.activeElement) {
  dismissAlert();
  const menu = { key: ++transientKey, title, entries, target, closing: false, next: null };
  if (!app.menu) app.menu = menu;
  else Object.assign(app.menu, { closing: true, next: menu });
}

export function forgetMenu(key) {
  if (app.menu?.key === key) app.menu = app.menu.next;
}

/** The sheet's popup has closed: it is unmounted, or mounted afresh if a form or a page was asked for while it closed. */
export function forgetSheet(key) {
  if (app.sheet?.key !== key) return;
  app.sheet = app.editor || app.reader !== null ? { key: ++transientKey, open: false } : null;
}

/** Focus the sheet's first control: the field a form names, its first field, or the reader's Back. */
export function focusSheet() {
  if (!app.sheet?.open) return;
  const target = app.editor ? (byTestId(app.editor.focus) ?? document.querySelector('#editor form [name]')) : byTestId('reader-back');
  target?.focus({ preventScroll: true });
}

async function showSheet() {
  app.sheet ??= { key: ++transientKey, open: false };
  await tick();
  focusSheet();
}

// Wrap at the edges of the frontmost modal. A popover handles its own keys.
function wrapFocus(event) {
  const surface = alert?.instance.el ?? document.getElementById('editor');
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

function dismissAlert() {
  alert?.dismiss();
}

/** A confirmation as the prototype's alert: Cancel and the destructive action, in red. */
function confirmDelete(title, message, run) {
  const opener = app.menu?.target ?? document.activeElement;
  dismissAlert();
  let closed = false;
  const instance = f7.dialog.create({
    title: escapeHtml(title), text: escapeHtml(message), cssClass: 'pj-alert', destroyOnClose: true,
    animate: !reducedMotion.matches,
    buttons: [{ text: 'Cancel' }, { text: 'Delete', strong: true, color: 'red', onClick: () => run() }],
    on: {
      close() {
        closed = true;
        if (alert?.instance === instance) alert = null;
        // A choice that opened something else (the deleted issue's sheet closing) keeps the focus it moved.
        if (!document.activeElement || document.activeElement === document.body || instance.el.contains(document.activeElement)) {
          void tick().then(() => restoreFocus(opener));
        }
      },
    },
  });
  const element = instance.el;
  element.dataset.testid = 'dialog';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-modal', 'true');
  element.querySelector('.dialog-title').id = 'pj-alert-title';
  element.setAttribute('aria-labelledby', 'pj-alert-title');
  const [cancel, remove] = element.querySelectorAll('.dialog-button');
  cancel.dataset.testid = 'dialog-cancel';
  remove.dataset.testid = 'confirm-delete';
  for (const button of [cancel, remove]) Object.assign(button, { type: 'button', tabIndex: 0 });
  alert = { instance, dismiss: () => { if (!closed) instance.close(false); } };
  instance.open();
  cancel.focus();
}

// ── Forms ──

export const dirty = editor => JSON.stringify(editor.values) !== editor.initial;
const pageChanged = editor => editor.page && find(app.pages, editor.page.id)?.revision !== editor.revision;
export const problem = editor => oversized(editor.values, editor.limits) || editor.validate(editor.values);
export const canSave = editor => !editor.saving && dirty(editor) && !problem(editor);
export function notice(editor) {
  if (editor.message) return editor.message;
  const text = problem(editor);
  return text ? { text } : null;
}

/** A field changed: a failure or a stale warning gives way to the form's own validation. */
export function edited() {
  const editor = app.editor;
  if (editor && !editor.stale && !pageChanged(editor)) editor.message = null;
}

// ── The sheet: forms and the page reader share one Framework7 Popup (Editor.svelte), open while either is set ──

function openForm(form) {
  if (app.editor && (app.editor.saving || dirty(app.editor))) {
    leaveEditor();
    return;
  }
  const trigger = form.trigger || readerTrigger || document.activeElement;
  app.reader = null;
  app.editor = { submit: 'Save', back: 'Cancel', validate: () => '', limits: {}, ...form, trigger,
    initial: JSON.stringify(form.values), revision: form.page?.revision, saving: false, stale: false, message: null };
  return showSheet();
}

export function closeEditor() {
  const prior = app.editor;
  app.editor = null;
  if (prior?.returnTo) prior.returnTo();
  else void tick().then(() => restoreFocus(prior?.trigger));
}

export function leaveEditor() {
  const editor = app.editor;
  if (!editor || editor.saving) return;
  if (!dirty(editor)) {
    closeEditor();
    return;
  }
  openMenu('You have unsaved changes', [
    { label: 'Keep Editing', test: 'keep-editing' },
    { label: 'Discard Changes', test: 'discard-changes', danger: true, run: closeEditor },
  ], byTestId('editor-cancel'));
}

export async function submitEditor() {
  const editor = app.editor;
  if (!editor || !canSave(editor)) return;
  editor.saving = true;
  try {
    const saved = await editor.save($state.snapshot(editor.values), editor);
    editor.returnTo = null;
    closeEditor();
    await refresh();
    editor.onSaved?.(saved);
  } catch (failure) {
    editor.saving = false;
    editor.message = { text: failure.message, failed: true };
    if (failure.status === 409 && editor.page) {
      await refresh();
      const latest = find(app.pages, editor.page.id);
      if (latest) {
        editor.message = { text: 'This page changed elsewhere. Review this draft before choosing Save again.', failed: true };
        editor.revision = latest.revision;
        editor.stale = true;
      }
    }
  }
}

export function projectForm(trigger) {
  openForm({
    kind: 'project', title: 'New Project', submit: 'Add', trigger, values: { name: '', key: '' }, customKey: false,
    limits: { name: limits.name, key: limits.key },
    validate: ({ name, key }) => !name.trim() ? 'A project needs a name.'
      : /^[A-Z][A-Z0-9]{1,4}$/.test(key) ? '' : 'A key is two to five letters or digits, a letter first, like WEB.',
    async save(body) {
      const project = await api('projects', 'POST', body);
      app.project = project.id;
      app.tab = 'Board';
      setLibrary(false, false);
      return project;
    },
    onSaved: async () => { await tick(); byTestId('project-title')?.focus(); },
  });
}

/** The key follows the name until it is typed itself. */
export function nameProject(name) {
  const editor = app.editor;
  editor.values.name = name;
  if (!editor.customKey) editor.values.key = name.toUpperCase().trim().replace(/^[^A-Z]+|[^A-Z0-9]/g, '').slice(0, 5);
}

export function keyProject(key) {
  app.editor.customKey = true;
  app.editor.values.key = key.toUpperCase();
}

function removeRecord(path, name, message, onDeleted) {
  confirmDelete(`Delete “${shortened(name)}”?`, message, async () => {
    try {
      await api(path, 'DELETE');
      onDeleted?.();
      await refresh();
      toast('Deleted');
    } catch (failure) {
      if (app.editor) app.editor.message = { text: failure.message, failed: true };
      else toast(failure.message);
    }
  });
}

/** The project's menu (story 003), opened from its row in the sidebar: the card draws no More button. */
export function projectMenu(project = current()) {
  if (!project) return;
  openMenu('Project actions', [
    { label: 'Delete Project', test: 'delete-project', danger: true, run: () => removeRecord(`projects/${project.id}`,
      project.name, 'Its issues and its pages are deleted with it.') },
  ], byTestId('project-' + project.key));
}

export function issueForm(issue, trigger) {
  if (!app.project) return;
  const previousStatus = issue?.status;
  openForm({
    kind: 'issue', title: issue ? issue.key : 'New Issue', submit: issue ? 'Save' : 'Add', back: issue ? app.tab : 'Cancel',
    trigger, issue, updated: issue?.updated,
    values: { title: issue?.title ?? '', status: issue?.status ?? 'todo', type: issue?.type ?? 'task',
      priority: issue?.priority ?? 'medium', description: issue?.description ?? '' },
    limits: { title: limits.title, description: limits.description },
    validate: ({ title }) => title.trim() ? '' : 'An issue needs a title.',
    save: body => api(issue ? `issues/${issue.id}` : `projects/${app.project}/issues`, issue ? 'PATCH' : 'POST', body),
    remove: issue && (() => removeRecord(`issues/${issue.id}`, issue.title, 'It cannot be brought back.', closeEditor)),
    onSaved: saved => {
      if (previousStatus && saved.status !== previousStatus) announceMove(issue, saved.status);
      else toast(issue ? 'Issue saved' : 'Issue added');
    },
  });
}

export function removeIssue() {
  if (!app.editor?.saving) app.editor?.remove?.();
}

// ── Pages ──

export function showReader(page, trigger = readerTrigger || document.activeElement) {
  app.editor = null;
  app.reader = page.id;
  readerTrigger = trigger;
  return showSheet();
}

export function closeReader() {
  app.reader = null;
  const trigger = readerTrigger;
  readerTrigger = null;
  void tick().then(() => restoreFocus(trigger));
}

/** Back from a page: to the page above it, or out to the list. */
export function readerBack() {
  const page = find(app.pages, app.reader);
  const parent = page && find(app.pages, page.parent_id);
  if (parent) showReader(parent);
  else closeReader();
}

export function pageMenu() {
  const page = find(app.pages, app.reader);
  if (!page) return;
  const children = app.pages.some(node => node.parent_id === page.id);
  openMenu('Page actions', [
    { label: 'Delete Page', test: 'delete-page', danger: true, run: () => removeRecord(`pages/${page.id}`, page.title,
      children ? 'It cannot be brought back. The pages under it are deleted with it.' : 'It cannot be brought back.', readerBack) },
  ], byTestId('page-actions'));
}

export function newPage(parent, trigger = document.activeElement) {
  openForm({
    kind: 'new-page', title: 'New Page', submit: 'Add', trigger, values: { title: '' }, limits: { title: limits.pageTitle },
    validate: ({ title }) => title.trim() ? '' : 'A page needs a title.',
    save: body => api(`projects/${app.project}/pages`, 'POST', { ...body, parent_id: parent?.id || 0 }),
    returnTo: parent && (() => showReader(parent)),
    onSaved: async page => {
      if (!parent) {
        await tick();
        readerTrigger = byTestId(`page-${page.id}`) || trigger;
      }
      editPage(page, true);
    },
  });
}

export function editPage(page, created = false) {
  if (!page) return;
  openForm({
    kind: 'page', title: created ? 'New Page' : 'Edit Page', page, focus: created ? 'field-body' : undefined,
    values: { title: page.title, body: page.body }, limits: { title: limits.pageTitle, body: limits.body },
    validate: ({ title }) => title.trim() ? '' : 'A page needs a title.',
    save: (body, editor) => api(`pages/${page.id}`, 'PATCH', { ...body, revision: editor.revision }),
    returnTo: () => { const latest = find(app.pages, page.id); if (latest) showReader(latest); },
    onSaved: latest => { showReader(latest); toast('Page saved'); },
  });
}

// ── Moving issues: the card's menu, its Status picker, dragging, and Undo ──

function announceMove(issue, status, undo = false) {
  toast(`Moved to ${statuses[status]}`, undo ? undefined : () => moveIssue({ ...issue, status }, issue.status, true));
}

export async function moveIssue(issue, status, undo = false) {
  if (issue.status === status) return;
  try {
    await api('agent/move', 'POST', { key: issue.key, status });
    await refresh();
    announceMove(issue, status, undo);
  } catch (failure) {
    app.error = failure.message;
  }
}

/** The card's actions menu (story 006, the prototype's card menu): the moves to the other columns and Delete Issue. */
export function cardMenu(issue) {
  openMenu(`${issue.key} actions`, [
    ...Object.entries(statuses).filter(([key]) => key !== issue.status).map(([key, name]) => ({
      label: `Move to ${name}`, test: `move-to-${key}`, run: () => moveIssue(issue, key),
    })),
    { label: 'Delete Issue', test: 'delete-issue', danger: true,
      run: () => removeRecord(`issues/${issue.id}`, issue.title, 'It cannot be brought back.',
        () => byTestId('project-title')?.focus({ preventScroll: true })) },
  ], byTestId('open-issue-' + issue.key));
}

export function drop(status) {
  const issue = app.dragging;
  app.dragging = null;
  if (issue) moveIssue(issue, status);
}

// ── Start ──

/**
 * Resizing across a breakpoint changes the arrangement, not the state. Focus that a change hid (the project list's
 * toggle from 900 up, the docked list's heading below it) moves to what took its place; focus still visible stays.
 */
function followBreakpoints(root) {
  let lastFocus = null;
  const remember = () => { if (root.contains(document.activeElement)) lastFocus = document.activeElement; };
  const forget = event => { if (!event.composedPath().includes(root)) lastFocus = null; };
  // The toggle leaves the page from 900 up, so it is known by its test ID.
  const fallback = previous => {
    const heading = byTestId('projects-sidebar-title');
    if (app.sidebarOpen) return heading;
    if (!wide.matches) return byTestId('sidebar-toggle');
    if (previous.dataset.testid === 'sidebar-toggle' || byTestId('projects-sidebar').contains(previous)) return heading;
    return byTestId('project-title') || heading;
  };
  let frame;
  const changed = () => {
    app.wide = wide.matches;
    app.overlay = overlayWidth.matches;
    if (wide.matches) app.sidebarOpen = false;
    // A menu's control can move or leave with the arrangement: the menu closes, as Framework7's own popovers do.
    if (app.menu) Object.assign(app.menu, { closing: true, next: null });
    cancelAnimationFrame(frame);
    // After Svelte and the browser have applied the new arrangement.
    frame = requestAnimationFrame(async () => {
      await tick();
      const previous = lastFocus;
      if (!previous || !document.hasFocus() || alert || app.menu || app.editor || app.reader !== null) return;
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
  for (const query of [wide, overlayWidth]) query.addEventListener('change', changed);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('focusin', remember, true);
    document.removeEventListener('pointerdown', forget, true);
    for (const query of [wide, overlayWidth]) query.removeEventListener('change', changed);
  };
}

export function start() {
  const stopFollowing = followBreakpoints(document.getElementById('app'));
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
    const command = event.metaKey || event.ctrlKey;
    if (event.key === 'Escape') {
      // The front-most transient control closes first: an alert, a menu (Menu.svelte closes itself), the sheet.
      if (alert) { event.preventDefault(); dismissAlert(); }
      else if (app.menu) return;
      else if (app.editor) { event.preventDefault(); leaveEditor(); }
      else if (app.reader !== null) { event.preventDefault(); readerBack(); }
      else if (app.sidebarOpen) { event.preventDefault(); setLibrary(false); }
      return;
    }
    if (alert || app.menu) return;
    if (command && event.key.toLowerCase() === 's' && app.editor) {
      event.preventDefault();
      submitEditor();
    } else if (command && event.key.toLowerCase() === 'e' && app.reader !== null) {
      event.preventDefault();
      editPage(find(app.pages, app.reader));
    }
  };
  const unload = event => { if (app.editor && dirty(app.editor)) event.preventDefault(); };
  const online = () => refresh();
  document.addEventListener('keydown', keys);
  window.addEventListener('beforeunload', unload);
  window.addEventListener('online', online);
  const timer = setInterval(() => { if (!document.hidden && !app.dragging) refresh({ renderError: false }); }, 5000);
  refresh();
  return () => {
    stopFollowing();
    clearInterval(timer);
    dismissAlert();
    document.removeEventListener('keydown', keys);
    window.removeEventListener('beforeunload', unload);
    window.removeEventListener('online', online);
  };
}
