import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';
import {
  addresses, capabilities, complete, fieldIssue, hostnameList, isOn, plural, providerField, providerProblems, readable, sortSites,
} from './site.js';

const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
// Framework7 animates the sheet and the questions unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const apiURL = new URL('./api/', location.href);
const onNode = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);

export const app = $state({
  provider: '', server: null, sites: [], selected: null, query: '', searching: false, loaded: false,
  busy: false, problem: '', loadFailure: false, actionError: '', switching: null,
  section: 'sites', showDetail: false, primaryOpen: compact.matches, compact: compact.matches, wide: wide.matches,
  // The open Site actions menu ({ key, title, entries, target }); it leaves only once Framework7 reports it closed.
  menu: null,
  // The result of the last change, read out by the live region in App.svelte.
  announcement: '',
  // A question (Remove or Discard) is open: everything behind it is inert.
  asking: false,
});

/** The Add and Edit Site sheet (stories 004, 005). `open` is { key, opener, opened?, closing?, focusAfterClose? } while
    the sheet is in the page: from the moment it is asked for until Framework7 reports it closed, the window behind it
    is inert. It is `opened` once its opening transition has ended and `closing` from the start of its close
    transition. A save that ends before the sheet has gone sets `focusAfterClose` to the id that takes focus once it
    has, in place of `opener`. */
export const sheet = $state({
  editing: null, values: { name: '', folder: '', port: '', hostnames: '' }, issue: null, open: null,
});

let transientKey = 0;
/** The open sheet's Framework7 Popup (SiteSheet.svelte) and the open question's Framework7 Dialog. */
let sheetPopup = null;
let question = null;

const element = id => document.getElementById(id);
const byTest = id => document.querySelector(`[data-testid="${id}"]`);
const focus = async id => { await tick(); element(id)?.focus(); };

/** Can the control take focus: still in the page, drawn and visible (the closed sidebar overlay is hidden, not removed)?
    Safari before 17.4 has no checkVisibility. */
const focusable = control => control?.isConnected && (control.checkVisibility
  ? control.checkVisibility({ visibilityProperty: true })
  : control.getClientRects().length > 0 && getComputedStyle(control).visibility !== 'hidden');

/** Give focus back to the control that opened a menu, sheet or question, unless the person has already moved it: focus
    is still on the page, in the closed control, or in another Framework7 modal on its way out (the question that
    discarded the sheet). */
export function returnFocus(opener, transient) {
  const active = document.activeElement;
  const lost = !active || active === document.body || transient?.contains(active) || active.closest('.modal-out');
  if (focusable(opener) && lost) opener.focus({ preventScroll: true });
}

async function announce(text) {
  app.announcement = '';
  await tick();
  app.announcement = text;
}

export const offered = () => capabilities(app.server);
export const siteAddresses = site => addresses(site, app.server, onNode);
export const onLoopbackOnly = () => !onNode;
export const selectedSite = () => app.sites.find(site => site.id === app.selected);
/** The first read is on its way: nothing loaded yet and nothing wrong. */
export const loading = () => !app.loaded && !app.problem;
export const dockerLabel = () => 'Docker · ' + (typeof app.server?.docker === 'string' && app.server.docker ? app.server.docker : 'This machine');

export function visibleSites() {
  const query = app.query.trim().toLocaleLowerCase();
  return app.sites.filter(site => [site.name, site.folder, ...siteAddresses(site).map(address => address.text)]
    .some(value => value.toLocaleLowerCase().includes(query)));
}

/** The server's status (story 001): the label always says it; the tone only repeats it. */
export function status() {
  const served = app.sites.filter(site => site.served && isOn(site)).length;
  if (app.problem) return { label: app.loadFailure ? 'Pages Didn’t Load' : 'Hosting unavailable', tone: 'orange' };
  if (!app.provider) return { label: 'Loading Pages', tone: 'gray' };
  if (app.busy) return { label: 'Working…', tone: 'gray' };
  if (served) return { label: 'Serving ' + plural(served, 'site'), tone: 'green' };
  return { label: app.sites.length ? 'Nothing to serve' : 'No sites yet', tone: 'orange' };
}

/** Where the status card sits: the sidebar's foot when the sidebar shows, else the top of the pane in view. */
export function statusPlace() {
  if (app.wide || app.primaryOpen) return 'sidebar';
  return app.compact && app.showDetail && app.section === 'sites' ? 'detail' : 'list';
}

async function request(path, options = {}) {
  const headers = new Headers();
  if (path !== 'health') path = `workspace/${path}`;
  if (options.method) headers.set('X-Workspace-Request', '1');
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL(path, apiURL), { ...options, headers, cache: 'no-store' });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) throw new Error(payload?.error ?? 'Pages could not complete the request.');
  return payload;
}

let readings = 0;

/** Read health and the site list. A failed refresh keeps the last known sites (story 015, decision 012).
    A quiet read (the routine refresh when the window comes back) leaves every control enabled and in the Tab order:
    it is dropped if an action or another read starts before it answers, and that one's read reconciles instead. */
export async function reload({ checkHealth = true, quiet = false } = {}) {
  const reading = ++readings;
  const current = () => reading === readings && (!quiet || (!app.busy && app.switching === null));
  if (!quiet) app.busy = true;
  try {
    let provider = app.provider;
    if (checkHealth) {
      const health = await request('health');
      provider = health.provider ?? 'not-configured';
    }
    const result = provider === 'reachable' ? await request('sites') : null;
    if (!current()) return;
    app.provider = provider;
    app.loadFailure = false;
    if (app.provider !== 'reachable') {
      app.problem = providerProblems[app.provider] ?? providerProblems.error;
    } else {
      if (!Array.isArray(result.sites) || !result.server) throw new Error('Pages received an unreadable site list.');
      app.problem = result.server.problem ?? '';
      if (!result.sites.every(readable)) throw new Error('Pages received an unreadable site.');
      if (result.sites.length || !app.problem) {
        app.server = result.server;
        app.sites = sortSites(result.sites);
        const selected = selectedSite();
        if (!selected) app.showDetail = false;
        app.selected = selected?.id ?? app.sites[0]?.id ?? null;
      }
      app.loaded = true;
    }
  } catch (error) {
    if (!current()) return;
    app.loadFailure = true;
    app.problem = error.message || 'The node did not answer.';
  } finally {
    if (!quiet && reading === readings) app.busy = false;
  }
}

export function choose(id) {
  if (id !== app.selected) app.actionError = '';
  app.selected = id;
  app.showDetail = true;
  void focus('detail-title');
}

export function showList() {
  app.showDetail = false;
  void tick().then(() => document.querySelector('[aria-current="true"][data-testid="open-site"]')?.focus()
    ?? element('row-' + app.selected)?.focus());
}

export function chooseSection(section) {
  app.section = section;
  app.showDetail = false;
  setPrimaryOpen(false);
  void focus(section + '-title');
}

function sidebarReturnTarget() {
  return app.compact && app.showDetail ? element('detail-title') || byTest('back-to-sites') : element('sidebar-toggle');
}

export function setPrimaryOpen(open, moveFocus = false) {
  app.primaryOpen = open && !app.wide;
  if (!moveFocus) return;
  void tick().then(() => (app.primaryOpen ? byTest('nav-' + app.section) : sidebarReturnTarget())?.focus());
}

export function search(text) {
  // A filter typed on a phone must stay visible when the wide bar takes over.
  if (!app.wide && text) app.searching = true;
  app.query = text;
  if (!visibleSites().some(site => site.id === app.selected)) {
    app.selected = null;
    app.showDetail = false;
  }
}

export function toggleSearch() {
  app.searching = !app.searching;
  if (app.searching) void tick().then(() => document.querySelector('[data-testid="site-search"] input')?.focus());
  else if (app.query) search('');
}

/** Turn a site on or off (story 006). A refusal puts the switch back and says why. */
export async function setOn(site, on, control) {
  app.switching = site.id;
  app.actionError = '';
  try {
    await request(`sites/${site.id}`, { method: 'PATCH', body: JSON.stringify({ enabled: on }) });
    await reload({ checkHealth: false });
  } catch (error) {
    if (control) control.checked = !on;
    app.selected = site.id;
    app.actionError = error.message;
  } finally {
    app.switching = null;
  }
}

const blank = () => ({ name: '', folder: '', port: '', hostnames: '' });

export const sheetCheck = () => fieldIssue(sheet.values, offered());
export const sheetReady = () => !app.busy && !sheetCheck() && complete(sheet.values, offered());

const valuesOf = site => site ? { name: site.name, folder: site.folder, port: site.port ? String(site.port) : '',
  hostnames: (site.hostnames ?? []).join(', ') } : blank();

/** Open the sheet for a new site, or for `site`, from `opener`, which gets focus back when the sheet closes. */
export function openSheet(opener, site = null) {
  if (sheet.open) return;
  sheet.editing = site?.id ?? null;
  sheet.values = valuesOf(site);
  sheet.issue = null;
  sheet.open = { key: ++transientKey, opener };
}

/** SiteSheet.svelte hands over its Popup while it is in the page. */
export function registerSheet(popup) {
  sheetPopup = popup;
}

export function sheetOpened(key) {
  if (sheet.open?.key === key) sheet.open.opened = true;
}

export function sheetClosing(key) {
  if (sheet.open?.key === key) sheet.open.closing = true;
}

/** The sheet has closed and leaves the page. Once the window behind is no longer inert, focus goes to the saved site's
    title, if the save asked for it, or back to the control that opened the sheet. */
export async function sheetClosed(key, popup) {
  if (sheet.open?.key !== key) return;
  const { opener, focusAfterClose } = sheet.open;
  sheetPopup = null;
  sheet.open = null;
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

const changed = () => {
  const site = sheet.editing === null ? null : app.sites.find(item => item.id === sheet.editing);
  const before = valuesOf(site);
  return Object.keys(before).some(key => sheet.values[key] !== before[key]);
};

/** Cancel: typed values ask once before they are lost (story 008). */
export function cancelSheet() {
  if (app.busy || !sheet.open || sheet.open.closing || question) return;
  if (changed()) {
    ask('discard', byTest('cancel-site'), 'You have unsaved changes.', sheet.editing === null
      ? 'Discard what you entered for this site?' : 'Discard your changes to this site?', 'Keep Editing', 'Discard Changes');
  } else {
    closeSheet();
  }
}

/** Add or save: the new or changed site opens; a refusal stays in the sheet under its field (decision 011). */
export async function saveSheet() {
  if (!sheetReady() || !sheet.open || sheet.open.closing) return;
  const { name, folder, port, hostnames } = $state.snapshot(sheet.values);
  const body = { name: name.trim(), folder: folder.trim(), port: port ? Number(port) : null };
  if (offered().has('hostnames')) body.hostnames = hostnameList(hostnames);
  else body.port = Number(port);
  const { editing } = sheet;
  const { key } = sheet.open;
  app.busy = true;
  try {
    const result = await request(editing === null ? 'sites' : `sites/${editing}`,
      { method: editing === null ? 'POST' : 'PATCH', body: JSON.stringify(body) });
    const id = editing ?? result.id;
    app.selected = id;
    app.query = '';
    app.searching = false;
    // The new or changed site takes focus, not the control that opened the sheet. The window behind stays inert
    // until the sheet's close transition ends, so a sheet still closing moves focus once it has gone.
    if (sheet.open?.key === key) sheet.open.opener = null;
    closeSheet();
    app.busy = false;
    await reload({ checkHealth: false });
    if (app.sites.some(site => site.id === id)) {
      app.showDetail = true;
      if (sheet.open?.key === key) sheet.open.focusAfterClose = 'detail-title';
      else void focus('detail-title');
    }
    void announce(`${body.name} was ${editing === null ? 'added' : 'saved'}.`);
  } catch (error) {
    sheet.issue = [providerField(error.message), error.message];
  } finally {
    app.busy = false;
  }
}

const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** A question in a Framework7 Dialog, as the prototype's alert: the safe choice first, and focused, then the action in
    red. Escape, or a choice, closes it; `answer` runs once it is answered. */
export function ask(action, invoker, title, message, cancel, proceed) {
  if (question) return;
  let confirmed = false;
  const dialog = f7.dialog.create({
    title: escapeHtml(title), text: escapeHtml(message), cssClass: 'pg-question', destroyOnClose: true,
    animate: !reducedMotion.matches,
    buttons: [{ text: escapeHtml(cancel) }, { text: escapeHtml(proceed), strong: true, color: 'red', onClick: () => { confirmed = true; } }],
    on: {
      close() {
        question = null;
        app.asking = false;
        // The safe choice gives focus back to the control that asked, once the window behind is no longer inert.
        if (!confirmed) void tick().then(() => returnFocus(invoker, dialog.el));
        void answer(action, confirmed);
      },
    },
  });
  const cancelButton = describeQuestion(dialog.el);
  question = { dialog, dismiss: () => dialog.close(!reducedMotion.matches) };
  app.asking = true;
  dialog.open();
  cancelButton.focus();
}

/** Framework7 draws a dialog without its alert-dialog semantics: name it by its title and question, and give it and its
    two buttons their test IDs. Returns the safe choice's button. */
function describeQuestion(element) {
  const [cancelButton, proceedButton] = element.querySelectorAll('.dialog-button');
  element.dataset.testid = 'confirmation';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-modal', 'true');
  element.querySelector('.dialog-title').id = 'confirm-title';
  element.querySelector('.dialog-text').id = 'confirm-copy';
  element.setAttribute('aria-labelledby', 'confirm-title');
  element.setAttribute('aria-describedby', 'confirm-copy');
  for (const button of [cancelButton, proceedButton]) button.type = 'button';
  cancelButton.dataset.testid = 'cancel-confirmation';
  proceedButton.dataset.testid = 'confirm-action';
  return cancelButton;
}

export function askToRemove() {
  const site = selectedSite();
  if (site) ask('remove', byTest('site-actions'), `Remove ${site.name}?`,
    'The site is no longer served. Its folder is not touched.', 'Cancel', 'Remove');
}

/** The answer to a question: Discard closes the sheet; Remove takes the site away (story 007). */
async function answer(action, confirmed) {
  if (!confirmed) return;
  if (action === 'discard') {
    closeSheet();
    return;
  }
  const site = selectedSite();
  if (!site || app.busy) return;
  app.busy = true;
  try {
    await request(`sites/${site.id}`, { method: 'DELETE' });
    app.sites = app.sites.filter(item => item.id !== site.id);
    app.selected = null;
    app.showDetail = false;
    app.busy = false;
    await reload({ checkHealth: false });
    void focus('sites-title');
    void announce(`${site.name} was removed.`);
  } catch (error) {
    app.problem = error.message;
  } finally {
    app.busy = false;
  }
}

/** A menu of `entries` ({ label, glyph?, danger?, run }) opened from `target`; a second menu replaces the first. */
export function openMenu(title, entries, target) {
  app.menu = { key: ++transientKey, title, entries, target };
}

export function forgetMenu(key) {
  if (app.menu?.key === key) app.menu = null;
}

/** Where focus goes when a breakpoint change hides the focused control: the title of the pane showing the same place. */
function fallbackFocus(previous) {
  // The trigger may be gone (beside the docked sidebar it is not drawn): match it by its id, not the element.
  if (['sidebar-toggle', 'sidebar-close', 'sidebar-title'].includes(previous?.id) || byTest('pages-sidebar')?.contains(previous)) {
    return app.wide ? byTest('pages-sidebar-title') : sidebarReturnTarget();
  }
  if (previous?.id === 'back-to-sites' || (app.compact && app.showDetail)) {
    return element('detail-title') || byTest('back-to-sites');
  }
  return element(app.section + '-title');
}

export function start() {
  const subscriptions = new AbortController();
  const { signal } = subscriptions;
  let lastFocus = null;
  document.addEventListener('focusin', event => { lastFocus = event.target; }, { signal });
  // A breakpoint change can hide the focused control (a Back button, the sidebar toggle). The menu's place belongs to the
  // layout it opened in, so an open menu closes.
  async function breakpointChanged(event) {
    const previous = lastFocus;
    app.compact = compact.matches;
    app.wide = wide.matches;
    if (event.media === wide.media && app.wide) setPrimaryOpen(false);
    f7?.popover.close('.pg-menu.modal-in', false);
    await tick();
    const active = document.activeElement;
    if (!previous || (active && active !== document.body && active !== previous) || focusable(previous)) return;
    fallbackFocus(previous)?.focus();
  }
  for (const query of [wide, compact]) query.addEventListener('change', breakpointChanged, { signal });
  // Escape answers the open question with its safe choice, then cancels the sheet, then closes the sidebar overlay. The
  // menu handles its own Escape.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || app.menu) return;
    if (question) {
      event.preventDefault();
      question.dismiss();
    } else if (sheet.open) {
      event.preventDefault();
      cancelSheet();
    } else if (app.primaryOpen && !app.compact) {
      setPrimaryOpen(false, true);
    }
  }, { signal });
  // A software keyboard shortens the window: keep the field being typed in above it.
  window.addEventListener('resize', () => {
    const field = document.activeElement;
    if (field?.matches('input')) field.scrollIntoView({ block: 'nearest' });
  }, { signal });
  // Routine refresh happens without a control (story 002; the card draws no Refresh): the list is read again, quietly,
  // whenever the window comes back into view or focus, so Tab moving out of the page and back passes no disabled control.
  // A failed refresh keeps the sites and offers Try Again (story 015).
  const refresh = () => {
    if (document.visibilityState === 'visible' && app.loaded && !app.busy && app.switching === null) void reload({ quiet: true });
  };
  window.addEventListener('focus', refresh, { signal });
  document.addEventListener('visibilitychange', refresh, { signal });
  void reload();
  return () => subscriptions.abort();
}
