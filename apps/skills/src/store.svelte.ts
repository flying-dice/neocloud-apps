// The app's state: the skills from the backend, the place the list shows and its search, the open skill and file, how
// each file reads, and the sheet, editor or alert in front. Screens read `app` and call these functions; nothing else
// changes it.
import { api, type ApiError } from './api.ts';
import { inPlace, isMain, isMarkdown, samePlace } from './model.ts';
import type { AppState, Form, Place, ReadMode, Skill, SkillFile, SkillSummary } from './types.ts';

export const app: AppState = $state({
  skills: [],
  loaded: false,
  failed: '',
  place: { kind: 'all' },
  selected: null,
  skill: null,
  file: null,
  modes: {},
  compact: true,
  expanded: false,
  form: null,
  editor: null,
  alert: null,
});

/** The list's search text (kept here so adding a skill can clear it). */
export const search = $state({ text: '' });

const messageOf = (error: unknown): string => (error as Error).message;

export const openFile = (): SkillFile | undefined => app.skill?.files.find(file => file.id === app.file);
export const modeOf = (file: SkillFile): ReadMode => (isMarkdown(file) ? app.modes[file.id] ?? 'preview' : 'source');

// ---- Loading (stories 001, 002, 008) ----

let loading: Promise<void> | null = null;
/** Loads the list, and the open skill again, keeping what is open where it still exists. */
export function load(): Promise<void> {
  loading ??= (async () => {
    try {
      const { skills } = await api<{ skills: SkillSummary[] }>('skills');
      app.skills = skills;
      app.loaded = true;
      app.failed = '';
      reconcile();
      if (app.selected !== null) await loadSkill(app.selected);
    } catch (error) {
      console.warn('Skills didn’t load:', error);
      app.failed = messageOf(error) || 'The node didn’t answer.';
    } finally {
      loading = null;
    }
  })();
  return loading;
}

/** Try Again: the list loads afresh. */
export function retry(): void { app.failed = ''; app.loaded = false; load(); }

async function loadSkill(id: number): Promise<void> {
  try {
    const skill = await api<Skill>(`skills/${id}`);
    if (app.selected !== id) return;
    app.skill = skill;
    if (app.file !== null && !skill.files.some(file => file.id === app.file)) app.file = null;
  } catch (error) {
    if (app.selected !== id) return;
    if ((error as ApiError).status === 404) { closeSkill(); app.alert = { kind: 'notice', title: 'Skill Not Found', message: 'There is no such skill. It may have been deleted in another window.' }; }
    // Without its files yet, it would say Loading for good. One that is open already stays as it is.
    else if (!app.skill) { closeSkill(); app.alert = { kind: 'notice', title: 'Couldn’t Open', message: messageOf(error) }; }
  }
}

/** Keeps the place and the open skill consistent: a tag no skill carries any more returns to All Skills, and a skill
 *  gone or outside the chosen tag closes. */
function reconcile(): void {
  const place = app.place;
  if (place?.kind === 'tag' && !app.skills.some(skill => skill.tags.includes(place.tag))) app.place = { kind: 'all' };
  const open = app.skills.find(skill => skill.id === app.selected);
  if (app.selected !== null && (!open || !inPlace(open, app.place))) closeSkill();
}

// ---- Moving around ----

export function choosePlace(place: Place): void {
  if (!samePlace(place, app.place)) search.text = '';
  app.place = place;
  reconcile();
}
export function openSkill(id: number): void {
  if (app.selected === id && app.skill?.id === id) return;
  app.selected = id;
  app.skill = null;
  app.file = null;
  loadSkill(id);
}
export function closeSkill(): void { app.selected = null; app.skill = null; app.file = null; }
export const showFile = (id: number): void => { app.file = id; };
export const setMode = (file: SkillFile, mode: ReadMode): void => { app.modes[file.id] = mode; };

// ---- Names and paths (stories 004, 005) ----

export const openForm = (form: Form): void => { app.form = form; };
export const closeForm = (): void => { if (app.form) app.form.closing = true; };

/** Adds or renames, as the form says. Returns the backend's refusal, or '' once done. */
export async function submitForm(form: Form, value: string, description = ''): Promise<string> {
  try {
    if (form.kind === 'new-skill') {
      const added = await api<{ id: number; name: string }>('skills', { method: 'POST', body: { name: value, description } });
      // The new skill is shown: a search or tag that would hide it is cleared.
      search.text = '';
      app.place = { kind: 'all' };
      closeForm();
      await load();
      openSkill(added.id);
    } else if (form.kind === 'rename-skill') {
      await api(`skills/${form.skill}`, { method: 'PATCH', body: { name: value } });
      closeForm();
      await load();
    } else if (form.kind === 'new-file') {
      const file = await api<SkillFile>(`skills/${form.skill}/files`, { method: 'POST', body: { path: value, text: '' } });
      closeForm();
      await load();
      // An added file opens ready to write in, and is open behind the editor once it closes.
      app.file = file.id;
      editFile(file);
    } else {
      await api(`skills/${form.skill}/files/${form.file}`, { method: 'PATCH', body: { path: value } });
      closeForm();
      await load();
    }
    return '';
  } catch (error) {
    return messageOf(error);
  }
}

// ---- Deleting (stories 005, 007) ----

export async function deleteSkill(id: number): Promise<void> {
  app.alert = null;
  try {
    await api(`skills/${id}`, { method: 'DELETE' });
    if (app.selected === id) closeSkill();
    app.skills = app.skills.filter(skill => skill.id !== id);
    reconcile();
    await load();
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Delete', message: messageOf(error) };
  }
}
export async function deleteFile(skill: number, file: number): Promise<void> {
  app.alert = null;
  try {
    await api(`skills/${skill}/files/${file}`, { method: 'DELETE' });
    if (app.file === file) app.file = null;
    await load();
  } catch (error) {
    app.alert = { kind: 'notice', title: 'Couldn’t Delete', message: messageOf(error) };
  }
}

// ---- Copy (story 013): the pasteboard is the result, no toast ----

export async function copyFile(file: SkillFile): Promise<void> {
  try { await navigator.clipboard.writeText(file.text); }
  catch (error) { app.alert = { kind: 'notice', title: 'Couldn’t Copy', message: messageOf(error) }; }
}

// ---- Editing (stories 006, 008, 011) ----

export function editFile(file: SkillFile): void {
  if (app.selected === null) return;
  app.editor = { skill: app.selected, file: file.id, path: file.path, saved: file.text, revision: file.revision, text: file.text,
    mode: 'write', saving: false, closing: false };
}
export const editorChanged = (): boolean => !!app.editor && app.editor.text !== app.editor.saved;
/** Cancel: leaves at once with nothing changed; with changes, asks first. */
export function cancelEditor(): void {
  if (editorChanged()) app.alert = { kind: 'discard' };
  else closeEditor();
}
export function closeEditor(): void { if (app.editor) app.editor.closing = true; }

export async function saveEditor(): Promise<void> {
  const editor = app.editor;
  if (!editor || editor.saving) return;
  editor.saving = true;
  try {
    const saved = await api<SkillFile>(`skills/${editor.skill}/files/${editor.file}`, { method: 'PATCH', body: { text: editor.text, revision: editor.revision } });
    editor.saved = saved?.text ?? editor.text;
    editor.revision = saved?.revision ?? editor.revision + 1;
    closeEditor();
    await load();
  } catch (error) {
    // Every character stays; the reason is an alert the person dismisses (rule 18).
    const status = (error as ApiError).status;
    const message = status === 404 && /skill/i.test(messageOf(error)) ? 'There is no such skill. It may have been deleted in another window.' : messageOf(error);
    app.alert = { kind: 'notice', title: 'Couldn’t Save', message };
  } finally {
    editor.saving = false;
  }
}

/** The skill's own name for a file: SKILL.md is never renamed or removed. */
export const fixed = (file: SkillFile): boolean => isMain(file);
