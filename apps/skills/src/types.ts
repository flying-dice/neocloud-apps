// The backend's shapes (app/main.luau) and the app's state.

/** A skill in the list (GET skills): its name and what SKILL.md's front matter says. */
export interface SkillSummary {
  id: number;
  name: string;
  description: string;
  version: string;
  tags: string[];
  /** Files besides SKILL.md. */
  count: number;
}

export interface SkillFile {
  id: number;
  skill_id: number;
  path: string;
  text: string;
  revision: number;
}

/** SKILL.md's front matter, as the backend reads it. */
export interface Metadata {
  tags: string[];
  description: string;
  version: string;
  is_front_matter: boolean;
  /** Why the front matter there is can't be read, and at which line. */
  problem?: string;
  /** The text after the front matter. */
  markdown: string;
  /** Every other field. */
  fields: Record<string, unknown>;
}

/** One skill with its files (GET skills/:id). */
export interface Skill {
  id: number;
  name: string;
  files: SkillFile[];
  metadata?: Metadata;
}

/** Where the list looks: every skill (`all`), or the skills carrying one tag. */
export type Place = { kind: 'all' } | { kind: 'tag'; tag: string };

/** How a Markdown file reads: rendered, or as its exact text. */
export type ReadMode = 'preview' | 'source';

/** A sheet asking for a name or a path. */
export type Form =
  | { kind: 'new-skill' }
  | { kind: 'rename-skill'; skill: number }
  | { kind: 'new-file'; skill: number }
  | { kind: 'rename-file'; skill: number; file: number };

export interface Editor {
  skill: number;
  file: number;
  path: string;
  /** The text as last saved, and its revision. */
  saved: string;
  revision: number;
  text: string;
  mode: 'write' | 'preview';
  saving: boolean;
  /** Going away: the sheet slides down, then the editor is dropped. */
  closing: boolean;
}

export type Alert =
  | { kind: 'delete-skill'; skill: number; name: string }
  | { kind: 'delete-file'; skill: number; file: number; path: string }
  | { kind: 'discard' }
  | { kind: 'notice'; title: string; message: string };

export interface AppState {
  skills: SkillSummary[];
  loaded: boolean;
  /** Why the skills didn't load, or ''. */
  failed: string;
  /** The place the list shows; null on a phone when the Library is on top. */
  place: Place | null;
  /** The open skill's id, and its files once loaded. */
  selected: number | null;
  skill: Skill | null;
  /** The file opened from the skill. */
  file: number | null;
  /** How each file was last read (a file not read before opens rendered). */
  modes: Record<number, ReadMode>;
  /** One column (a phone, a narrow window) or the columns side by side. */
  compact: boolean;
  /** iPad: the skill has the whole window. */
  expanded: boolean;
  form: (Form & { closing?: boolean }) | null;
  editor: Editor | null;
  alert: Alert | null;
}
