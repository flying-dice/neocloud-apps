// The app's state: the workspace from the backend (projects, issues, pages), what the person has open, and the actions
// they take, over the rules in model.ts. Screens read `app` and call these functions; nothing else changes it. The
// prototype's State.swift, with requests.
import * as api from './api.ts';
import { capped, descendants, LIMITS, pageProblem, trimmed } from './model.ts';
import type { Failure, Issue, Item, Layout, Match, Page, PageDraft, Project, Segment, Status, Workspace } from './types.ts';

/** A question the person must answer, or what failed (story 015). */
export type Alert =
  | { kind: 'delete-project'; id: number }
  | { kind: 'delete-issue'; id: number }
  | { kind: 'delete-page'; id: number }
  | { kind: 'discard-page' }
  | ({ kind: 'failure' } & Failure);

interface AppState {
  workspace: Workspace;
  /** The workspace has come at least once. */
  loaded: boolean;
  /** The workspace didn't load (and hasn't since). */
  failed: boolean;
  /** The open project: on a phone, the one pushed over Projects; on iPad, the one beside the item. */
  project: number | null;
  segment: Segment;
  /** The open issue or page. */
  item: Item | null;
  /** The pages pushed over the open item: a page under the one open, and so on (story 012). */
  path: Item[];
  /** The quick add is open: a new issue's title is typed at the end of To Do. */
  adding: boolean;
  draft: PageDraft | null;
  newProject: boolean;
  alert: Alert | null;
  query: string;
  /** Each project's view of its issues, by key: kept on this device. */
  layouts: Record<string, Layout>;
  /** One column (a phone, a narrow window), or the columns side by side. */
  compact: boolean;
  /** iPad: the item has the whole window (its expand button). */
  expanded: boolean;
}

const LAYOUTS = 'projects.layouts';
const savedLayouts = (): Record<string, Layout> => { try { return JSON.parse(localStorage.getItem(LAYOUTS) ?? '{}'); } catch { return {}; } };

export const app: AppState = $state({
  workspace: { projects: [], issues: [], pages: [] },
  loaded: false,
  failed: false,
  project: null,
  segment: 'issues',
  item: null,
  path: [],
  adding: false,
  draft: null,
  newProject: false,
  alert: null,
  query: '',
  layouts: savedLayouts(),
  compact: true,
  expanded: false,
});

export const projectById = (id: number | null | undefined): Project | undefined => app.workspace.projects.find(p => p.id === id);
export const issueById = (id: number | null | undefined): Issue | undefined => app.workspace.issues.find(i => i.id === id);
export const pageById = (id: number | null | undefined): Page | undefined => app.workspace.pages.find(p => p.id === id);
export const current = (): Project | undefined => projectById(app.project);
export const layoutOf = (project: Project | undefined): Layout => (project && app.layouts[project.key]) || 'list';
/** The open item and the pages pushed over it, in the order they were opened. */
export const chain = (): Item[] => (app.item ? [app.item, ...app.path] : []);

const fail = (title: string, error: unknown) => { app.alert = { kind: 'failure', title, message: (error as Error).message || api.NO_ANSWER }; };

// MARK: Loading and keeping in step (stories 021, 022)

let loading: Promise<void> | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

/** Loads the workspace; then, every second while the window shows, keeps it in step with what agents change. */
export async function load(): Promise<void> {
  await refresh();
  if (!timer) timer = setInterval(() => { if (!document.hidden && app.loaded) refresh(); }, 1000);
}

/** Fetches the workspace once (never two at a time) and makes what is open follow it. */
export function refresh(): Promise<void> {
  loading ??= api.getWorkspace().then(workspace => {
    keep(workspace);
    app.loaded = true;
    app.failed = false;
    reconcile();
  }).catch(() => {
    // After the first load a missed refresh changes nothing: the next one tries again.
    if (!app.loaded) app.failed = true;
  }).finally(() => { loading = null; });
  return loading;
}

/** Takes a fresh workspace, keeping each project, issue and page that hasn't changed as it was, so what shows it (a row,
 *  a field being typed in, a menu being opened) is left alone. */
function keep(next: Workspace) {
  const same = <T extends { id: number }>(before: T[], after: T[]): T[] => {
    const old = new Map(before.map(item => [item.id, item]));
    const merged = after.map(item => { const was = old.get(item.id); return was && JSON.stringify(was) === JSON.stringify(item) ? was : item; });
    return merged.length === before.length && merged.every((item, i) => item === before[i]) ? before : merged;
  };
  const current = app.workspace;
  const projects = same(current.projects, next.projects), issues = same(current.issues, next.issues), pages = same(current.pages, next.pages);
  if (projects !== current.projects || issues !== current.issues || pages !== current.pages) app.workspace = { projects, issues, pages };
}

/** Try Again, after the projects didn't load. */
export function retry() { app.failed = false; refresh(); }

/** After a change from elsewhere: an open project, issue or page that has gone closes back to what is left; a page being
 *  edited is left alone, and the person is told (decision 006). */
function reconcile() {
  if (app.project !== null && !current()) closeProject();
  if (app.project === null && !app.compact) app.project = app.workspace.projects[0]?.id ?? null;
  const draft = app.draft;
  if (draft?.id != null) {
    const page = pageById(draft.id);
    if (!page) draft.deletedElsewhere = true;
    else if (page.revision !== draft.revision && !draft.saving) draft.changedElsewhere = true;
  }
  const exists = (item: Item) => item.kind === 'issue' ? !!issueById(item.id)
    : item.kind === 'page' ? !!pageById(item.id) || draft?.id === item.id : true;
  const kept = chain().findIndex(item => !exists(item));
  if (kept === 0) { app.item = null; app.path = []; } else if (kept > 0) app.path = app.path.slice(0, kept - 1);
}

function closeProject() {
  app.project = app.compact ? null : app.workspace.projects[0]?.id ?? null;
  app.item = null; app.path = []; app.draft = null; app.adding = false;
}

// MARK: What is open

export function openProject(id: number) {
  if (app.project !== id) { app.item = null; app.path = []; app.adding = false; app.draft = null; }
  app.project = id;
  app.expanded = false;
}

export function show(segment: Segment) {
  if (app.segment !== segment) { app.item = null; app.path = []; app.adding = false; app.draft = null; }
  app.segment = segment;
}

export function setLayout(layout: Layout) {
  const project = current();
  if (!project) return;
  app.layouts = { ...app.layouts, [project.key]: layout };
  try { localStorage.setItem(LAYOUTS, JSON.stringify(app.layouts)); } catch { /* kept for this visit only */ }
}

export function openItem(item: Item) {
  app.item = item;
  app.path = [];
  if (app.draft && !(item.kind === 'page' && app.draft.id === item.id)) app.draft = null;
}

/** Pushes a page over the one open (a page under it, story 012). */
export function pushPage(id: number) { app.path = [...app.path, { kind: 'page', id }]; }

/** The phone's stack went back to a screen: what was above it closes. */
export function poppedTo(screen: string | undefined) {
  if (screen === 'projects') { app.project = null; app.item = null; app.path = []; app.adding = false; app.draft = null; }
  else if (screen === 'project') { app.item = null; app.path = []; app.draft = null; }
  else if (screen?.startsWith('item-')) { app.path = app.path.slice(0, Number(screen.slice(5))); app.draft = null; }
}

export function openMatch(match: Match) {
  openProject(match.project);
  app.segment = match.item.kind === 'issue' ? 'issues' : 'pages';
  openItem(match.item);
  app.query = '';
}

// MARK: Projects

/** Adds a project and opens it; false (with the reason told) when the node refused. */
export async function addProject(name: string, key: string): Promise<boolean> {
  try {
    const project = await api.createProject(trimmed(name), key.toUpperCase());
    app.workspace.projects = [...app.workspace.projects, project];
    app.newProject = false;
    openProject(project.id);
    app.segment = 'issues';
    return true;
  } catch (error) {
    fail('Couldn’t Add the Project', error);
    return false;
  }
}

/** Deletes a project with its issues and pages; the person lands among the projects that are left. */
export async function deleteProject(id: number) {
  try {
    await api.deleteProject(id);
    app.workspace = { projects: app.workspace.projects.filter(p => p.id !== id), issues: app.workspace.issues.filter(i => i.project_id !== id),
      pages: app.workspace.pages.filter(p => p.project_id !== id) };
    if (app.project === id) closeProject();
  } catch (error) { fail('Couldn’t Delete the Project', error); }
}

// MARK: Issues

function putIssue(issue: Issue) {
  const index = app.workspace.issues.findIndex(i => i.id === issue.id);
  if (index >= 0) app.workspace.issues[index] = issue; else app.workspace.issues.push(issue);
}

/** Adds the typed title as a new issue (a medium task in To Do); a blank title adds nothing. */
export async function quickAdd(title: string): Promise<boolean> {
  const project = current();
  title = trimmed(capped(title, LIMITS.issueTitle));
  if (!project || !title) return false;
  try { putIssue(await api.createIssue(project.id, title)); return true; }
  catch (error) { fail('Couldn’t Add the Issue', error); return false; }
}

/** Changes an issue's fields: shown at once, then the backend's copy; put back as it was if the node refused. */
export async function updateIssue(id: number, fields: Partial<Pick<Issue, 'title' | 'description' | 'type' | 'priority' | 'status'>>, failure?: string) {
  const before = issueById(id);
  if (!before) return;
  const after = { ...before, ...fields };
  if (fields.title !== undefined) after.title = trimmed(capped(fields.title, LIMITS.issueTitle)) || before.title;
  if (fields.description !== undefined) after.description = capped(fields.description, LIMITS.issueDesc);
  if ((['title', 'description', 'type', 'priority', 'status'] as const).every(field => after[field] === before[field])) return;
  putIssue(after);
  try { putIssue(await api.saveIssue(after)); }
  catch (error) {
    const now = issueById(id);
    if (now) putIssue({ ...now, ...Object.fromEntries(Object.keys(fields).map(field => [field, before[field as keyof Issue]])) });
    fail(failure ?? `Couldn’t Change ${before.key}`, error);
  }
}

/** Moves an issue to a status; to its own, nothing happens. */
export const move = (id: number, status: Status) => updateIssue(id, { status }, `Couldn’t Move ${issueById(id)?.key ?? 'the Issue'}`);

export async function deleteIssue(id: number) {
  const issue = issueById(id);
  try {
    await api.deleteIssue(id);
    app.workspace.issues = app.workspace.issues.filter(i => i.id !== id);
    if (app.item?.kind === 'issue' && app.item.id === id) { app.item = null; app.path = []; }
  } catch (error) { fail(`Couldn’t Delete ${issue?.key ?? 'the Issue'}`, error); }
}

// MARK: Pages

/** A new page, ready to write: at the top of the project, or pushed over the page it goes under, so going back returns
 *  to that page. */
export function newPage(parent: number | null = null) {
  const project = current();
  if (!project) return;
  app.segment = 'pages';
  app.adding = false;
  app.draft = { project: project.id, id: null, parent, title: '', body: '', originalTitle: '', originalBody: '', revision: 0,
    changedElsewhere: false, deletedElsewhere: false, saving: false };
  if (parent !== null && app.item) app.path = [...app.path, { kind: 'newPage', parent }];
  else { app.item = { kind: 'newPage', parent }; app.path = []; }
}

export function editPage(id: number) {
  const page = pageById(id);
  if (!page) return;
  app.draft = { project: page.project_id, id, parent: page.parent_id, title: page.title, body: page.body, originalTitle: page.title,
    originalBody: page.body, revision: page.revision, changedElsewhere: false, deletedElsewhere: false, saving: false };
}

export const draftDirty = (draft = app.draft) => !!draft && (draft.title !== draft.originalTitle || draft.body !== draft.originalBody);
/** Why the draft can't be kept, or null when it can. */
export function draftProblem(draft = app.draft): string | null {
  if (!draft) return null;
  if (draft.deletedElsewhere) return 'This page was deleted elsewhere, so it can’t be saved. Copy your text before you leave.';
  return pageProblem(draft.title, draft.body);
}
export const canKeepDraft = (draft = app.draft) => !!draft && !draft.saving && draftDirty(draft) && !draftProblem(draft);

/** Replaces what is on top (the pushed page, else the open item). */
function replaceTop(item: Item) {
  if (app.path.length) app.path = [...app.path.slice(0, -1), item]; else app.item = item;
}

/** Keeps the draft: a new page is made (and opens); an existing one is replaced, an agent's version included. */
export async function keepDraft() {
  const draft = app.draft;
  if (!draft || !canKeepDraft(draft)) return;
  draft.saving = true;
  try {
    if (draft.id === null) {
      const page = await api.createPage(draft.project, draft.parent, trimmed(draft.title), draft.body);
      app.workspace.pages = [...app.workspace.pages, page];
      app.draft = null;
      replaceTop({ kind: 'page', id: page.id });
    } else {
      // The person has been told of an agent's change, so theirs replaces it (decision 006).
      const revision = draft.changedElsewhere ? pageById(draft.id)?.revision ?? draft.revision : draft.revision;
      const page = await api.savePage(draft.id, trimmed(draft.title), draft.body, revision);
      const index = app.workspace.pages.findIndex(p => p.id === page.id);
      if (index >= 0) app.workspace.pages[index] = page;
      app.draft = null;
    }
  } catch (error) {
    draft.saving = false;
    // Changed since the person last saw it: say so where they edit, and Done keeps theirs next time.
    if ((error as api.ApiError).status === 409) { await refresh(); return; }
    if ((error as api.ApiError).status === 404 && draft.id !== null) { draft.deletedElsewhere = true; return; }
    fail('Couldn’t Save the Page', error);
  }
}

/** Leaves the draft: an existing page goes back to how it was kept; a new one is never made. */
export function discardDraft() {
  const draft = app.draft;
  app.draft = null;
  if (draft?.id === null) { if (app.path.length) app.path = app.path.slice(0, -1); else app.item = null; }
}

/** Cancel: leaves at once with nothing typed; otherwise asks first. */
export function cancelDraft() {
  if (draftDirty()) app.alert = { kind: 'discard-page' }; else discardDraft();
}

/** Deletes a page and the pages under it; the person lands on its parent, or the project's pages. */
export async function deletePage(id: number) {
  const page = pageById(id);
  try {
    await api.deletePage(id);
    const gone = new Set([id, ...descendants(app.workspace, id)]);
    app.workspace.pages = app.workspace.pages.filter(p => !gone.has(p.id));
    app.draft = null;
    if (app.path.length) app.path = app.path.slice(0, -1);
    else app.item = page?.parent_id ? { kind: 'page', id: page.parent_id } : null;
  } catch (error) { fail('Couldn’t Delete the Page', error); }
}
