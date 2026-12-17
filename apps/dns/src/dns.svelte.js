import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';
import { capabilities, keyOf, matching, recordIssue, settingIssue } from './dns.js';

// Phone chrome also applies to short landscape windows. Pane count follows width alone.
const phone = matchMedia('(width < 700px), (height < 500px)');
const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
// Framework7 animates the sheet and the question unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export const sections = [
  { id: 'overview', title: 'Overview', symbol: 'waveform' },
  { id: 'names', title: 'Names', symbol: 'globe' },
  { id: 'log', title: 'Log', symbol: 'text_alignleft' },
  { id: 'settings', title: 'Settings', symbol: 'gear_alt' },
];

export const app = $state({
  board: null, problem: '', section: 'names', selected: '', setting: '', query: '', busy: false, navOpen: false,
  toast: '', undo: null, drafts: {}, editor: null, serverBusy: '', serverError: '',
  log: null, logLoading: false, docker: { value: '', error: '' }, compact: compact.matches, wide: wide.matches, phone: phone.matches,
  // The Discard question is open: everything behind it is inert.
  asking: false,
});

/** The Add sheet (story 004) while it is in the page: { key, opener, opened?, closing?, focusAfterClose? }, from the
    moment it is asked for until Framework7 reports it closed. The window behind it is inert meanwhile. It is `opened`
    once its opening transition has ended and `closing` from the start of its close transition. An add that ends before
    the sheet has gone sets `focusAfterClose` to the id that takes focus once it has, in place of `opener`. */
export const sheet = $state({ open: null });

let session = 0;
let polling = false;
let undoTimer;
let toastTimer;
let transientKey = 0;
/** The open sheet's Framework7 Popup (AddSheet.svelte) and the open question's Framework7 Dialog. */
let sheetPopup = null;
let question = null;
const element = id => document.getElementById(id);
const focus = async id => { await tick(); element(id)?.focus(); };

/** Can the control take focus: still in the page, drawn and visible? The closed sidebar overlay is hidden, not removed,
    and stays visible through its 0.3 s slide, so a control in it counts as hidden as soon as it is closed. Safari before
    17.4 has no checkVisibility. */
const focusable = control => control?.isConnected
  && !(element('sidebar')?.contains(control) && !app.wide && !app.navOpen)
  && (control.checkVisibility ? control.checkVisibility({ visibilityProperty: true })
    : control.getClientRects().length > 0 && getComputedStyle(control).visibility !== 'hidden');

/** Give focus back to the control that opened the sheet or the question, unless the person has already moved it: focus
    is still on the page, in the closed control, or in another Framework7 modal on its way out. */
function returnFocus(opener, transient) {
  const active = document.activeElement;
  const lost = !active || active === document.body || transient?.contains(active) || active.closest('.modal-out');
  if (focusable(opener) && lost) opener.focus({ preventScroll: true });
}

export const records = () => app.board?.records ?? [];
export const current = () => records().find(row => keyOf(row) === app.selected);
export const visible = () => matching(records(), app.query);
export const others = row => records().filter(item => item.name === row.name && keyOf(item) !== keyOf(row));
export const offered = () => capabilities(app.board?.server);

async function api(path, init = {}) {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), { ...init, headers, cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'DNS could not complete the request.'), { status: response.status });
  return data;
}

function say(message, undo = null) {
  clearTimeout(toastTimer);
  clearTimeout(undoTimer);
  app.toast = message;
  app.undo = undo;
  const clear = () => { app.toast = ''; app.undo = null; };
  if (undo) undoTimer = setTimeout(clear, 8500);
  else toastTimer = setTimeout(clear, 3500);
}

/** The open detail's heading on a phone (a name or a setting), otherwise the bar's sidebar button. */
const detailTitle = () => (app.section === 'settings' ? (app.setting && 'setting-title') : (current() && 'record-title'));
const navigationReturnTarget = () => (compact.matches && detailTitle()) || 'sidebar-toggle';

export function setNavigation(open, moveFocus = true) {
  app.navOpen = open && !wide.matches;
  if (moveFocus) void focus(app.navOpen ? 'nav-' + app.section : navigationReturnTarget());
}

export function navigate(section, setting = '') {
  if (app.busy) return;
  app.section = section;
  app.selected = '';
  app.setting = setting;
  app.serverError = '';
  setNavigation(false, false);
  void focus(setting ? 'setting-title' : 'primary-title');
  if (section === 'log') void readLog();
}

/** Settings is a list and an editor per setting, each saved on its own screen (decision 008). */
export function chooseSetting(key) {
  app.setting = key;
  void focus('setting-title');
}

export function backToSettings() {
  const key = app.setting;
  app.setting = '';
  void focus(key ? 'setting-row-' + key : 'primary-title');
}

export function choose(key) {
  app.selected = key;
  void focus('record-title');
}

export function back() {
  const key = app.selected;
  app.selected = '';
  void focus(key && records().some(row => keyOf(row) === key) ? 'row-' + key : 'primary-title');
}

export function search(text) {
  app.query = text;
}

function routeFailure(error) {
  if (error.status === 401) clearBoard(error.message);
  else say(error.message);
}

function clearBoard(message) {
  session += 1;
  Object.assign(app, { board: null, problem: message, section: 'names', selected: '', setting: '', query: '', undo: null, toast: '',
    drafts: {}, log: null, navOpen: false });
  question?.dismiss();
  closeSheet();
  clearTimeout(undoTimer);
  clearTimeout(toastTimer);
}

export async function openBoard() {
  app.problem = '';
  try {
    app.board = await api('board');
  } catch (error) {
    app.problem = error.message;
    // The sidebar has nothing to offer without the board: close it so the reason and Retry show.
    setNavigation(false, false);
  }
}

/** Read the board again; a quiet read keeps the window still unless something changed elsewhere (story 015). */
export async function refresh(quiet = false) {
  if (polling) return;
  polling = true;
  const requested = session;
  const previous = app.board;
  try {
    const result = await api('board');
    if (requested !== session || (quiet && (app.busy || app.board !== previous))) return;
    const hadDetailFocus = element('detail')?.contains(document.activeElement);
    const hadSettingFocus = element('setting-detail')?.contains(document.activeElement);
    app.board = result;
    if (app.selected && !current()) {
      app.selected = '';
      if (hadDetailFocus) void focus('primary-title');
    }
    // A Docker editor the provider no longer offers closes, so the phone shows the Settings list again.
    if (app.setting === 'docker' && !offered().has('docker')) {
      app.setting = '';
      if (hadSettingFocus) void focus('primary-title');
    }
  } catch (error) {
    if (requested === session && (!quiet || error.status === 401)) routeFailure(error);
  } finally {
    polling = false;
  }
}

export async function deleteRecord() {
  const row = current();
  if (!row || app.busy) return;
  app.busy = true;
  const requested = session;
  try {
    const params = new URLSearchParams({ name: row.name, address: row.address });
    await api('records?' + params, { method: 'DELETE' });
    if (requested !== session) return;
    app.board.records = records().filter(item => keyOf(item) !== keyOf(row));
    app.selected = '';
    say('Deleted ' + row.name + ' at ' + row.address, row);
    void focus('primary-title');
  } catch (error) {
    if (requested === session) routeFailure(error);
  } finally {
    app.busy = false;
  }
  if (requested === session && app.board) void refresh();
}

export async function undoDelete() {
  const row = app.undo;
  if (!row || app.busy) return;
  app.busy = true;
  const requested = session;
  try {
    try {
      await api('records', { method: 'POST', body: JSON.stringify(row) });
    } catch (error) {
      if (error.status !== 409 || !error.message.includes('already held')) throw error;
    }
    if (requested !== session) return;
    app.query = '';
    if (!records().some(item => keyOf(item) === keyOf(row))) app.board.records.push(row);
    app.section = 'names';
    app.selected = keyOf(row);
    say('Restored ' + row.name + ' at ' + row.address);
    void focus('record-title');
  } catch (error) {
    if (requested === session) routeFailure(error);
  } finally {
    app.busy = false;
  }
  if (requested === session && app.board) void refresh();
}

/* The Add sheet: a draft that keeps refused input (story 004) and asks before it is thrown away (story 008). */

/** Open the Add sheet from `opener`, which gets focus back when the sheet is cancelled. */
export function openEditor(opener) {
  if (sheet.open || !app.board) return;
  setNavigation(false, false);
  app.editor = { name: '', address: '', subdomains: false, issues: { name: '', address: '' }, refusal: '' };
  sheet.open = { key: ++transientKey, opener: opener ?? document.activeElement };
}

/** AddSheet.svelte hands over its Popup while it is in the page. */
export function registerSheet(popup) {
  sheetPopup = popup;
}

export function sheetOpened(key) {
  if (sheet.open?.key === key) sheet.open.opened = true;
}

export function sheetClosing(key) {
  if (sheet.open?.key === key) sheet.open.closing = true;
}

/** The sheet has closed and leaves the page. Once the window behind is no longer inert, focus goes to the added name's
    title, if the add asked for it, or back to the control that opened the sheet. */
export async function sheetClosed(key, popup) {
  if (sheet.open?.key !== key) return;
  const { opener, focusAfterClose } = sheet.open;
  sheetPopup = null;
  sheet.open = null;
  app.editor = null;
  await tick();
  if (focusAfterClose) element(focusAfterClose)?.focus();
  else returnFocus(opener, popup);
}

/** The longest a close transition may run before the sheet is taken as closed: Framework7's iOS popup slides for
    400 ms. */
const sheetCloseLimit = 1000;

/** Close the sheet. Asked for before its Popup is in the page, it never opens. Still opening, it leaves at once: a close
    that starts before a frame has drawn the opening runs no transition, so no transitionend would ever end it. Once
    open it slides away, and a slide whose end is never reported is finished after `sheetCloseLimit`. */
function closeSheet() {
  const open = sheet.open;
  if (!open || open.closing) return;
  if (!sheetPopup) {
    void sheetClosed(open.key, null);
    return;
  }
  const popup = sheetPopup;
  const animate = Boolean(open.opened) && !reducedMotion.matches;
  popup.close(animate);
  if (animate) {
    // Framework7's own end of a close: the popup leaves and reports itself closed.
    setTimeout(() => { if (sheet.open?.key === open.key) popup.onClosed(); }, sheetCloseLimit);
  }
}

export const editorError = () => app.editor && (app.editor.issues.name || app.editor.issues.address || app.editor.refusal);

export function canAdd() {
  const form = app.editor;
  return !!form && !app.busy && !!form.name.trim() && !!form.address.trim() && !form.issues.name && !form.issues.address;
}

export function editField(field, value) {
  app.editor[field] = value;
  if (field in app.editor.issues) app.editor.issues[field] = '';
  app.editor.refusal = '';
}

export function checkField(field) {
  if (!app.editor) return undefined;
  app.editor.issues[field] = recordIssue(field, app.editor[field]);
  return app.editor.issues[field];
}

/** Cancel: typed values ask once before they are lost (story 008). */
export function cancelEditor() {
  if (app.busy || !app.editor || !sheet.open || sheet.open.closing || question) return;
  const { name, address, subdomains } = app.editor;
  if (name || address || subdomains) askToDiscard(element('cancel-record'));
  else closeSheet();
}

/** The prototype's question: Discard Changes in red, then Keep Editing in bold, which is the safe choice and takes focus.
    Escape, or a choice, closes it. Framework7 renders a dialog's title, text and buttons as HTML: the copy is static. */
function askToDiscard(invoker) {
  if (question) return;
  let discard = false;
  const dialog = f7.dialog.create({
    title: 'Discard changes?', text: 'You have unsaved changes.', cssClass: 'dn-question',
    destroyOnClose: true, verticalButtons: true, animate: !reducedMotion.matches,
    buttons: [
      { text: 'Discard Changes', color: 'red', onClick: () => { discard = true; } },
      { text: 'Keep Editing', strong: true },
    ],
    on: {
      close() {
        question = null;
        app.asking = false;
        // A dialog stays in the page through its close transition: give its test IDs up so the next question's are the
        // only ones.
        for (const control of [dialog.el, ...dialog.el.querySelectorAll('[data-testid]')]) control.removeAttribute('data-testid');
        if (discard) closeSheet();
        // Keep Editing gives focus back to the control that asked, once the sheet behind is no longer inert.
        else void tick().then(() => returnFocus(invoker, dialog.el));
      },
    },
  });
  const keep = describeQuestion(dialog.el);
  // Everything behind the question is inert: Tab and Shift+Tab move between its two choices.
  dialog.el.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const choices = [...dialog.el.querySelectorAll('.dialog-button')];
    const next = choices[(choices.indexOf(document.activeElement) + (event.shiftKey ? choices.length - 1 : 1)) % choices.length];
    event.preventDefault();
    (next ?? keep).focus();
  });
  question = { dialog, dismiss: () => dialog.close(!reducedMotion.matches) };
  app.asking = true;
  dialog.open();
  keep.focus();
}

/** Framework7 draws a dialog without its alert-dialog semantics: name it by its title and question, and give it and its
    two buttons their test IDs. Returns Keep Editing. */
function describeQuestion(dialog) {
  const [discardButton, keepButton] = dialog.querySelectorAll('.dialog-button');
  dialog.dataset.testid = 'discard-question';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.querySelector('.dialog-title').id = 'discard-title';
  dialog.querySelector('.dialog-text').id = 'discard-copy';
  dialog.setAttribute('aria-labelledby', 'discard-title');
  dialog.setAttribute('aria-describedby', 'discard-copy');
  for (const button of [discardButton, keepButton]) button.type = 'button';
  Object.assign(discardButton.dataset, { testid: 'discard-changes', action: 'discard' });
  Object.assign(keepButton.dataset, { testid: 'keep-editing', action: 'keep' });
  return keepButton;
}

export async function addRecord() {
  if (app.busy || !app.editor || !sheet.open || sheet.open.closing) return;
  const issues = ['name', 'address'].map(checkField);
  if (issues.some(Boolean) || !app.editor.name.trim() || !app.editor.address.trim()) return;
  const { name, address, subdomains } = app.editor;
  const { key } = sheet.open;
  app.busy = true;
  const requested = session;
  try {
    const row = await api('records', { method: 'POST', body: JSON.stringify({ name, address, subdomains }) });
    if (requested !== session) return;
    app.board.records.push({ name: row.name, address: row.address, subdomains: row.subdomains });
    app.query = '';
    app.selected = keyOf(row);
    say('Name added.');
    // The new name takes focus, not the control that opened the sheet. The window behind stays inert until the sheet's
    // close transition ends, so a sheet still closing moves focus once it has gone.
    if (sheet.open?.key === key) Object.assign(sheet.open, { opener: null, focusAfterClose: 'record-title' });
    app.busy = false;
    closeSheet();
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
    else if (requested === session && app.editor) app.editor.refusal = error.message;
  } finally {
    app.busy = false;
  }
  if (requested === session && app.board) void refresh();
}

/* Settings: each field is saved on its own and keeps its own draft (decision 008). */

export const settingValue = field => app.drafts[field]?.value ?? String(app.board.settings[field]);
export const settingDirty = field => settingValue(field) !== String(app.board.settings[field]);

export function editSetting(field, value) {
  app.drafts[field] = { value, error: '' };
}

export function checkSetting(field) {
  if (!app.drafts[field]) return '';
  app.drafts[field].error = settingIssue(field, app.drafts[field].value);
  return app.drafts[field].error;
}

export function revertSetting(field) {
  delete app.drafts[field];
  // Revert goes with the draft: keep the keyboard in the field it restored.
  void focus('setting-' + field + '-input');
}

export async function saveSetting(field) {
  if (app.busy || !app.drafts[field] || checkSetting(field)) return;
  const { value } = app.drafts[field];
  app.busy = true;
  try {
    app.board = await api('settings/' + field, { method: 'PUT', body: JSON.stringify({ value }) });
    if (app.drafts[field]?.value === value) delete app.drafts[field];
    say('Setting saved.');
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
    else app.drafts[field] = { value, error: error.message };
  } finally {
    app.busy = false;
  }
}

/** The switch (a Framework7 Toggle's checkbox) moves itself; it is put back to the saved value when the change is
    refused. */
export async function setLogging(control) {
  if (app.busy) { control.checked = app.board.settings.log_every; return; }
  app.busy = true;
  try {
    app.board = await api('settings/log_every', { method: 'PUT', body: JSON.stringify({ value: control.checked }) });
    say('Logging preference saved.');
  } catch (error) {
    routeFailure(error);
  } finally {
    app.busy = false;
    if (app.board) control.checked = app.board.settings.log_every;
  }
}

/* The server, its log and its Docker: offered only by a provider that reports them (NEOC-616). */

export async function setServer(control) {
  const enabled = control.checked;
  if (app.busy || !offered().has('control')) { control.checked = !enabled; return; }
  app.busy = true;
  app.serverBusy = enabled ? 'on' : 'off';
  app.serverError = '';
  try {
    app.board = await api('server', { method: 'PUT', body: JSON.stringify({ enabled }) });
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
    else app.serverError = error.message;
  } finally {
    app.busy = false;
    app.serverBusy = '';
    if (app.board) control.checked = app.board.server.enabled;
  }
}

export async function retryServer() {
  if (app.busy || !offered().has('control')) return;
  app.busy = true;
  app.serverBusy = 'on';
  app.serverError = '';
  try {
    app.board = await api('server/retry', { method: 'POST' });
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
    else app.serverError = error.message;
  } finally {
    app.busy = false;
    app.serverBusy = '';
  }
}

export async function readLog() {
  if (!offered().has('log')) { app.log = null; return; }
  app.logLoading = !app.log;
  try {
    app.log = await api('log');
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
  } finally {
    app.logLoading = false;
  }
}

export const dockerIssue = value => (value.trim() && !/^(?:(?:tcp|ssh|unix):\/\/)?[\w.:@/[\]-]+$/i.test(value.trim())
  ? 'The address is not one Docker can be reached at.' : '');

export function editDocker(value) {
  app.docker = { value, error: '' };
}

export async function connectDocker() {
  const { value } = app.docker;
  const issue = dockerIssue(value);
  if (issue) { app.docker.error = issue; return; }
  if (app.busy || !offered().has('docker')) return;
  app.busy = true;
  try {
    app.board = await api('docker', { method: 'PUT', body: JSON.stringify({ address: value.trim() }) });
    app.docker = { value: '', error: '' };
    say('Using Docker on ' + (app.board.server.docker?.address || 'this machine') + '.');
  } catch (error) {
    if (error.status === 401) clearBoard(error.message);
    else app.docker = { value, error: error.message };
  } finally {
    app.busy = false;
  }
}

/** Where focus goes when a breakpoint change hides the focused control: the title of the pane showing the same place. */
function fallbackFocus(previous) {
  // The trigger may be gone (a Back button is drawn only on the phone): match it by its action, not the element.
  if (previous.matches('[data-action="back"]')) return element(detailTitle() || 'primary-title');
  if (app.navOpen) return element('sidebar-title');
  if (previous.matches('[data-action="add"]')) return document.querySelector('[data-action="add"]');
  if (previous.matches('input[type="search"]')) return document.querySelector('[data-testid="search-names"] input');
  if (app.wide) return element('sidebar-title');
  return element(navigationReturnTarget());
}

export function start() {
  const subscriptions = new AbortController();
  const { signal } = subscriptions;
  let lastFocus = null;
  document.addEventListener('focusin', event => { lastFocus = event.target; }, { signal });
  // A breakpoint change can hide the focused control (a Back button, the sidebar's buttons): focus moves to the title of
  // the pane showing the same place. The docked sidebar closes its overlay.
  async function breakpointChanged(event) {
    const previous = lastFocus;
    app.phone = phone.matches;
    app.compact = compact.matches;
    app.wide = wide.matches;
    if (event.media === wide.media && app.wide) setNavigation(false, false);
    await tick();
    const active = document.activeElement;
    if (!previous || (active && active !== document.body && active !== previous) || focusable(previous)) return;
    fallbackFocus(previous)?.focus();
  }
  for (const query of [wide, compact, phone]) query.addEventListener('change', breakpointChanged, { signal });
  // Escape answers the open question with its safe choice, then cancels the sheet, then closes the sidebar.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (question) {
        event.preventDefault();
        question.dismiss();
      } else if (sheet.open) {
        event.preventDefault();
        cancelEditor();
      } else if (app.navOpen) {
        setNavigation(false);
      }
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && app.undo && !sheet.open && app.section === 'names'
      && !event.composedPath().some(node => node instanceof Element && node.matches('input,textarea,[contenteditable]'))) {
      event.preventDefault();
      void undoDelete();
    }
  }, { signal });
  // A software keyboard shortens the window: keep the field being typed in above it.
  window.addEventListener('resize', () => {
    const field = document.activeElement;
    if (field?.matches('input:not([type="checkbox"])')) field.scrollIntoView({ block: 'nearest' });
  }, { signal });
  const timer = setInterval(() => {
    if (!app.board || document.hidden || app.busy) return;
    void refresh(true);
    if (app.section === 'log' && app.board.server.enabled) void readLog();
  }, 1400);
  void openBoard();
  return () => {
    subscriptions.abort();
    clearInterval(timer);
  };
}
