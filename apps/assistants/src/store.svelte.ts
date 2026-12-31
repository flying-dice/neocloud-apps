// The app's state: the registered assistants (from Chats' registry), what they can be given, which list and assistant
// are open, and the sheet or alert in front. Screens read `app` and call these functions; nothing else changes it.
import { api } from './api.ts';
import { blankAssistant, body } from './model.ts';
import type { AppState, Assistant, Board, CheckResult, Choices, Draft, LogsResult, Scope } from './types.ts';

export const app: AppState = $state({
  assistants: [],
  choices: { images: [], secrets: [], skills: [] },
  choicesError: '',
  providers: {},
  loaded: false,
  failed: '',
  scope: 'all',
  selected: null,
  compact: false,
  editor: null,
  alert: null,
  logs: null,
});

const messageOf = (error: unknown): string => (error as Error).message;

export const assistantById = (id: number | null | undefined): Assistant | undefined => app.assistants.find(assistant => assistant.id === id);

export async function load(): Promise<void> {
  try {
    const board = await api<Board>('agents');
    app.assistants = board.agents;
    app.providers = board.providers ?? {};
    app.loaded = true;
    app.failed = '';
    try { app.choices = await api<Choices>('choices'); app.choicesError = ''; }
    catch (error) { app.choicesError = messageOf(error); }
    // Opened from Chats' "Open in Assistants" (?assistant=<id>): that assistant's card.
    const linked = Number(new URLSearchParams(location.search).get('assistant'));
    if (linked && assistantById(linked) && !app.selected) { app.scope = 'all'; app.selected = linked; }
  } catch (error) {
    console.warn('Assistants didn’t load:', error); app.failed = messageOf(error) || 'Assistants couldn’t load.';
  }
}

export function openScope(scope: Scope): void { app.scope = scope; app.selected = null; }

// ---- The card's actions ----
/** check: whether the assistant can start on this node (its image, Keychain items and skills). */
export async function checkAssistant(id: number): Promise<void> {
  try {
    const result = await api<CheckResult>(`agents/${id}/check`);
    const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
    const lines = [...list(result.problems), ...list(result.notes)];
    app.alert = { kind: 'notice', title: result.ok ? 'Ready' : 'Not Ready', message: lines.join('\n') || 'Nothing to report.' };
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Check', message: messageOf(error) };
  }
}
/** logs: the last lines from its most recent chat's container. */
export async function showLogs(id: number): Promise<void> {
  app.logs = { id, lines: null, note: '' };
  try {
    const result = await api<LogsResult>(`agents/${id}/logs`);
    if (app.logs?.id === id) app.logs = { id, lines: Array.isArray(result.lines) ? result.lines : [], note: result.note ?? '' };
  } catch (error) {
    if (app.logs?.id === id) app.logs = { id, lines: [], note: messageOf(error) };
  }
}
/** share: the registration as text, with secret values left out (a Keychain item is named, never read). */
export async function shareAssistant(assistant: Assistant): Promise<void> {
  const copy = { name: assistant.name, kind: assistant.kind, folder: assistant.folder,
    ...(assistant.kind === 'remote' ? { endpoint: assistant.endpoint } : { image: assistant.image, command: assistant.command,
      env: (assistant.env ?? []).map(entry => entry.secret ? { name: entry.name, secret: entry.secret } : { name: entry.name, value: '(not shared)' }),
      skills: assistant.skills }) };
  const text = JSON.stringify(copy, null, 2);
  try {
    if (navigator.share) { await navigator.share({ title: assistant.name, text }); return; }
    await navigator.clipboard.writeText(text);
    app.alert = { kind: 'notice', title: 'Copied', message: `${assistant.name}'s registration is on the clipboard, without its values.` };
  } catch (error) {
    if ((error as Error | undefined)?.name !== 'AbortError') app.alert = { kind: 'notice', title: 'Couldn’t Share', message: messageOf(error) };
  }
}
export function openAssistant(id: number): void { app.selected = id; }

const editable = (assistant: Assistant): Draft => ({ ...blankAssistant(assistant.kind), ...structuredClone($state.snapshot(assistant)) });
export function newAssistant(): void {
  const kind = app.scope === 'remote' ? 'remote' : 'container';
  const draft = blankAssistant(kind);
  app.editor = { draft, original: structuredClone(draft), isNew: true, error: '' };
}
export function editAssistant(id: number): void {
  const assistant = assistantById(id);
  if (assistant) app.editor = { draft: editable(assistant), original: editable(assistant), isNew: false, error: '' };
}
export const editorChanged = (): boolean => !!app.editor && JSON.stringify(app.editor.draft) !== JSON.stringify(app.editor.original);

export async function saveEditor(): Promise<void> {
  const editor = app.editor;
  if (!editor) return;
  editor.saving = true;
  editor.error = '';
  try {
    const id = editor.draft.id;
    await api(id ? 'agents/' + id : 'agents', { method: id ? 'PUT' : 'POST', body: body(editor.draft) });
    await load();
    if (editor.isNew) app.selected = app.assistants.find(a => a.name === editor.draft.name.trim())?.id ?? null;
    closeEditor();
  } catch (error) {
    editor.error = messageOf(error);
  } finally {
    editor.saving = false;
  }
}
export function cancelEditor(): void { if (editorChanged()) app.alert = { kind: 'discard' }; else closeEditor(); }
export function closeEditor(): void { if (app.editor) app.editor.closing = true; }

export async function removeAssistant(id: number): Promise<void> {
  app.alert = null;
  try {
    await api('agents/' + id, { method: 'DELETE' });
    if (app.selected === id) app.selected = null;
    closeEditor();
    await load();
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Delete', message: messageOf(error) };
  }
}
