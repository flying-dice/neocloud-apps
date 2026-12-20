// The backend's shapes (app/main.luau): GET workspace gives every project, issue and page as its table's row.

export type Status = 'todo' | 'doing' | 'done';
export type IssueType = 'task' | 'bug' | 'story';
export type Priority = 'low' | 'medium' | 'high';
/** How a project's statuses are seen: one after another, or side by side as a board (Reminders' View as Columns). */
export type Layout = 'list' | 'columns';
/** What the project's list shows. */
export type Segment = 'issues' | 'pages';

export interface Project { id: number; name: string; key: string }

export interface Issue {
  id: number;
  project_id: number;
  /** WEB-12: the project's key and its number, never reused. */
  key: string;
  title: string;
  description: string;
  type: IssueType;
  priority: Priority;
  status: Status;
  updated: string;
}

export interface Page {
  id: number;
  project_id: number;
  parent_id: number | null;
  title: string;
  /** Markdown. */
  body: string;
  updated: string;
  /** Goes up with every save, the person's or an agent's: a draft begun at one revision knows when another came. */
  revision: number;
}

export interface Workspace { projects: Project[]; issues: Issue[]; pages: Page[] }

/** What the rightmost panel (iPad) or a pushed screen (iPhone) shows. */
export type Item =
  | { kind: 'issue'; id: number }
  | { kind: 'page'; id: number }
  /** A page being written that isn't made until it is kept: at the top of the project, or under a page. */
  | { kind: 'newPage'; parent: number | null };

/** A page being edited: what was there when editing began, and what is typed now. */
export interface PageDraft {
  project: number;
  /** The page, or null for a new one. */
  id: number | null;
  parent: number | null;
  title: string;
  body: string;
  originalTitle: string;
  originalBody: string;
  /** The page's revision when editing began (or when the person last saw an agent's change). */
  revision: number;
  /** An agent wrote the page since editing began (story 021): the person is told, and Done keeps theirs. */
  changedElsewhere: boolean;
  /** The page was deleted elsewhere: it can't be kept, and the text stays to copy (story 015). */
  deletedElsewhere: boolean;
  saving: boolean;
}

/** What failed, and why, told in an alert (story 015). */
export interface Failure { title: string; message: string }

/** A search result: an issue or a page, with where it is. */
export interface Match { id: string; project: number; item: Item; title: string; detail: string }
