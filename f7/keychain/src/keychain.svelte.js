import { tick } from 'svelte';
import { keepFocusAcrossBreakpoints } from './breakpoints.js';
import { accounts, compare, countLabel, key, matches, normalize, refusal } from './item.js';

const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
const UNREACHABLE = 'Couldn’t reach the keychain. Check your connection to this node and try again.';

/**
 * The window's state. `status` is the availability check: checking, unavailable, failed or ready.
 * Only a provider that reports credential access and the operations it offers reaches ready (NEOC-616);
 * the published host reports credential access as unavailable and the window says why.
 */
export const app = $state({
  status: 'checking', reason: '', retryShown: false, checking: false,
  capabilities: [], items: null, loading: false, banner: '',
  library: '', query: '', selection: '', libraryOpen: false, showDetail: false,
  compact: compact.matches, wide: wide.matches,
  reveal: { state: 'hidden', key: '', password: '', error: '' },
  removing: false, removeError: '', confirmDelete: false, copied: false,
  sheet: null, more: false,
});

/** The control that opened the delete alert or the More menu, which takes focus back when it closes. */
let opener = '';

const element = id => document.getElementById(id);
const focus = async id => { await tick(); element(id)?.focus(); };
const api = path => new URL('api/' + path, location.href);

/** A modal is up: the sheet, the delete alert or the More menu. The workspace under it is inert. */
export const modalOpen = () => !!app.sheet || app.confirmDelete || app.more;
export const can = capability => app.capabilities.includes(capability);
export const items = () => app.items ?? [];
export const libraryTitle = () => app.library || 'All Items';
export const accountList = () => accounts(items());
export const inLibrary = item => !app.library || item.account === app.library;
export const selected = () => items().find(item => key(item) === app.selection);
export const visible = () => items().filter(item => inLibrary(item) && matches(item, app.query)).sort(compare);
export const summary = () => countLabel(items().filter(inLibrary).length);

export function noResults() {
  const text = app.query.trim();
  return app.library ? `No item for ${app.library} matches “${text}”.` : `No item matches “${text}”.`;
}

// ---- Availability (story 014) ----

function readHealth(health) {
  if (health?.status !== 'ok' || typeof health !== 'object') throw new Error('Unsupported health response');
  if (health.credential_access === false && health.readiness === 'partial'
      && typeof health.reason === 'string' && health.reason.trim()) {
    return { status: 'unavailable', reason: health.reason, capabilities: [] };
  }
  if (health.credential_access === true && health.readiness === 'ready' && Array.isArray(health.capabilities)
      && health.capabilities.includes('list')) {
    return { status: 'ready', reason: '', capabilities: health.capabilities.filter(name => typeof name === 'string') };
  }
  throw new Error('Unsupported health response');
}

export async function check() {
  if (app.checking) return;
  const wasRetry = app.retryShown;
  app.checking = true;
  app.status = 'checking';
  try {
    const response = await fetch(api('health'), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Health request failed');
    const answer = readHealth(await response.json());
    app.reason = answer.reason;
    app.capabilities = answer.capabilities;
    app.status = answer.status;
    const retryFocused = document.activeElement === element('availability-retry');
    app.retryShown = false;
    if (answer.status === 'ready') {
      await load();
      if (wasRetry && retryFocused) void focus('items-title');
    } else if (wasRetry && retryFocused) {
      void focus('availability-unavailable');
    }
  } catch {
    app.status = 'failed';
    app.retryShown = true;
  } finally {
    app.checking = false;
  }
}

// ---- Items (stories 001-003, 010) ----

async function call(path, body) {
  const response = await fetch(api(path), {
    method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(30000),
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const answer = await response.json().catch(() => null);
  return { response, answer };
}

function adopt(list) {
  if (!Array.isArray(list)) throw new Error('The keychain returned an invalid list');
  app.items = list.map(normalize);
  if (app.library && !items().some(item => item.account === app.library)) app.library = '';
  if (app.selection && !selected()) closeItem();
}

export async function load() {
  if (app.loading) return;
  app.loading = true;
  try {
    const { response, answer } = await call('items');
    if (!response.ok) throw new Error('The list was unavailable');
    adopt(answer?.items);
    app.banner = '';
  } catch {
    app.banner = UNREACHABLE;
  } finally {
    app.loading = false;
  }
}

// ---- Navigation and focus ----

const showingCompactDetail = () => compact.matches && app.showDetail;

export function setLibraryOpen(open, moveFocus = true) {
  app.libraryOpen = open && !wide.matches;
  if (!moveFocus) return;
  if (app.libraryOpen) void focus(element('library-back') ? 'library-back' : 'library-title');
  else void focus('library-open');
}

export function chooseLibrary(account) {
  app.library = account;
  const open = selected();
  if (open && !inLibrary(open)) closeItem();
  setLibraryOpen(false, false);
  if (!wide.matches) {
    app.showDetail = false;
    void focus('items-title');
  }
}

export function search(text) {
  app.query = text;
  const open = selected();
  if (open && !matches(open, text)) closeItem();
}

/** Leaving an item forgets a shown password and a late answer to Show (decision 004). */
function forget() {
  revealToken++;
  app.reveal = { state: 'hidden', key: '', password: '', error: '' };
  app.copied = false;
}

function closeItem() {
  forget();
  app.selection = '';
  app.removeError = '';
  app.confirmDelete = false;
  app.more = false;
  app.showDetail = false;
}

export function choose(item) {
  const id = key(item);
  if (id !== app.selection) {
    forget();
    app.removeError = '';
  }
  app.selection = id;
  app.showDetail = true;
  if (compact.matches) void focus('detail-title');
}

export function showList(moveFocus = true) {
  forget();
  app.showDetail = false;
  if (moveFocus) void focus(selected() ? 'item-' + app.selection : 'items-title');
}

// ---- Show a password (stories 004, 013) ----

let revealToken = 0;

const REVEAL_FAILED = 'The keychain didn’t answer. Press Show to try again.';

export async function showPassword() {
  const item = selected();
  if (!item || !can('reveal') || app.reveal.state === 'asking') return;
  const token = ++revealToken;
  app.reveal = { state: 'asking', key: key(item), password: '', error: '' };
  try {
    const { response, answer } = await call('items/reveal', { service: item.service, account: item.account });
    if (token !== revealToken) return;
    if (response.ok && typeof answer?.password === 'string') {
      app.reveal = { state: 'shown', key: key(item), password: answer.password, error: '' };
      void focus('password-toggle');
    } else {
      app.reveal = { state: 'failed', key: key(item), password: '', error: answer?.error || REVEAL_FAILED };
    }
  } catch {
    if (token === revealToken) app.reveal = { state: 'failed', key: key(item), password: '', error: REVEAL_FAILED };
  }
}

export function hidePassword() {
  forget();
  void focus('password-toggle');
}

export async function copyAccount() {
  const item = selected();
  if (!item) return;
  try {
    await navigator.clipboard.writeText(item.account);
    app.copied = true;
  } catch {
    app.copied = false;
  }
}

// ---- The More menu and the delete question (story 009) ----

export function openMore() {
  if (!selected()) return;
  opener = 'detail-more';
  app.more = true;
}

/** Close the More menu; `restore` returns focus to ••• (a choice that opens the alert keeps it for the alert). */
export function closeMore(restore) {
  if (!app.more) return;
  app.more = false;
  if (restore) void focus('detail-more');
}

export function askDelete(from) {
  if (!selected() || !can('delete') || app.removing) return;
  opener = from?.id || 'delete-item';
  app.confirmDelete = true;
}

export function cancelDelete() {
  if (!app.confirmDelete) return;
  app.confirmDelete = false;
  void focus(opener || 'delete-item');
}

// ---- Add an item (stories 006-008, 013) ----

export function openSheet() {
  setLibraryOpen(false, false);
  app.sheet = { service: '', account: '', password: '', error: '', busy: false, discarding: false };
}

export const typed = () => !!app.sheet && !!(app.sheet.service || app.sheet.account || app.sheet.password);
export const ready = () => !!app.sheet && !!app.sheet.service.trim() && !!app.sheet.account.trim() && !app.sheet.busy;

export function edit(field, value) {
  app.sheet[field] = value;
  app.sheet.error = '';
}

/** Cancel closes at once when nothing was typed; otherwise it asks (story 008). */
export function cancelSheet() {
  if (!app.sheet || app.sheet.busy) return;
  if (typed()) app.sheet.discarding = true;
  else closeSheet();
}

export function closeSheet() {
  if (!app.sheet) return;
  app.sheet = null;
  void focus('add-item');
}

/** Keep Editing, or dismissing the discard question: back to the sheet as it was. */
export function keepEditing() {
  if (!app.sheet?.discarding) return;
  app.sheet.discarding = false;
  void focus('add-cancel');
}

export async function add() {
  const sheet = app.sheet;
  if (!sheet || !ready() || !can('add')) return;
  const draft = { service: sheet.service.trim(), account: sheet.account.trim(), password: sheet.password };
  sheet.error = refusal(sheet, items());
  if (sheet.error) return;
  sheet.busy = true;
  try {
    const { response, answer } = await call('items', draft);
    if (!response.ok) {
      sheet.error = answer?.error || UNREACHABLE;
      return;
    }
    adopt(answer?.items);
    app.sheet = null;
    // A new item is selected and shown hidden; a search or account that would hide it is cleared.
    const added = items().find(item => key(item) === key(draft));
    if (added) {
      if (!inLibrary(added)) app.library = '';
      if (!matches(added, app.query)) app.query = '';
      choose(added);
      void focus(compact.matches ? 'detail-title' : 'item-' + key(added));
    }
  } catch {
    sheet.error = UNREACHABLE;
  } finally {
    sheet.busy = false;
  }
}

// ---- Delete an item (story 009) ----

export async function remove() {
  const item = selected();
  app.confirmDelete = false;
  if (!item || !can('delete') || app.removing) return;
  const returnTo = opener || 'delete-item';
  app.removing = true;
  app.removeError = '';
  try {
    const { response, answer } = await call('items/remove', { service: item.service, account: item.account });
    if (!response.ok) {
      app.removeError = answer?.error || 'The keychain didn’t delete this item. Try again.';
      return;
    }
    adopt(answer?.items);
    closeItem();
    void focus('items-title');
  } catch {
    app.removeError = 'The keychain didn’t delete this item. Try again.';
  } finally {
    app.removing = false;
    if (app.removeError && selected() && key(selected()) === key(item)) void focus(returnTo);
  }
}

// ---- Escape closes the topmost surface ----

/**
 * Escape answers the delete alert, the discard question, the sheet, the More menu or the Library, in that order.
 * A modal takes the key. The Library leaves it to the page: WebKit keeps the Library button's focus ring after an
 * Escape only when the key's default action goes ahead.
 */
function answerEscape(event) {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  if (!modalOpen()) {
    if (app.libraryOpen) setLibraryOpen(false);
    return;
  }
  event.preventDefault();
  if (app.confirmDelete) cancelDelete();
  else if (app.sheet?.discarding) keepEditing();
  else if (app.sheet) cancelSheet();
  else closeMore(true);
}

// ---- Start ----

export function start() {
  const stopObserving = keepFocusAcrossBreakpoints(element('workspace'), {
    breakpoints: [wide, compact],
    onChange(breakpoint) {
      app.compact = compact.matches;
      app.wide = wide.matches;
      if (breakpoint === wide && wide.matches && app.libraryOpen) setLibraryOpen(false, false);
    },
    fallback(previousFocus) {
      // The availability status moves between the detail pane and the All Items pane at 700: follow it.
      const status = ['availability-retry', 'availability-unavailable'].includes(previousFocus.id) && element(previousFocus.id);
      if (status) return status;
      const compactDetail = showingCompactDetail();
      if (previousFocus.id === 'library-open' || previousFocus.id === 'library-back'
          || element('library-pane').contains(previousFocus)) {
        if (wide.matches) return element('library-title');
        if (!compactDetail) return element('library-open');
      }
      return element(compactDetail || previousFocus.id === 'detail-back' ? 'detail-title' : 'items-title');
    },
  });
  // Closing the window forgets a shown password (decision 004).
  const leave = () => forget();
  document.addEventListener('keydown', answerEscape);
  window.addEventListener('pagehide', leave);
  void check();
  return () => {
    stopObserving();
    document.removeEventListener('keydown', answerEscape);
    window.removeEventListener('pagehide', leave);
  };
}
