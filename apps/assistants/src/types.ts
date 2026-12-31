// What Assistants works with: the registry's assistants as Chats' backend stores them (apps/chats/app/main.luau, in
// the API's JSON shapes), what a container assistant can be given, and the app's own state (store.svelte.ts).

export type AssistantKind = 'remote' | 'container' | 'program';

/** A Keychain item, named by its service and account (its value is never read here). */
export interface SecretRef { service: string; account: string }
/** An environment variable an assistant is given: a plain value, or a Keychain item. */
export interface EnvEntry { name: string; value?: string; secret?: SecretRef }

/** A registered assistant (an "agent" to the backend). A container assistant has no endpoint (null). */
export interface Assistant {
  id: number;
  kind: AssistantKind;
  name: string;
  endpoint: string | null;
  folder: string;
  image: string;
  command: string;
  skills_dir: string;
  env: EnvEntry[];
  skills: string[];
  notes: string;
  /** A data URL, when it has a picture. */
  picture?: string;
}

/** An assistant as the editor holds it: a new one has no id yet. */
export interface Draft {
  id: number | null;
  kind: AssistantKind;
  name: string;
  endpoint: string | null;
  image: string;
  command: string;
  folder: string;
  env: EnvEntry[];
  skills: string[];
  picture: string;
  notes: string;
  skills_dir?: string;
}

/** Whether this node can run a kind of assistant, and why not. */
export interface Provider { supported: boolean; reason?: string }
export type Providers = Partial<Record<AssistantKind, Provider>>;

/** What a container assistant can be given: the node's images, Keychain items and skills. */
export interface Choices { images: string[]; secrets: SecretRef[]; skills: string[] }

/** GET agents (Assistants reads the assistants and what this node can run). */
export interface Board { agents: Assistant[]; providers?: Providers }
/** GET agents/:id/check. */
export interface CheckResult { ok: boolean; problems?: unknown; notes?: unknown }
/** GET agents/:id/logs. */
export interface LogsResult { lines?: unknown; note?: string }

/** A list in Lists: every assistant, or one kind. */
export type Scope = 'all' | AssistantKind;

/** The form in front. */
export interface EditorState {
  draft: Draft;
  original: Draft;
  isNew: boolean;
  error: string;
  /** Animating away, before it leaves. */
  closing?: boolean;
  saving?: boolean;
}

/** A quick action under the card's header (Contacts' message, call, video, mail). */
export interface CardAction { title: string; symbol: string; disabled?: boolean; onselect: () => void }
/** An action row at the foot of the card. */
export interface CardRow { id: string; title: string; disabled?: boolean; onselect: () => void; testid?: string }

export type Alert =
  | { kind: 'discard' }
  | { kind: 'delete'; id: number }
  | { kind: 'notice'; title: string; message: string };

/** The logs sheet: its assistant, the lines (null while loading) and a note. */
export interface LogsState { id: number; lines: string[] | null; note: string }

export interface AppState {
  assistants: Assistant[];
  choices: Choices;
  /** Why the choices couldn't be read, or ''. */
  choicesError: string;
  providers: Providers;
  loaded: boolean;
  failed: string;
  /** The open list; null on a phone once Lists is popped back to. */
  scope: Scope | null;
  selected: number | null;
  compact: boolean;
  editor: EditorState | null;
  alert: Alert | null;
  logs: LogsState | null;
}
