// What Chats works with: the backend's assistants, chats and their items (app/main.luau, in the API's JSON shapes),
// and the app's own state (store.svelte.ts): the sheets, alerts and drafts.

export type AssistantKind = 'remote' | 'container' | 'program';

/** A Keychain item, named by its service and account (its value is never read here). */
export interface SecretRef { service: string; account: string }
/** An environment variable an assistant is given: a plain value, or a Keychain item. */
export interface EnvEntry { name: string; value?: string; secret?: SecretRef }

/** A registered assistant (an "agent" to the backend). */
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

/** Whether this node can run a kind of assistant, and why not. */
export interface Provider { supported: boolean; reason?: string }
export type Providers = Partial<Record<AssistantKind, Provider>>;

export type Mode = 'Ask' | 'Accept Edits' | 'Auto' | 'Plan';
export type Effort = 'Low' | 'Medium' | 'High';

// ---- A chat's items, as the backend stores them ----
interface ItemBase { id: string; at?: string }
/** What the person sent. */
export interface UserItem extends ItemBase { kind: 'user'; text: string }
/** An assistant's reply, as Markdown; `from` names the assistant in a group. */
export interface AgentItem extends ItemBase { kind: 'agent'; text: string; from?: number }
/** A tool the assistant used. */
export interface ToolItem extends ItemBase { kind: 'tool'; title: string; from?: number }
export interface PlanEntry { content: string; status: 'pending' | 'in_progress' | 'completed' }
/** The assistant's plan, each step with its status. */
export interface PlanItem extends ItemBase { kind: 'plan'; entries?: PlanEntry[]; from?: number }
/** An option the assistant offers: its kind is the protocol's (allow_once, allow_always, reject…). */
export interface PermissionOption { id: string; label: string; kind: string }
/** A permission request: the option chosen (or 'stopped'), and the mode that chose it when the person didn't. */
export interface PermissionItem extends ItemBase {
  kind: 'permission';
  title: string;
  detail?: string;
  options: PermissionOption[];
  chosen?: string | null;
  mode?: string;
  from?: number;
}
export type ChatItem = UserItem | AgentItem | ToolItem | PlanItem | PermissionItem;

/** A transcript row: an item, or a run of one speaker's tool calls collapsed into one line (model.ts rows()). */
export interface ToolsRow { kind: 'tools'; id: string; tools: string[]; at?: string; from?: number }
export type TranscriptRow = Exclude<ChatItem, ToolItem> | ToolsRow;

/** A chat: its assistant (`agent`), other members in a group, what the person keeps about it, and its items (the
 *  list's summary has none until the chat itself is loaded). */
export interface Chat {
  id: number;
  title: string;
  agent: number;
  members: number[];
  updated: string;
  working: boolean;
  pinned: boolean;
  archived: boolean;
  deleted: boolean;
  unread: boolean;
  muted: boolean;
  mode: Mode;
  effort: Effort;
  items: ChatItem[];
}
/** A chat as the backend sends it: the list's summaries leave out the items. */
export type ChatDoc = Omit<Chat, 'items'> & { items?: ChatItem[] };
/** The fields PATCH can change. */
export type ChatFields = Partial<Pick<Chat, 'title' | 'pinned' | 'archived' | 'deleted' | 'unread' | 'muted' | 'members' | 'mode' | 'effort'>>;

/** GET agents: the assistants, the chats' summaries and what this node can run. */
export interface Board { agents: Assistant[]; chats: ChatDoc[]; providers?: Providers }

// ---- The app's state ----
export type FilterId = 'all' | 'working' | 'waiting' | 'unread' | 'archived' | 'deleted';
export interface Filter {
  id: FilterId;
  title: string;
  symbol: string;
  /** Messages' first column's three groups. */
  group: 0 | 1 | 2;
  matches: (chat: Chat) => boolean;
}

/** A sheet in front: which one, what it is about, and whether it is animating away. */
export type SheetRequest =
  | { kind: 'compose'; to?: number }
  | { kind: 'details'; chat: number }
  | { kind: 'card'; assistant: number; chat?: number }
  | { kind: 'add'; chat: number; closes?: SheetKind }
  | { kind: 'commands'; chat: number };
export type SheetKind = SheetRequest['kind'];
export type Sheet = SheetRequest & { closing: boolean };
export type SheetOf<K extends SheetKind> = Extract<Sheet, { kind: K }>;

export type Alert =
  | { kind: 'delete-chat'; chat: number }
  | { kind: 'delete-forever'; chats: number[] }
  | { kind: 'notice'; title: string; message: string };

/** A file attached to a draft, read as text. */
export interface Attachment { id: string; title: string; text: string }
/** Where a draft is kept: a chat's id, or 'new' for New Chat. */
export type DraftKey = number | 'new';

export interface AppState {
  assistants: Assistant[];
  providers: Providers;
  chats: Chat[];
  loaded: boolean;
  failed: string;
  /** The open filter; null on a phone once Filters is popped back to. */
  filter: FilterId | null;
  selected: number | null;
  compact: boolean;
  /** iPad: the conversation fills the window (its expand button), the Chats list and Filters hidden. */
  expanded: boolean;
  /** Select Chats: the ids picked, or null. */
  picking: number[] | null;
  /** Edit Pins: pinning and unpinning from the list, or false. */
  editingPins: boolean;
  sheets: Sheet[];
  alert: Alert | null;
  error: string;
  /** For New Chat, before there is a chat to keep them on. */
  effort: Effort;
  mode: Mode;
  /** Unsent text by chat id (or 'new'), and attachments. */
  drafts: Partial<Record<DraftKey, string>>;
  attachments: Partial<Record<DraftKey, Attachment[]>>;
}
