// The backend's shapes (app/main.luau, requirements/designs/002-pages-api.md) and the app's own state.

/** The one web server container: how it is, the port hostnames share and the Docker it runs on. */
export interface Server {
  state: 'absent' | 'running' | 'restarting' | 'stopped';
  /** This machine's name, as a site's own-port address shows it (studio.local). */
  host: string;
  /** The running container matches the saved sites and settings. */
  current: boolean;
  /** A change is being applied: the container is being rebuilt. */
  rebuilding: boolean;
  sharedPort: number;
  /** Another machine's Docker (tcp://… or ssh://…), or null for this machine's. */
  docker: string | null;
  /** Whether that Docker answers. */
  dockerAnswering: boolean;
  /** Why the server isn't serving as it should, in Docker's words; null when nothing is wrong. */
  problem: string | null;
}

export interface Site {
  id: number;
  name: string;
  folder: string;
  /** 0: no port of its own. */
  port: number;
  hostnames: string[];
  enabled: boolean;
  /** Why it can't be served while it's on (its folder is missing); only this machine's Docker can say. */
  problem: string | null;
}

/** GET workspace/sites. `hosting: false`: this node offers no way to publish sites, and `reason` says why. A 501 says the same. */
export interface Board {
  hosting: boolean;
  reason?: string;
  server: Server | null;
  sites: Site[];
}

/** GET workspace/log: the server's last lines. */
export interface Log {
  lines: string[];
}

/** A site's values as the form sends them (POST workspace/sites, PATCH workspace/sites/<id>). */
export interface SiteFields {
  name: string;
  folder: string;
  port: number;
  hostnames: string[];
}

export type PlaceId = 'all' | 'on' | 'off' | 'missing' | 'log' | 'settings';
export type FieldId = 'name' | 'folder' | 'port' | 'hostnames';
export interface Issue { field: FieldId; message: string }
export interface Input { name: string; folder: string; port: string; hostnames: string }

/** New Site or Edit Site, while it is open. */
export interface SiteForm {
  /** The site being edited; null for a new one. */
  id: number | null;
  input: Input;
  original: Input;
  /** The node's refusal, kept while the value it is about is as it was refused. */
  refusal: Issue | null;
  refused: string;
  saving: boolean;
  /** Asking whether to discard the changes. */
  discarding: boolean;
  /** Sliding away. */
  closing: boolean;
}

/** A Settings value's own page, while it is open. */
export type SettingPage =
  | { kind: 'port'; draft: string }
  | { kind: 'docker'; choice: 'this' | 'another'; draft: string };

export type Load = 'loading' | 'ready' | 'failed' | 'unavailable';
