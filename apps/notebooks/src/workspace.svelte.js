import MarkdownIt from 'markdown-it';
import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';

const md = new MarkdownIt({ html: false, linkify: true, breaks: true });
const findElement = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');
// Framework7 animates its dialogs, toasts and Go to Note unless the reader asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const initialNote = Number(params.get('note')) || null;
export const state = $state({
  notebooks: [], notebook: Number(params.get('notebook')) || 0,
  notes: [], note: initialNote, showNote: initialNote !== null,
  mode: 'Read', filter: '', search: '', error: '', draft: '', conflict: null, savingError: false,
  ready: false, searchVisible: false, compact: compact.matches, wide: wide.matches, libraryOpen: compact.matches && initialNote === null, saveStatus: 'Saved',
  // The open transient control: a menu ({ key, title, entries, target }) or Go to Note ({ key, opener, closing?,
  // reopen? }). Go to Note is `closing` from the start of its close transition until Framework7 reports it closed; asked
  // for again in that time, it is marked `reopen` and opens afresh once closed.
  menu: null, goto: null,
});
const marks = { loading: 'Saving…', saved: 'Saved', conflict: 'Changed elsewhere' };
let pendingSave;
let saveRequest;
const fold = string => String(string).trim().toLocaleLowerCase();
const tagPattern = /(?<![\p{L}\p{N}#/])#([\p{L}\p{N}_/-]+)/gu;
const isTag = name => !/^\d+$/.test(name);
function tagsIn(text) {
  return [...text.matchAll(tagPattern)].filter(match => isTag(match[1]));
}
const withoutTags = text => text.replace(tagPattern, (tag, name) => isTag(name) ? '' : tag);
const esc = string => String(string ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const current = () => state.notes.find(note => note.id === state.note);
const notebook = () => state.notebooks.find(item => item.id === state.notebook);

function tokenizeWiki(state, silent) {
  if (state.src.slice(state.pos, state.pos + 2) !== '[[') return false;
  const close = state.src.indexOf(']]', state.pos + 2);
  if (close < 0 || close >= state.posMax) return false;
  const raw = state.src.slice(state.pos + 2, close);
  const [left, shown] = raw.split('|');
  const target = left.split('#')[0].trim();
  if (!target) return false;
  if (!silent) {
    const token = state.push('wikilink', 'a', 0);
    token.meta = { target, label: shown || left };
  }
  state.pos = close + 2;
  return true;
}

const highlightPattern = /==(?=[^\s=])((?:\\[^\r\n]|[^=\r\n\\]|=(?!=))+?)==(?!=)/y;
md.inline.ruler.after('backticks', 'notebook_highlight', (state, silent) => {
  if (!state.src.startsWith('==', state.pos) || state.src[state.pos - 1] === '=') return false;
  highlightPattern.lastIndex = state.pos;
  const match = highlightPattern.exec(state.src);
  if (!match || /\s$/.test(match[1])) return false;
  const end = state.pos + match[0].length;
  if (end > state.posMax) return false;
  if (!silent) {
    const limit = state.posMax;
    state.pos += 2;
    state.posMax = end - 2;
    state.push('mark_open', 'mark', 1);
    state.md.inline.tokenize(state);
    state.push('mark_close', 'mark', -1);
    state.posMax = limit;
  }
  state.pos = end;
  return true;
});

md.inline.ruler.after('backticks', 'wikilink', tokenizeWiki);
md.renderer.rules.wikilink = (tokens, index) => {
  const { label, target } = tokens[index].meta;
  return `<a href="#note" class="link ${state.notes.some(note => fold(note.title) === fold(target)) ? '' : 'missing-link'}"
     data-action="follow" data-title="${esc(target)}">${esc(label)}</a>`;
};
const nativeLink = md.renderer.rules.link_open || ((tokens, index, options, _, renderer) => renderer.renderToken(tokens, index, options));
md.renderer.rules.link_open = (tokens, index, options, environment, renderer) => {
  tokens[index].attrSet('target', '_blank');
  tokens[index].attrSet('rel', 'noopener noreferrer');
  return nativeLink(tokens, index, options, environment, renderer);
};

md.core.ruler.after('text_join', 'notebook_tags', state => {
  for (const block of state.tokens) {
    if (block.type !== 'inline') continue;
    let inLink = false;
    block.children = block.children.flatMap(token => {
      if (token.type === 'link_open') inLink = true;
      if (token.type === 'link_close') inLink = false;
      if (inLink || token.type !== 'text') return [token];

      const matches = tagsIn(token.content).filter(match => state.env.tags.has(fold(match[1])));
      if (!matches.length) return [token];
      const parts = [];
      let offset = 0;
      const append = (type, content) => {
        if (!content) return;
        const part = new state.Token(type, '', 0);
        part.content = content;
        part.level = token.level;
        parts.push(part);
      };
      for (const match of matches) {
        append('text', token.content.slice(offset, match.index));
        append('notebook_tag', match[0]);
        offset = match.index + match[0].length;
      }
      append('text', token.content.slice(offset));
      return parts;
    });
  }
});
md.renderer.rules.notebook_tag = (tokens, index) => {
  const tag = tokens[index].content;
  return `<a href="#tag" data-action="filter" data-value="${esc(fold(tag))}" data-testid="inline-tag">${esc(tag)}</a>`;
};

function proseLines(body) {
  const lines = [];
  let fence = '';
  for (const line of body.split('\n')) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (fence[0] === marker[0] && marker.length >= fence.length) fence = '';
      continue;
    }
    if (!fence) lines.push(line);
  }
  return lines;
}

function metadata(body) {
  const source = proseLines(body).map(line => line.replace(/(`+)(.*?)\1/g, '')).join('\n').replace(/https?:\/\/\S+/gi, '');
  const links = Array.from(source.matchAll(/\[\[([^#|\]]+)(?:[#|][^\]]*)?\]\]/g), match => match[1].trim());
  const withoutLinks = source.replace(/\[\[[^\]]*\]\]/g, '');
  const tags = tagsIn(withoutLinks).map(match => fold(match[1]));
  return { links: [...new Set(links)], tags: [...new Set(tags)].sort() };
}
export function relatedNotes(note) {
  const links = new Set(metadata(note.body).links.map(fold));
  return state.notes.filter(candidate => candidate.id !== note.id && links.has(fold(candidate.title)));
}

// A line as the card's rows read it: tags only in the row's meta line, links by their shown text.
function readable(line) {
  return line.split(/(\[\[[^\]]*\]\]|`[^`]*`)/)
    .map((part, index) => index % 2 ? part : withoutTags(part))
    .join('')
    .replace(/\[\[([^#|\]]+)(?:#[^|\]]*)?(?:\|([^\]]+))?\]\]/g, (_, title, label) => label || title)
    .replace(/\s+([.,;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

function backlinkExcerpt(candidate, target) {
  const line = proseLines(candidate.body).find(line =>
    metadata(line).links.some(title => fold(title) === fold(target)));
  return line && readable(line);
}

// The list preview: the first sentence of the first line that is not a heading (the card's "A checklist for the small,
// quiet release."), without list marks, emphasis or tags.
function short(body) {
  const lines = proseLines(body).map(line => line.trim()).filter(Boolean);
  const line = (lines.find(line => !/^#{1,6}\s/.test(line)) || lines[0] || '')
    .replace(/^#{1,6}\s+|^(?:[-+*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?|^>\s*/, '');
  const text = readable(line).replace(/[*_~`]|==/g, '');
  return (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).slice(0, 160);
}
export function searchExcerpt(note, query) {
  const term = fold(query);
  if (!term) return short(note.body);
  if (fold(note.title).includes(term)) return short(note.body);
  const line = note.body.split('\n').find(text => fold(text).includes(term));
  return line?.trim().slice(0, 160) || short(note.body);
}
function timestamp(time, detail = false) {
  const date = new Date(time);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    const hours = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return detail ? `Today at ${hours}` : hours;
  }
  const previous = new Date(now);
  previous.setDate(now.getDate() - 1);
  if (date.toDateString() === previous.toDateString()) return 'Yesterday';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}
function localDate() {
  const now = new Date();
  const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return parts.map(part => String(part).padStart(2, '0')).join('-');
}
async function api(path, method = 'GET', data) {
  const response = await fetch(`api/${path}`, {
    method, body: data === undefined ? undefined : JSON.stringify(data),
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Notebooks did not answer.'), { status: response.status });
  return result;
}
function error(failure) {
  state.error = failure.message || String(failure);
}
// A Framework7 toast, announced as a status.
function toast(message) {
  f7?.toast.create({
    text: esc(message), closeTimeout: 2300, destroyOnClose: true, cssClass: 'nb-toast',
    on: { open(instance) { instance.el.setAttribute('role', 'status'); instance.el.dataset.testid = 'toast'; } },
  }).open(!reducedMotion.matches);
}

async function showLibrary(open, focus = true) {
  state.libraryOpen = open && !wide.matches;
  if (focus) {
    await tick();
    const target = state.libraryOpen
      ? (findElement('#library-back') ? '#library-back' : '#library-title')
      : (compact.matches ? '#sidebar-toggle-compact' : '#sidebar-toggle');
    findElement(target)?.focus();
  }
}
function syncRow(note) {
  const index = state.notes.findIndex(old => old.id === note.id);
  if (index === -1) state.notes.push(note);
  else state.notes[index] = note;
}

let refreshing = false;
async function refresh({ quiet = false } = {}) {
  if (refreshing || saveRequest) return;
  refreshing = true;
  try {
    const before = current();
    const result = await api(`workspace?notebook=${state.notebook || ''}`);
    const changed = !state.ready || JSON.stringify(result) !== JSON.stringify({
      notebook: state.notebook, notebooks: state.notebooks, notes: state.notes,
    });
    state.ready = true;
    if (!quiet && !state.savingError && !state.conflict) state.error = '';
    if (!changed) return;
    Object.assign(state, result);
    const latest = current();
    const unsaved = before && state.mode === 'Write' && state.draft !== before.body;
    if (unsaved && (!latest || latest.revision !== before.revision)) {
      state.conflict = latest || 'deleted';
      clearTimeout(pendingSave);
    } else if (latest && before && latest.revision !== before.revision) {
      state.draft = latest.body;
    } else if (!latest && state.note) {
      state.note = null;
      state.showNote = false;
      if (before) toast(`“${before.title}” no longer exists.`);
    }
    if (latest && !before && state.mode === 'Write') state.draft = latest.body;
    if (state.filter.startsWith('#') && !state.notes.some(item => metadata(item.body).tags.includes(state.filter.slice(1)))) state.filter = '';
  } catch (failure) {
    if (!quiet) error(failure);
  } finally {
    refreshing = false;
  }
}

function sortedNotes() {
  return [...state.notes].sort((a, b) => Number(b.bookmarked) - Number(a.bookmarked) || b.updated.localeCompare(a.updated));
}
function filtered() {
  const query = fold(state.search);
  let notes = sortedNotes().filter(note => {
    if (state.filter === 'bookmarks') return note.bookmarked;
    if (state.filter.startsWith('#')) return metadata(note.body).tags.includes(state.filter.slice(1));
    return true;
  });
  if (query) {
    notes = notes.filter(note => fold(note.title).includes(query) || fold(note.body).includes(query))
      .sort((a, b) => Number(fold(b.title).includes(query)) - Number(fold(a.title).includes(query)))
      .slice(0, 50);
  }
  return notes;
}

function markStatus(text) {
  state.saveStatus = text;
}

// A closing paragraph of bare links and tags ("[[Navigation map]] #launch") says what Related and the chips already show,
// so Read leaves it to them, as on the card (decision 013). It stays when anything there would be lost: other text, a
// shown label or heading, a link to the note itself or to one not written yet, a word that is not a tag, or no other
// text in the note.
const bareLink = /\[\[([^[\]|#]+)\]\]/g;
function withoutClosingMetadata(body, note) {
  const blocks = md.parse(body, { tags: new Set() });
  const [open, inline, close] = blocks.slice(-3);
  // Block-level paragraph_open tokens always carry their source line range in map.
  const closingParagraph = blocks.length > 3 && open.type === 'paragraph_open' && open.level === 0
    && close.type === 'paragraph_close';
  if (!closingParagraph) return body;
  const related = new Set(relatedNotes(note).map(candidate => fold(candidate.title)));
  const links = [...inline.content.matchAll(bareLink)].map(([, title]) => fold(title));
  const onlyShownElsewhere = links.every(title => related.has(title))
    && !withoutTags(inline.content.replace(bareLink, ' ')).trim();
  if (!onlyShownElsewhere) return body;
  // Remove only the paragraph's own lines: reference definitions after it produce no tokens but must survive.
  const lines = body.split('\n');
  return [...lines.slice(0, open.map[0]), ...lines.slice(open.map[1])].join('\n');
}

function readBody(note, tags) {
  const withoutTitle = note.body.startsWith(`# ${note.title}\n`) ? note.body.slice(note.title.length + 3) : note.body;
  const body = withoutClosingMetadata(withoutTitle, note);
  const template = document.createElement('template');
  template.innerHTML = md.render(body, { tags: new Set(tags) });
  const available = [];
  let openFence = '';
  note.body.split('\n').forEach((line, index) => {
    const fence = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (!openFence) openFence = fence;
      else if (openFence[0] === fence[0] && fence.length >= openFence.length) openFence = '';
    } else if (!openFence) {
      const match = line.match(/^\s*(?:[-+*]|\d+[.)])\s+\[([ xX])\]\s+/);
      if (match) available.push([index, match[1] !== ' ']);
    }
  });
  for (const item of template.content.querySelectorAll('li')) {
    const slot = item.firstChild?.nodeType === Node.TEXT_NODE ? item.firstChild : item.querySelector('p')?.firstChild;
    if (!slot || slot.nodeType !== Node.TEXT_NODE || !/^\[[ xX]\]\s/.test(slot.textContent) || !available.length) continue;
    const [index, checked] = available.shift();
    slot.textContent = slot.textContent.replace(/^\[[ xX]\]\s+/, '');
    // Framework7's checkbox: its icon over the native box, which keeps the role, name and keyboard.
    const label = document.createElement('label');
    label.className = 'checkbox nb-task';
    const task = slot.parentNode === item
      ? [...item.childNodes].filter(node => !node.matches?.('ul, ol')).map(node => node.textContent).join('').trim()
      : slot.parentNode.textContent.trim();
    label.innerHTML = `<input type="checkbox" data-task="${index}" data-testid="markdown-task"
      aria-label="${checked ? 'Done' : 'Not done'}: ${esc(task)}" ${checked ? 'checked' : ''}><i class="icon-checkbox"></i>`;
    const content = document.createElement('span');
    content.className = 'markdown-task-text';
    const container = slot.parentNode;
    container.insertBefore(label, slot);
    container.insertBefore(content, slot);
    while (content.nextSibling && !content.nextSibling.matches?.('ul, ol, p, blockquote, pre, table')) {
      content.append(content.nextSibling);
    }
  }
  return template.innerHTML;
}

function graph() {
  const notes = [...state.notes].sort((a, b) => a.id - b.id);
  if (!notes.length) {
    return '<div class="nb-page"><h1 class="nb-note-title">Graph</h1><p>A note is a dot and a link is a line. Write and link two notes to get started.</p></div>';
  }
  const width = 1000;
  const height = 650;
  const byTitle = new Map(notes.map(note => [fold(note.title), note]));
  const positions = new Map();
  const graphPoints = notes.map((note, index) => {
    const ring = Math.floor(index / 12);
    const slots = Math.min(12, notes.length - ring * 12);
    const angle = (index % 12) * 2 * Math.PI / slots - Math.PI / 2 + ring * 0.3;
    const distance = notes.length === 1 ? 0 : Math.max(.24, 1 - ring * 0.2);
    const x = width / 2 + 358 * distance * Math.cos(angle);
    const y = height / 2 + 252 * distance * Math.sin(angle);
    positions.set(note.id, { x, y });
    return `<button type="button" class="graph-node ${note.id === state.note ? 'open-node' : ''}" data-testid="graph-node" data-action="note" data-id="${note.id}"
      aria-label="Open ${esc(note.title)}" aria-current="${note.id === state.note}" title="${esc(note.title)}"
      style="--node-left:${x/width*100}%;--node-top:${y/height*100}%">
      <span class="graph-dot" aria-hidden="true"></span><span class="graph-label">${esc(note.title)}</span>
    </button>`;
  }).join('');
  const used = new Set();
  const lines = [];
  for (const note of notes) {
    for (const title of metadata(note.body).links) {
      const other = byTitle.get(fold(title));
      if (!other || other.id === note.id) continue;
      const pair = [note.id,other.id].sort((a,b) => a-b).join(':');
      if (used.has(pair)) continue;
      used.add(pair);
      const start = positions.get(note.id), end = positions.get(other.id);
      lines.push(`<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" />`);
    }
  }
  return `<div class="nb-page"><h1 class="nb-note-title">Graph</h1><p class="nb-changed">${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · ${lines.length} ${lines.length === 1 ? 'link' : 'links'}</p>
    <div class="graph-network" data-testid="graph" aria-label="Notebook graph">
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>${graphPoints}
    </div></div>`;
}
async function saveDraft() {
  clearTimeout(pendingSave);
  if (saveRequest) await saveRequest;
  const note = current();
  if (state.conflict || !note) return false;
  if (note.body === state.draft) {
    state.savingError = false;
    markStatus(marks.saved);
    return true;
  }
  const draft = state.draft;
  markStatus(marks.loading);
  saveRequest = api(`notes/${note.id}`, 'PATCH', { body: draft, revision: note.revision })
    .then(result => {
      syncRow(result);
      state.error = '';
      state.savingError = false;
      markStatus(marks.saved);
      return true;
    })
    .catch(failure => {
      state.error = failure.message;
      state.savingError = true;
      markStatus(failure.status === 409 ? marks.conflict : 'Couldn’t save');
      return false;
    });
  const saved = await saveRequest;
  saveRequest = null;
  if (!saved) await refresh({quiet:true});
  return saved;
}
async function canLeave() {
  if (state.conflict) return false;
  if (state.mode === 'Write' && current() && state.draft !== current().body) return saveDraft();
  return !state.savingError;
}
async function openNote(note, mode = 'Read') {
  if (!await canLeave() || !note) return;
  state.note = note.id;
  state.mode = mode;
  state.draft = note.body;
  state.error = '';
  state.showNote = true;
  if (state.filter === 'graph' || !filtered().some(item => item.id === note.id)) {
    state.filter = '';
    state.search = '';
  }
  markStatus(marks.saved);
  showLibrary(false, false);
  await tick();
  const page = findElement('#detail');
  if (page) page.scrollTop = 0;
  if (compact.matches) (mode === 'Write' ? findElement('#draft') : findElement('#detail h1'))?.focus();
}
async function makeNote(title, follow = false) {
  if (!await canLeave() || !state.notebook) return;
  const prior = title && state.notes.find(note => fold(note.title) === fold(title));
  if (prior && follow) { await openNote(prior); return; }
  const note = await api('notes', 'POST', { notebook_id: state.notebook, title, follow });
  syncRow(note);
  await openNote(note, 'Write');
}
async function switchLibrary(id) {
  if (!await canLeave()) return;
  state.notebook = id;
  state.note = null;
  state.mode = 'Read';
  state.filter = state.search = '';
  state.showNote = false;
  showLibrary(false, false);
  await refresh();
}
// Transient controls: a menu is a Framework7 Popover (Menu.svelte), a name or a confirmation a Framework7 Dialog, and Go
// to Note a Framework7 Popup (GotoNote.svelte). Each carries a key, so a control dismissed or replaced while it opens or
// closes clears only its own state, and nothing calls into a control Framework7 has already destroyed.
let transientKey = 0;
let dialog = null;

function openMenu(title, entries, target) {
  closeDialog();
  state.goto = null;
  state.menu = { key: ++transientKey, title, entries, target };
}
export function forgetMenu(key) {
  if (state.menu?.key === key) state.menu = null;
}
// Go to Note asked for again while it closes opens afresh once it has closed.
export function markGotoClosing(key) {
  if (state.goto?.key === key) state.goto.closing = true;
}
export function forgetGoto(key) {
  if (state.goto?.key !== key) return;
  state.goto = state.goto.reopen ? { key: ++transientKey, opener: state.goto.opener } : null;
}
function closeDialog() {
  dialog?.dismiss();
}
// Safari before 17.4 has no checkVisibility; returning focus runs inside Framework7's close events and must not throw.
const visible = element => element?.isConnected
  && (element.checkVisibility ? element.checkVisibility() : element.getClientRects().length > 0);
// A closing control gives focus back to the control that opened it, unless the reader has already moved focus elsewhere.
export function returnFocus(opener, control) {
  const active = document.activeElement;
  if (visible(opener) && (!active || active === document.body || control.contains(active))) opener.focus({ preventScroll: true });
}

// A name to enter or a choice to confirm, as the prototype's alerts: Cancel and the action, with the server's answer
// shown in the alert until it succeeds.
function formDialog({ title, message, label, value = '', maxLength, submit, danger = false, run }) {
  const opener = state.menu?.target ?? document.activeElement;
  closeDialog();
  const field = label ? `<div class="dialog-input-field input"><input type="text" class="dialog-input" aria-label="${esc(label)}"
    value="${esc(value)}" maxlength="${maxLength}" required data-testid="dialog-input"></div>` : '';
  let closed = false;
  let busy = false;
  const instance = f7.dialog.create({
    title: esc(title), text: esc(message), content: field + '<p class="nb-dialog-error" role="alert"></p>',
    cssClass: 'nb-dialog', destroyOnClose: true, animate: !reducedMotion.matches,
    buttons: [{ text: 'Cancel' }, { text: esc(submit), strong: true, color: danger ? 'red' : undefined, close: false, onClick: submitDialog }],
    on: {
      close() {
        closed = true;
        if (dialog?.instance === instance) dialog = null;
        returnFocus(opener, instance.el);
      },
    },
  });
  const element = instance.el;
  const input = element.querySelector('input');
  const status = element.querySelector('.nb-dialog-error');
  const buttons = [...element.querySelectorAll('.dialog-button')];
  element.dataset.testid = 'dialog';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-modal', 'true');
  element.querySelector('.dialog-title').id = 'dialog-title';
  element.setAttribute('aria-labelledby', 'dialog-title');
  for (const button of buttons) button.type = 'button';
  element.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      submitDialog();
    }
  });
  dialog = { instance, dismiss: () => { if (!closed) instance.close(false); } };
  instance.open();
  (input || buttons[0]).focus();
  input?.select();

  // Runs the alert's action; the alert stays open with the server's answer until it succeeds.
  async function submitDialog() {
    if (busy || closed) return;
    if (input && !input.reportValidity()) return;
    busy = true;
    buttons.forEach(button => { button.disabled = true; });
    status.textContent = '';
    try {
      if (!await canLeave()) {
        if (!closed) instance.close(false);
        return;
      }
      await run(input?.value);
      if (!closed) instance.close();
    } catch (failure) {
      if (!closed) status.textContent = failure.message;
    } finally {
      busy = false;
      if (!closed) buttons.forEach(button => { button.disabled = false; });
    }
  }
}

// Find a note, Go to Note and Today's Note: the list's More menu, and from 900 up (where the iPad card's list bar has
// only New Note) the Notebooks pane's More menu.
function notesActions() {
  return [
    { label: 'Find a note', glyph: 'search', async run() { state.searchVisible = true; await tick(); findElement('#search input')?.focus(); } },
    { label: 'Go to Note', glyph: 'arrow_right_circle', run: () => showGotoNote() },
    { label: 'Today’s Note', glyph: 'calendar', run: () => makeNote(localDate(), true).catch(error) },
  ];
}

function newNotebook() {
  return {
    label: 'New Notebook', glyph: 'plus_circle',
    run: () => formDialog({
      title: 'New Notebook', message: 'Name the notebook', label: 'Notebook name', maxLength: 60, submit: 'Create',
      async run(name) {
        const made = await api('notebooks', 'POST', { name });
        await switchLibrary(made.id);
      },
    }),
  };
}

function notebookMenu(target) {
  const entries = state.notebooks.map(item => ({
    label: item.name, checked: state.notebook === item.id,
    run: () => switchLibrary(item.id).catch(error),
  }));
  entries.push(newNotebook());
  if (state.notebooks.length > 1) entries.push({
    label: 'Delete Notebook', glyph: 'trash', danger: true,
    run: () => formDialog({
      title: 'Delete Notebook', message: 'Delete this notebook and all its notes?', submit: 'Delete', danger: true,
      async run() {
        await api(`notebooks/${state.notebook}`, 'DELETE');
        await switchLibrary(0);
      },
    }),
  });
  openMenu('Notebooks', entries, target);
}

async function toggleBookmark() {
  const note = current();
  if (note && await canLeave()) {
    syncRow(await api(`notes/${note.id}/bookmark`, 'PATCH', { bookmarked: !current().bookmarked }));
  }
}

function noteMenu(target) {
  const note = current();
  if (!note) return;
  // The iPad card's Note bar draws only More: Bookmark is in it there (the iPhone card keeps the star in the bar).
  const bookmark = state.compact ? [] : [{
    label: note.bookmarked ? 'Remove Bookmark' : 'Bookmark', glyph: note.bookmarked ? 'bookmark_fill' : 'bookmark',
    run: () => toggleBookmark().catch(error),
  }];
  openMenu('Note actions', [
    {
      label: 'Rename', glyph: 'pencil',
      run: () => formDialog({
        title: 'Rename Note', message: 'Enter a note title', label: 'Note title', value: note.title, maxLength: 120, submit: 'Rename',
        async run(title) {
          const renamed = await api(`notes/${note.id}/title`, 'PATCH', { title, revision: current().revision });
          syncRow(renamed);
          state.draft = renamed.body;
          await refresh();
        },
      }),
    },
    ...bookmark,
    {
      label: 'Delete', glyph: 'trash', danger: true,
      run: () => formDialog({
        title: `Delete “${note.title}”?`, message: 'Links to it stay. Following one makes a new, empty note.', submit: 'Delete', danger: true,
        async run() {
          await api(`notes/${note.id}`, 'DELETE');
          state.note = null;
          state.showNote = false;
          state.mode = 'Read';
          await refresh();
        },
      }),
    },
  ], target);
}

function showGotoNote() {
  if (state.goto?.closing) {
    state.goto.reopen = true;
    return;
  }
  closeDialog();
  state.menu = null;
  state.goto = { key: ++transientKey, opener: document.activeElement };
}

// Go to Note's matches: exact, then prefix, then contained, then the letters in order; up to 8, and Make “…” when no
// note has the title.
export function gotoMatches(text) {
  const query = fold(text);
  const score = note => {
    const title = fold(note.title);
    if (!query) return 1;
    if (title === query) return 4;
    if (title.startsWith(query)) return 3;
    if (title.includes(query)) return 2;
    let from = 0;
    for (const char of query) {
      const found = title.indexOf(char, from);
      if (found < 0) return 0;
      from = found + 1;
    }
    return 1;
  };
  const candidates = [...state.notes].sort((a, b) => score(b) - score(a) || b.updated.localeCompare(a.updated))
    .filter(note => score(note)).slice(0, 8);
  const create = query && !state.notes.some(note => fold(note.title) === query) ? text.trim() : '';
  return { candidates, create };
}
export function openNoteById(id) {
  openNote(state.notes.find(note => note.id === id)).catch(error);
}
export function makeNoteTitled(title) {
  makeNote(title).catch(error);
}

// The controls' actions, by data-action. `control` carries the action and its data; `opener` is the element a menu
// opens from (a List item's link, inside the item that carries the action).
async function activate(control, opener = control) {
  try {
    switch (control.dataset.action) {
      case 'sidebar': showLibrary(!state.libraryOpen); break;
      case 'notebook-menu': notebookMenu(opener); break;
      case 'list-menu': openMenu('Notes actions', notesActions(), opener); break;
      case 'library-menu': openMenu('Notebooks', [...notesActions(), newNotebook()], opener); break;
      case 'note-menu': noteMenu(opener); break;
      case 'reload': await refresh(); break;
      case 'compose': await makeNote(); break;
      case 'today': await makeNote(localDate(), true); break;
      case 'follow': await makeNote(control.dataset.title, true); break;
      case 'note': await openNote(state.notes.find(item => item.id === Number(control.dataset.id))); break;
      case 'filter':
        if (!await canLeave()) break;
        state.filter = control.dataset.value;
        state.search = '';
        if (!filtered().some(item => item.id === state.note)) state.note = null;
        if (state.filter !== 'graph') state.showNote = false;
        showLibrary(false, false);
        await tick();
        if (compact.matches && state.filter === 'graph') findElement('#detail-title').focus();
        else if (!wide.matches) findElement('#list-title').focus();
        break;
      case 'back':
        if (!await canLeave()) break;
        state.showNote = false;
        state.mode = 'Read';
        if (state.filter === 'graph') {
          state.filter = '';
          await showLibrary(true);
        } else {
          await tick();
          findElement('#list-title').focus();
        }
        break;
      case 'bookmark': await toggleBookmark(); break;
      case 'theirs':
        if (current()) { state.draft = current().body; state.conflict = null; state.savingError = false; state.error = ''; }
        break;
      case 'keep':
        state.conflict = null; state.savingError = false; await saveDraft(); break;
      case 'rescue': {
        const replacement = await api('notes', 'POST', { notebook_id: state.notebook });
        syncRow(replacement); state.note = replacement.id; state.conflict = null; await saveDraft(); break;
      }
      case 'discard':
        state.conflict = null; state.savingError = false; state.draft = ''; state.note = null; state.showNote = false; break;
    }
  } catch (failure) { error(failure); }
}

export async function setMode(mode) {
  if (mode === state.mode) return true;
  if (!await canLeave() || !current()) return false;
  state.mode = mode;
  state.draft = current().body;
  await tick();
  if (mode === 'Write') findElement('#draft')?.focus();
  return true;
}

export function editDraft(value) {
  state.draft = value;
  clearTimeout(pendingSave);
  if (state.conflict) return;
  state.error = '';
  markStatus('Edited');
  pendingSave = setTimeout(saveDraft, 800);
}

export function start() {
  const subscriptions = new AbortController();
  const { signal } = subscriptions;
  // A breakpoint change can remove or hide the focused control (a Back button, the Library's toggle): focus moves to the
  // title of the pane that now shows the same place. A menu's choices differ by width, so an open menu closes.
  let lastFocus = null;
  document.addEventListener('focusin', event => { lastFocus = event.target; }, { signal });
  async function breakpointChanged() {
    const previous = lastFocus;
    state.compact = compact.matches;
    state.wide = wide.matches;
    state.libraryOpen = false;
    f7?.popover.close('.nb-menu.modal-in', false);
    await tick();
    const active = document.activeElement;
    if (!previous || (active && active !== document.body && active !== previous) || visible(previous)) return;
    const showingDetail = state.showNote || state.filter === 'graph';
    const fallback = showingDetail && (state.compact || previous.id === 'note-back')
      ? findElement('#detail-title, #detail h1') : findElement('#list-title');
    fallback?.focus();
  }
  compact.addEventListener('change', breakpointChanged, { signal });
  wide.addEventListener('change', breakpointChanged, { signal });

  // Controls carry their action in data-action. A List item carries it on its <li>, around Framework7's link.
  document.addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const link = event.target.closest('a');
    if (link && !link.target) event.preventDefault();
    activate(control, event.target.closest('a, button') ?? control);
  }, { signal });
  document.addEventListener('change', async event => {
    if (!event.target.matches('[data-task]')) return;
    const note = current();
    const lines = note.body.split('\n');
    const index = Number(event.target.dataset.task);
    lines[index] = lines[index].replace(/\[([xX ])\]/, event.target.checked ? '[x]' : '[ ]');
    try {
      syncRow(await api(`notes/${note.id}`, 'PATCH', { body: lines.join('\n'), revision: note.revision }));
    } catch (failure) {
      event.target.checked = !event.target.checked;
      error(failure);
      findElement(`[data-task="${index}"]`)?.focus();
    }
  }, { signal });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    // Framework7 draws bar items as links: Space presses them as it does a button.
    if (event.key === ' ' && event.target.matches('a[role="button"]')) {
      event.preventDefault();
      event.target.click();
    }
    if (event.key === 'Escape' && dialog) {
      event.preventDefault();
      dialog.dismiss();
      return;
    }
    const gotoKey = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o';
    // A closing Go to Note no longer holds the keyboard: Ctrl/⌘ O asks for it again (showGotoNote decides), and Escape
    // takes that request back.
    if (event.key === 'Escape' && state.goto?.closing) {
      event.preventDefault();
      state.goto.reopen = false;
      return;
    }
    const transient = dialog || state.menu || (state.goto && !state.goto.closing);
    if (!transient && event.key === 'Escape' && state.libraryOpen && !state.compact) showLibrary(false);
    if (!transient && gotoKey) { event.preventDefault(); showGotoNote(); }
  }, { signal });
  window.addEventListener('beforeunload', event => {
    if (state.conflict || (current() && state.mode === 'Write' && state.draft !== current().body)) event.preventDefault();
  }, { signal });
  window.addEventListener('online', () => refresh(), { signal });
  const poll = setInterval(() => { if (!document.hidden) refresh({ quiet: true }); }, 4500);
  refresh();
  return () => {
    subscriptions.abort();
    clearInterval(poll);
    clearTimeout(pendingSave);
    closeDialog();
  };
}

export { current, notebook, metadata, short, timestamp, filtered, graph, readBody, backlinkExcerpt };
