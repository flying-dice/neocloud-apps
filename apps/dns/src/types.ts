// The API's shapes (app/main.luau, requirements/designs/002-dns-api.md) and the app's own state.

/** One name and one address the server answers with. A name with several addresses is several records. */
export interface DnsRecord {
  name: string;
  address: string;
  /** Also answers for every name under it (*.name). */
  subdomains: boolean;
}

/** The Docker that runs the server: its address (null: this machine), its version and the server's image. */
export interface DockerInfo {
  address: string | null;
  version?: string | null;
  image?: string | null;
}

/**
 * The server as the node reports it. `state`: running, stopped, restarting, absent or failed; `current`: false while it
 * runs with older settings; `busy`: a change under way (turning on or off, or being made again with new settings);
 * `docker_reachable`: false when Docker can't be reached; `supported`: false where this host can't run a server
 * (story 016); `problem`: Docker's own words, or null; `capabilities`: what the window may do besides names and settings
 * (`control`: turn it on and off and retry, `log`, `docker`).
 */
export interface Server {
  supported: boolean;
  enabled: boolean;
  state: 'running' | 'stopped' | 'restarting' | 'absent' | 'failed';
  port: number;
  current: boolean;
  busy?: 'on' | 'off' | 'remaking' | null;
  docker_reachable?: boolean;
  docker?: DockerInfo | null;
  problem: string | null;
  capabilities: string[];
}

export interface Settings {
  port: number;
  /** The upstream servers, comma-separated. */
  upstream: string;
  log_every: boolean;
}

export interface Board {
  server: Server;
  upstream: string[];
  records: DnsRecord[];
  settings: Settings;
}

/** The log: its lines, or null when the server has never run (no container yet). */
export interface LogResult {
  lines: string[] | null;
}

/** The server's state in the prototype's terms (requirements/prototype/Sources/Model.swift). */
export type Trouble = 'notRunning' | 'olderSettings' | 'restarting';
export type ServerState =
  | { kind: 'off' | 'turningOn' | 'turningOff' | 'answering' | 'remaking' | 'dockerUnreachable' | 'unavailable' }
  | { kind: 'trouble'; trouble: Trouble; reason: string | null };

/** What the person is told when the server is wanted on but not answering (006), or Docker can't be reached (010). */
export interface Problem {
  title: string;
  reason: string;
  note: string | null;
  choosesDocker: boolean;
}

export type Page = 'log' | 'port' | 'upstream' | 'docker';
/** What the rightmost panel (iPad), or the top of the stack (iPhone), shows. A name is known by its key. */
export type Open = { kind: 'name'; key: string } | { kind: 'page'; page: Page };
/** The iPhone's stack above the DNS page. */
export type Route = { kind: 'names' } | Open;

export type Field = 'name' | 'address';

/** New Name's typing, kept while the sheet is up. `touched`: the fields left or Returned in, whose problems may show. */
export interface Draft {
  name: string;
  address: string;
  subdomains: boolean;
  touched: Field[];
  /** A refusal from the node (a repeat, the 501st); cleared by the next change. */
  refusal: string | null;
  adding?: boolean;
}

export type Alert =
  | { kind: 'delete'; record: DnsRecord }
  | { kind: 'discard' }
  | { kind: 'notice'; title: string; message: string };

export interface AppState {
  board: Board | null;
  loaded: boolean;
  failed: boolean;
  query: string;
  /** iPhone: the stack above the DNS page. It opens on Names, with the DNS page one step back. */
  path: Route[];
  /** iPad: what the rightmost panel shows, whether the places column is out, and whether the item fills the window. */
  open: Open | null;
  placesShown: boolean;
  expanded: boolean;
  /** One column (a phone, a narrow window). */
  compact: boolean;
  draft: Draft | null;
  /** The sheet is on its way out. */
  closing: boolean;
  alert: Alert | null;
  /** Names removed by an agent or another window, kept so a detail open on one can say what went (story 015). */
  removed: Record<string, DnsRecord>;
  log: LogResult | null;
  /** The window's own change to the server, until the node reports it. */
  changing: 'on' | 'off' | null;
}
