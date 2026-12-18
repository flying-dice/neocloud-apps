// The Agents window's state, its requests and where focus goes. The panes render from `app`.
import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';
import { byName, pending, validate } from './agent.js';

const compact = matchMedia('(width < 700px)');
// Framework7 animates its sheet and alerts unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * `registry` is the provider's answer: the agents, each kind's provider ({ supported, reason }) and, from a provider
 * that offers chat (NEOC-618), its chats. Without that capability the window keeps the registry and says why chat is
 * unavailable. `open` is what the detail shows: an agent ({ agent }) or a chat ({ chat }).
 * The transient controls: `info` and `editor` are what the sheet shows, `popup` the mounted Framework7 Popup that shows
 * them ({ key, open }; Sheet.svelte), which closes once neither is set. `confirm` is the open Discard or Remove alert.
 */
export const app = $state({
  registry: null, loading: false, loadError: '', failed: false,
  open: null, showDetail: false, compact: compact.matches,
  chat: null, chatError: '', drafts: {}, composerError: '', sending: false, effort: 'Medium',
  info: null, editor: null, confirm: null, popup: null, announcement: '',
});

const element = id => document.getElementById(id);
const visible = control => control?.isConnected
  && (control.checkVisibility ? control.checkVisibility({ visibilityProperty: true }) : control.getClientRects().length > 0);
/** Focuses the control if it is still shown; says whether it did. */
const focusIfVisible = control => {
  if (!visible(control)) return false;
  control.focus({ preventScroll: true });
  return true;
};
const focus = async id => { await tick(); element(id)?.focus({ preventScroll: true }); };
const escapeHtml = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
let popupKey = 0;
// Focus goes back once Svelte has made the window behind the sheet or alert live again (App.svelte).
const afterSheet = restore => void tick().then(restore);
const rowButton = id => element('agent-' + id);

/** How hard the agent works on the next message, chosen beside the message field and sent with it. */
export const EFFORTS = ['Low', 'Medium', 'High'];
export const chooseEffort = effort => { app.effort = effort; };

export const agents = () => app.registry?.agents ?? [];
export const agentById = id => agents().find(agent => agent.id === id);
export const chats = () => app.registry?.chats ?? [];
export const chatAgent = chat => agentById(chat?.agent);
/** Chat with an agent needs its kind's provider to offer it, and a provider that lists chats (NEOC-618). */
export const canChat = agent => !!agent && app.registry?.providers?.[agent.kind]?.supported === true && Array.isArray(app.registry?.chats);
export const openAgent = () => (app.open?.agent ? agentById(app.open.agent) : chatAgent(app.chat));
export const working = () => !!app.chat?.working || app.sending;
export const draftKey = () => (app.open?.chat ? 'c' + app.open.chat : app.open?.agent ? 'a' + app.open.agent : '');
export const draft = () => app.drafts[draftKey()] ?? '';
export const setDraft = text => { app.drafts[draftKey()] = text; app.composerError = ''; };

async function api(path, options = {}) {
  const headers = new Headers();
  if (options.method && options.method !== 'GET') headers.set('X-Agents-Request', options.write || 'registry');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method: options.method, body: options.body, signal: options.signal, headers, cache: 'no-store', redirect: 'error',
  });
  if (options.stream && response.ok) return response;
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status });
  return data;
}

// ---- The registry (story 020) ----

/** Pictures live in the app's KV, apart from the registry: attach each to its agent. A failed read leaves the glyphs. */
async function attachPictures() {
  try {
    const stored = new Map((await api('pictures')).map(entry => [Number(entry.key.slice('picture/'.length)), entry.value]));
    for (const agent of app.registry.agents) agent.picture = stored.get(agent.id) || '';
  } catch { /* pictures are optional */ }
}

export async function load() {
  if (app.loading) return;
  const retrying = document.activeElement === element('agents-retry');
  app.loading = true;
  app.loadError = '';
  try {
    app.registry = await api('agents');
    await attachPictures();
    app.failed = false;
    if (app.open?.agent && !agentById(app.open.agent)) closeDetail();
    if (retrying) void focus('agents-add');
  } catch (error) {
    app.failed = true;
    app.loadError = error.status === 503 ? error.message : 'Could not load the registry. Try again.';
  } finally {
    app.loading = false;
  }
}

// ---- Navigation and focus (stories 001, 009) ----

function closeDetail() {
  stopReading();
  app.open = null;
  app.chat = null;
  app.showDetail = false;
}

/** A tap on an agent opens a blank chat with it, or says why chat is unavailable (decision 011). */
export function chooseAgent(id) {
  stopReading();
  app.open = { agent: id };
  app.chat = null;
  app.chatError = '';
  app.composerError = '';
  app.showDetail = true;
  if (compact.matches) void focus('detail-title');
}

export async function chooseChat(id) {
  stopReading();
  app.open = { chat: id };
  app.chat = null;
  app.chatError = '';
  app.composerError = '';
  app.showDetail = true;
  if (compact.matches) void focus('detail-title');
  try {
    const chat = await api('chats/' + id);
    if (app.open?.chat === id) app.chat = chat;
  } catch {
    if (app.open?.chat === id) app.chatError = 'This chat didn’t load. Choose it again to retry.';
  }
}

export function showList() {
  const agent = app.open?.agent;
  const chat = app.open?.chat;
  app.showDetail = false;
  void focus(agent ? 'agent-' + agent : chat ? 'chat-' + chat : 'agents-add');
}

// ---- Chat (stories 009-012), live with a capable provider ----

let reading;

function stopReading() {
  reading?.abort();
  reading = undefined;
  app.sending = false;
}

/** Applies a provider update: chat metadata, an item (new or replacing one with its id), text for an item, or the state. */
function apply(update, chatId) {
  if (update.chat) {
    const known = chats().filter(chat => chat.id !== update.chat.id);
    app.registry.chats = [{ ...update.chat }, ...known];
    if (!app.chat || app.chat.id !== update.chat.id) {
      app.chat = { ...update.chat, items: app.chat?.items ?? [], working: true };
      app.open = { chat: update.chat.id };
    }
    return;
  }
  const chat = app.chat;
  if (!chat || chat.id !== chatId) return;
  if (update.item) {
    const index = chat.items.findIndex(item => item.id === update.item.id);
    if (index < 0) chat.items.push(update.item);
    else chat.items[index] = update.item;
    if (update.item.kind === 'permission' && !update.item.chosen) app.announcement = 'Permission request: ' + update.item.title;
  }
  if (update.text) {
    const item = chat.items.find(entry => entry.id === update.text.id);
    if (item) item.text += update.text.delta;
  }
  if ('working' in update) chat.working = update.working;
}

/** Reads a provider's stream of updates (newline-delimited JSON) until the turn ends or waits for an answer. */
async function follow(path, body, chatId) {
  stopReading();
  const controller = new AbortController();
  reading = controller;
  app.sending = true;
  let id = chatId;
  try {
    const response = await api(path, { method: 'POST', write: 'chat', body: JSON.stringify(body), signal: controller.signal, stream: true });
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const update = JSON.parse(line);
        if (update.chat) id = update.chat.id;
        apply(update, id);
        app.sending = false;
      }
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    app.composerError = error.status ? error.message : 'The agent didn’t answer. Send your message again to retry.';
    if (app.chat?.id === id) app.chat.working = false;
  } finally {
    if (reading === controller) {
      reading = undefined;
      app.sending = false;
    }
  }
}

/** Sends the composer's text: a blank chat is created by its first message (decision 003). */
export async function send() {
  const agent = openAgent();
  if (!canChat(agent) || working()) return;
  const text = draft().trim();
  if (!text) {
    setDraft('');
    app.composerError = 'Write something first.';
    return;
  }
  const key = draftKey();
  app.drafts[key] = '';
  app.composerError = '';
  if (app.open?.chat && app.chat) {
    app.chat.working = true;
    await follow(`chats/${app.chat.id}/messages`, { text, effort: app.effort }, app.chat.id);
  } else {
    await follow('chats', { agent: agent.id, text, effort: app.effort });
  }
}

/** Answers a permission request with one of the agent's options (story 011). */
export async function answer(request, option) {
  if (!app.chat || request.chosen) return;
  const id = app.chat.id;
  await follow(`chats/${id}/permissions/${encodeURIComponent(request.id)}`, { option: option.id }, id);
}

/** Stop asks the agent to stop: what it said stays, a waiting request is marked stopped (story 012). */
export async function stop() {
  const chat = app.chat;
  if (!chat || !working()) return;
  stopReading();
  try {
    const answer = await api(`chats/${chat.id}/cancel`, { method: 'POST', write: 'chat' });
    if (app.chat?.id === chat.id) app.chat = answer.chat;
    void focus('agents-send');
  } catch {
    app.composerError = 'The agent didn’t stop. Try again.';
  }
}

export const waiting = () => !!app.chat && pending(app.chat.items);

// ---- Information and the registration editor (stories 002, 003, 006-008, 020) ----

/** The sheet shows Info or the editor: a popup asked for while the last one closes is mounted afresh once it has. */
function showSheet() {
  app.popup ??= { key: ++popupKey, open: false };
}

/** The popup has closed: it is unmounted, or mounted afresh if Info or the editor was asked for while it closed. */
export function forgetPopup(key) {
  if (app.popup?.key !== key) return;
  app.popup = app.info || app.editor ? { key: ++popupKey, open: false } : null;
}

export function showInfo(id, trigger) {
  dismissConfirm();
  app.editor = null;
  app.info = { id, trigger };
  showSheet();
}

export function closeInfo() {
  const trigger = app.info?.trigger;
  app.info = null;
  afterSheet(() => focusIfVisible(trigger));
}

export function chooseType(origin) {
  dismissConfirm();
  app.info = null;
  app.editor = { step: 'type', origin };
  showSheet();
}

export function editAgent(agent, origin) {
  const fields = agent ? { name: agent.name, endpoint: agent.endpoint, folder: agent.folder, picture: agent.picture || '' }
    : { name: '', endpoint: '', folder: '/', picture: '' };
  app.editor = {
    step: 'form', id: agent?.id, origin: origin ?? app.editor?.origin, fields: { ...fields }, initial: fields,
    error: '', pending: false,
  };
  showSheet();
}

export const editorErrors = () => (app.editor?.step === 'form' ? validate(app.editor.fields, app.editor.initial.endpoint) : {});
export const canSave = () => {
  const editor = app.editor;
  return editor?.step === 'form' && !editor.pending && !!editor.fields.name.trim() && !!editor.fields.endpoint.trim()
    && !Object.keys(editorErrors()).length;
};
const dirty = () => {
  const editor = app.editor;
  return editor?.step === 'form' && Object.keys(editor.fields).some(key => editor.fields[key] !== editor.initial[key]);
};

export function closeEditor(target) {
  const origin = app.editor?.origin;
  app.editor = null;
  afterSheet(() => focusIfVisible(target) || focusIfVisible(origin) || focusIfVisible(element('agents-add')));
}

/** Cancel closes a clean editor and asks before discarding changes (story 008). */
export function cancelEditor(trigger) {
  if (!app.editor || app.editor.pending || app.confirm) return;
  if (dirty()) openConfirm({ kind: 'discard', trigger });
  else closeEditor();
}

export function askRemove(trigger) {
  if (!app.editor || app.confirm) return;
  openConfirm({ kind: 'remove', trigger, agent: agentById(app.editor.id) });
}

// ---- The Discard and Remove alerts: Framework7 Dialogs (story 008, decision 008) ----

let openAlert = null;

/** Closes the open alert at once, without its transition, so a sheet or Escape that replaces it gets no late callback. */
function dismissConfirm() {
  openAlert?.dismiss();
}

/** The prototype's alert: its question, what it means, the safe choice first and the destructive one in red. Focus
 *  starts on the safe choice; closing returns it to the control that asked. Escape asks without a trigger, so the
 *  control focused when the alert opens stands in, then the editor's heading if that control has gone. */
function openConfirm(request) {
  dismissConfirm();
  const focused = document.activeElement;
  const trigger = request.trigger ?? (focused?.closest('.popup') ? focused : null);
  const discard = request.kind === 'discard';
  app.confirm = request;
  let closed = false;
  let chosen = false;
  const instance = f7.dialog.create({
    title: discard ? 'Discard changes?' : `Remove “${escapeHtml(request.agent?.name ?? '')}”?`,
    text: discard ? 'Your unsaved changes will be lost.' : 'This removes the remote registration from Agents.',
    // Stacked, as iOS stacks an alert's choices when they do not fit side by side ("Discard Changes" does not)
    cssClass: 'ag-alert', destroyOnClose: true, verticalButtons: true, animate: !reducedMotion.matches,
    buttons: [
      { text: discard ? 'Keep Editing' : 'Cancel' },
      { text: discard ? 'Discard Changes' : 'Remove Agent', strong: true, color: 'red', onClick: () => { chosen = true; } },
    ],
    on: {
      close() {
        closed = true;
        // A closing alert is no longer the one tests or the window address.
        for (const node of [dialog, keep, act]) delete node.dataset.testid;
        if (openAlert?.instance !== instance) return;
        // The current alert is this one, so the request it shows is too (app.confirm holds it as a state proxy).
        openAlert = null;
        app.confirm = null;
        if (chosen) void confirm(request);
        // Once the sheet behind the alert is no longer inert
        else afterSheet(() => focusIfVisible(trigger) || focusIfVisible(element('editor-title')));
      },
    },
  });
  const { dialog, keep, act } = describeAlert(instance.el);
  openAlert = { instance, dismiss: () => { if (!closed) instance.close(false); } };
  instance.open();
  keep.focus({ preventScroll: true });
}

/** Gives Framework7's dialog the alert's role, name, description and test IDs, and its choices a Tab stop. */
function describeAlert(dialog) {
  dialog.dataset.testid = 'agents-confirmation';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.querySelector('.dialog-title').id = 'confirmation-title';
  dialog.querySelector('.dialog-text').id = 'confirmation-copy';
  dialog.setAttribute('aria-labelledby', 'confirmation-title');
  dialog.setAttribute('aria-describedby', 'confirmation-copy');
  const [keep, act] = dialog.querySelectorAll('.dialog-button');
  keep.dataset.testid = 'agents-keep-editing';
  act.dataset.testid = 'agents-confirm-action';
  for (const button of [keep, act]) Object.assign(button, { type: 'button', tabIndex: 0 });
  return { dialog, keep, act };
}

/** Keep Editing or Cancel: the alert closes and focus goes back to the control that asked. */
export function closeConfirm() {
  if (openAlert) openAlert.instance.close(!reducedMotion.matches);
}

async function confirm(request) {
  if (request.kind === 'discard') closeEditor();
  else if (request.kind === 'remove') await write(true);
}

export async function write(remove = false) {
  const editor = app.editor;
  if (!editor || editor.pending || (!remove && !canSave())) return;
  editor.pending = true;
  editor.error = '';
  try {
    const saved = await api(editor.id ? 'agents/' + editor.id : 'agents', remove ? { method: 'DELETE' } : {
      method: editor.id ? 'PUT' : 'POST', body: JSON.stringify({ kind: 'remote', ...editor.fields }),
    });
    const entries = agents().filter(agent => agent.id !== editor.id);
    if (!remove) entries.push(saved);
    app.registry.agents = entries.sort(byName);
    if (remove && app.open?.agent === editor.id) closeDetail();
    app.announcement = remove ? 'Agent registration removed.' : 'Agent registration saved.';
    app.editor = null;
    afterSheet(() => (!remove && focusIfVisible(rowButton(saved.id)))
      || (app.showDetail && openAgent() && focusIfVisible(element('agents-detail-info'))) || focusIfVisible(element('agents-add')));
  } catch (failure) {
    editor.error = failure.status ? failure.message : remove
      ? 'The registry could not remove this registration. Try again.'
      : 'The registry could not save this registration. Try again.';
  } finally {
    editor.pending = false;
  }
}

// ---- Start ----

/**
 * Resizing across 700 changes the arrangement, not the state. A focused control that stays visible keeps focus; when it
 * disappears, focus moves to the detail title in the single-column layout, or to the open row beside the detail
 * (story 020).
 */
function followBreakpoint() {
  let lastFocus = null;
  const root = element('workspace');
  const remember = () => { if (root.contains(document.activeElement)) lastFocus = document.activeElement; };
  const forget = event => { if (!event.composedPath().includes(root)) lastFocus = null; };
  const fallback = previous => {
    if (compact.matches && app.showDetail) return element('detail-title');
    if (previous.id === 'agents-back' || element('detail-pane').contains(previous)) {
      return (app.open?.agent && rowButton(app.open.agent)) || (app.open?.chat && element('chat-' + app.open.chat)) || element('agents-add');
    }
    return element('agents-add');
  };
  let frame;
  const changed = () => {
    app.compact = compact.matches;
    cancelAnimationFrame(frame);
    // After Svelte and the browser have applied the new arrangement.
    frame = requestAnimationFrame(async () => {
      await tick();
      const previous = lastFocus;
      if (!previous || app.popup || app.confirm) return;
      focusIfVisible(previous) || focusIfVisible(fallback(previous));
    });
  };
  document.addEventListener('focusin', remember, true);
  document.addEventListener('pointerdown', forget, true);
  compact.addEventListener('change', changed);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('focusin', remember, true);
    document.removeEventListener('pointerdown', forget, true);
    compact.removeEventListener('change', changed);
  };
}

/** Keeps the composer above a software keyboard: the window ends where the visual viewport does. A pinch-zoomed page
 *  also has a smaller visual viewport, so the inset applies only at a scale of 1, where only a keyboard shrinks it. */
function followKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const update = () => {
    const zoomed = Math.abs(viewport.scale - 1) >= 0.01;
    const covered = zoomed ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    document.documentElement.style.setProperty('--ag-keyboard-inset', covered + 'px');
  };
  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
  update();
  return () => {
    viewport.removeEventListener('resize', update);
    viewport.removeEventListener('scroll', update);
  };
}

export function start() {
  const stopFollowing = followBreakpoint();
  const stopKeyboard = followKeyboard();
  const keys = event => {
    if (event.defaultPrevented) return;
    // Framework7 draws bar items and rows as links: Space presses them as it does a button.
    if (event.key === ' ' && event.target.matches?.('a[role="button"]')) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (event.key === 'Escape') {
      // The front-most transient control closes first: the alert, then the editor (which asks before discarding) or Info.
      if (openAlert) { event.preventDefault(); closeConfirm(); }
      else if (app.editor) { event.preventDefault(); cancelEditor(); }
      else if (app.info) { event.preventDefault(); closeInfo(); }
    }
  };
  document.addEventListener('keydown', keys);
  void load();
  return () => {
    stopFollowing();
    stopKeyboard();
    dismissConfirm();
    document.removeEventListener('keydown', keys);
    stopReading();
  };
}
