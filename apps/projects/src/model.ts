// The rules of Projects, with no DOM: the prototype's Model.swift (requirements/prototype/Sources) over the backend's
// shapes. The state and the requests are in store.svelte.ts.
import type { Issue, IssueType, Match, Page, Priority, Project, Status, Workspace } from './types.ts';

export const STATUSES: { id: Status; title: string; symbol: string }[] = [
  // The status as a mark: an empty circle, a half-filled one, a ticked one (never colour alone).
  { id: 'todo', title: 'To Do', symbol: 'circle' },
  { id: 'doing', title: 'In Progress', symbol: 'circle.lefthalf.filled' },
  { id: 'done', title: 'Done', symbol: 'checkmark.circle.fill' },
];
export const TYPES: { id: IssueType; title: string }[] = [{ id: 'task', title: 'Task' }, { id: 'bug', title: 'Bug' }, { id: 'story', title: 'Story' }];
export const PRIORITIES: { id: Priority; title: string }[] = [{ id: 'low', title: 'Low' }, { id: 'medium', title: 'Medium' }, { id: 'high', title: 'High' }];
const RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2 };

export const statusTitle = (status: Status) => STATUSES.find(s => s.id === status)?.title ?? status;
export const typeTitle = (type: IssueType) => TYPES.find(t => t.id === type)?.title ?? type;
export const priorityTitle = (priority: Priority) => PRIORITIES.find(p => p.id === priority)?.title ?? priority;

export const LIMITS = { name: 60, key: 5, issueTitle: 200, issueDesc: 5000, pageTitle: 120, pageBody: 20_000 };

/** The fixed rotation of project colours (story 002): each new project takes the next. */
export const PALETTE = [
  { name: 'Blue', colour: 'systemBlue' }, { name: 'Purple', colour: 'systemPurple' }, { name: 'Orange', colour: 'systemOrange' },
  { name: 'Green', colour: 'systemGreen' }, { name: 'Pink', colour: 'systemPink' }, { name: 'Teal', colour: 'systemTeal' },
  { name: 'Indigo', colour: 'systemIndigo' }, { name: 'Red', colour: 'systemRed' },
];
/** A system colour's name (systemBlue) as the kit's CSS variable. */
export const colourVar = (name: string) => `var(--nc-color-${name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())})`;
/** A project's colour, by the order projects were made (their ids count up and are never reused). */
export const paletteOf = (project: Pick<Project, 'id'>) => PALETTE[(project.id - 1 + PALETTE.length) % PALETTE.length];
/** The colour the next project gets: the one after the newest project's. */
export const nextPalette = (projects: Project[]) => PALETTE[Math.max(0, ...projects.map(p => p.id)) % PALETTE.length];

export const trimmed = (text: string) => text.trim();
const folded = (text: string) => text.trim().toLowerCase();
/** Typing stops at a limit (decisions/003): the text is cut there rather than refused afterwards. */
export const capped = (text: string, limit: number) => [...text].length > limit ? [...text].slice(0, limit).join('') : text;
const length = (text: string) => [...text].length;

/**
 * When something changed, as Notes and Reminders say it: "Just now", "12 min ago", "3 hr ago", "Yesterday", "3 days ago"
 * within the week, then the date.
 */
export function ago(when: string | Date, now = Date.now()): string {
  const date = new Date(when);
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  if (minutes < 48 * 60) return 'Yesterday';
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / (24 * 60))} days ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
/** "Updated 12 min ago", "Updated yesterday". */
export const updated = (when: string, now = Date.now()) => { const text = ago(when, now); return 'Updated ' + text.charAt(0).toLowerCase() + text.slice(1); };

// MARK: Projects

/** A key suggested from a name: the initials of two or more words, else the first three letters or digits; always valid
 *  or empty. */
export function suggestKey(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  let key = words.length >= 2 ? words.slice(0, 5).map(word => [...word][0]).join('') : [...(words[0] ?? '')].slice(0, 3).join('');
  key = key.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^[^A-Z]+/, '');
  return key.length >= 2 ? key : '';
}
export const validKey = (key: string) => /^[A-Z][A-Z0-9]{1,4}$/.test(key);

/** The suggestion, or its first free variant (WEB, WEB2, WEB3) when the key is in use. */
export function freeKey(base: string, projects: Project[]): string {
  const taken = new Set(projects.map(p => p.key));
  if (!base || !taken.has(base)) return base;
  for (let n = 2; n < 100; n++) {
    const candidate = base.slice(0, LIMITS.key - String(n).length) + n;
    if (!taken.has(candidate)) return candidate;
  }
  return base;
}

export const nameProblem = (name: string) => length(trimmed(name)) > LIMITS.name ? `A name is at most ${LIMITS.name} characters.` : null;
export function keyProblem(key: string, projects: Project[]): string | null {
  key = key.toUpperCase();
  if (!key) return null;
  if (!validKey(key)) return 'A key is two to five letters or digits, a letter first, like WEB.';
  if (projects.some(p => p.key === key)) return `Another project has the key ${key}.`;
  return null;
}
export const canAddProject = (name: string, key: string, projects: Project[]) =>
  !!trimmed(name) && !nameProblem(name) && !!key && !keyProblem(key, projects);

// MARK: Issues

/** The issue's number within its project (WEB-12 is 12). */
export const issueNumber = (issue: Issue) => Number(issue.key.split('-').at(-1)) || issue.id;
/** A project's issues of one status: high priority to low, then the order they were made. */
export const issuesIn = (workspace: Workspace, project: number, status: Status) => workspace.issues
  .filter(issue => issue.project_id === project && issue.status === status)
  .sort((a, b) => RANK[b.priority] - RANK[a.priority] || issueNumber(a) - issueNumber(b));
/** How many of a project's issues aren't done. */
export const openCount = (workspace: Workspace, project: number) =>
  workspace.issues.filter(issue => issue.project_id === project && issue.status !== 'done').length;
/** An issue's second line, in words (never colour alone): its key, type and priority. */
export const issueLine = (issue: Issue) => `${issue.key} · ${typeTitle(issue.type)} · ${priorityTitle(issue.priority)} Priority`;

// MARK: Pages

/** A project's pages in tree order: each in the order made, followed by the pages under it, with how deep it sits. */
export function tree(workspace: Workspace, project: number): { page: Page; depth: number }[] {
  const pages = workspace.pages.filter(page => page.project_id === project);
  const walk = (parent: number | null, depth: number): { page: Page; depth: number }[] => pages
    .filter(page => (page.parent_id ?? null) === parent).sort((a, b) => a.id - b.id)
    .flatMap(page => [{ page, depth }, ...walk(page.id, depth + 1)]);
  return walk(null, 0);
}
export const children = (workspace: Workspace, id: number) => workspace.pages.filter(page => page.parent_id === id).sort((a, b) => a.id - b.id);
export const descendants = (workspace: Workspace, id: number): number[] =>
  children(workspace, id).flatMap(page => [page.id, ...descendants(workspace, page.id)]);
/** A page's place in its project, counting from 1 in the order made: what its test id names. */
export const pageOrdinal = (workspace: Workspace, page: Page) =>
  workspace.pages.filter(p => p.project_id === page.project_id && p.id <= page.id).length;

/** The start of a page's text, for its row: the first line that isn't blank or a fence, with Markdown marks gone. */
export function firstLine(body: string): string {
  const line = body.split('\n').map(text => text.trim()).find(text => text && !text.startsWith('```')) ?? '';
  return line.replaceAll('#', '').replaceAll('**', '').replaceAll('- ', '').trim();
}

/** Why a draft can't be kept, or null. */
export function pageProblem(title: string, body: string): string | null {
  if (!trimmed(title)) return 'A page needs a title.';
  if (length(trimmed(title)) > LIMITS.pageTitle) return `A title is at most ${LIMITS.pageTitle} characters.`;
  if (length(body) > LIMITS.pageBody) return 'A page is at most 20,000 characters.';
  return null;
}

// MARK: Search (story 007)

/** Issues whose key or title, and pages whose title or first line, hold the query, ignoring case: issues first. */
export function search(workspace: Workspace, query: string): Match[] {
  const wanted = folded(query);
  if (!wanted) return [];
  const has = (text: string) => text.toLowerCase().includes(wanted);
  const issues = workspace.projects.flatMap(project => workspace.issues
    .filter(issue => issue.project_id === project.id).sort((a, b) => issueNumber(a) - issueNumber(b))
    .filter(issue => has(issue.key) || has(issue.title))
    .map(issue => ({ id: issue.key, project: project.id, item: { kind: 'issue', id: issue.id } as const, title: issue.title,
      detail: `${issue.key} · ${statusTitle(issue.status)} · ${project.name}` })));
  const pages = workspace.projects.flatMap(project => tree(workspace, project.id).map(row => row.page)
    .filter(page => has(page.title) || has(firstLine(page.body)))
    .map(page => ({ id: 'page-' + page.id, project: project.id, item: { kind: 'page', id: page.id } as const, title: page.title,
      detail: `Page · ${project.name}` })));
  return [...issues, ...pages];
}

// MARK: Markdown

/** A page's Markdown as the prototype reads it (MarkdownView.swift): headings, paragraphs, bullet lists, code blocks. */
export type Block = { kind: 'heading'; level: number; text: string } | { kind: 'paragraph'; text: string }
  | { kind: 'bullets'; items: string[] } | { kind: 'code'; text: string };

export function blocks(markdown: string): Block[] {
  const out: Block[] = [];
  let paragraph: string[] = [], items: string[] = [], code: string[] = [], inCode = false;
  const flush = () => {
    if (paragraph.length) { out.push({ kind: 'paragraph', text: paragraph.join(' ') }); paragraph = []; }
    if (items.length) { out.push({ kind: 'bullets', items }); items = []; }
  };
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      if (inCode) { out.push({ kind: 'code', text: code.join('\n') }); code = []; } else flush();
      inCode = !inCode;
      continue;
    }
    if (inCode) { code.push(line); continue; }
    const text = line.trim();
    if (!text) { flush(); continue; }
    const heading = text.match(/^(#+) (.*)$/);
    if (heading) { flush(); out.push({ kind: 'heading', level: Math.min(heading[1].length, 3), text: heading[2] }); continue; }
    if (text.startsWith('- ') || text.startsWith('* ')) {
      if (paragraph.length) { out.push({ kind: 'paragraph', text: paragraph.join(' ') }); paragraph = []; }
      items.push(text.slice(2));
      continue;
    }
    if (items.length) { out.push({ kind: 'bullets', items }); items = []; }
    paragraph.push(text);
  }
  if (inCode) out.push({ kind: 'code', text: code.join('\n') });
  flush();
  return out;
}

const escape = (text: string) => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** Emphasis, code and links within a line, as HTML; everything else is text, never markup. */
export function inline(text: string): string {
  const codes: string[] = [];
  let html = escape(text).replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
  // A link's text may break after each slash, as iOS breaks an address.
  const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text.replace(/\//g, '/<wbr>')}</a>`;
  html = html
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, text, href) => link(href, text))
    // A bare address is a link too, as SwiftUI's Markdown makes one.
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, before, href) => before + link(href, href))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<em>$2</em>');
  return html.replace(/\u0000(\d+)\u0000/g, (_, n) => `<code>${codes[Number(n)]}</code>`);
}
