// The shapes the app works with: Docker's containers, stacks and resources and the app's recipes, as the backend
// (app/main.luau) answers them, and the app's own state.

/** A container's state, as the app tells them apart (story 001): Docker's `exited` and `dead` read as stopped. */
export type RunState = 'running' | 'restarting' | 'paused' | 'stopped' | 'created';

/** A published or exposed port, as Docker lists it. */
export interface PortRow { private_port: number; public_port?: number | null; type?: string; ip?: string | null }

/** A container in the list (GET workspace/containers). `pending`: Docker is starting or stopping it (story 005). */
export interface ContainerRow {
  id: string;
  name: string;
  image: string;
  state: string;
  status: string;
  ports?: PortRow[];
  labels?: Record<string, string> | null;
  pending?: 'start' | 'stop' | 'restart' | null;
}

export interface MountRow { type: 'volume' | 'bind' | string; source: string; target: string; read_only?: boolean }

/** A container's settings (GET workspace/containers/<id>): how it was started (story 004). */
export interface ContainerDetail extends ContainerRow {
  command?: string[] | string | null;
  entrypoint?: string[] | string | null;
  restart_policy?: string | null;
  restart_retries?: number | null;
  health?: string | null;
  mounts?: MountRow[] | number;
  networks?: string[];
  env?: string[];
  working_dir?: string;
  user?: string;
  hostname?: string;
  depends_on?: string[];
}

/** An image (GET workspace/images). `name` is null for a dangling image; `created` is Docker's words ("3 weeks ago"). */
export interface ImageRow { id: string; name: string | null; digest?: string; size: number; created: string; containers: string[] }
export interface VolumeRow { name: string; driver: string; created: string; mountpoint?: string; anonymous?: boolean; containers: string[] }
export interface NetworkRow {
  name: string; driver: string; subnet?: string | null; gateway?: string | null; internal?: boolean; attachable?: boolean;
  builtin?: boolean; containers: string[];
}
/** A pull Docker is doing: the reference and how far along (0 to 1). */
export interface Pull { reference: string; progress: number }

/** A recipe: an image name and its Dockerfile (GET recipes). `last`: its last build; `building` while one runs. */
export interface Recipe {
  id: number;
  name: string;
  dockerfile: string;
  last?: { result: 'succeeded' | 'failed'; when: string; error?: string } | null;
  building?: boolean;
  cancelled?: boolean;
  output?: string[];
}

/** What the node's Docker shares with the app (story 025), from the operations the backend offers (GET workspace/docker). */
export type Capability = 'control' | 'logs' | 'change' | 'images' | 'volumes' | 'networks' | 'build';

export interface DockerInfo { version: string; endpoint?: string; address?: string; operations: string[] }

export type PlaceId = 'all' | `stack:${string}` | 'images' | 'volumes' | 'networks' | 'recipes';
export type ItemKind = 'container' | 'image' | 'volume' | 'network' | 'recipe';
export interface Selection { kind: ItemKind; id: string }
/** A page pushed over the item: a container's logs, a recipe's build output. */
export interface Page { kind: 'logs' | 'output'; id: string }

/** A refusal from Docker, as an alert (story 019): what was being done, then Docker's words. Copy takes the words. */
export interface Failure { title: string; words: string; context?: string }

/** The container form's values, as typed (stories 007, 008, 009). */
export interface Pair { name: string; value: string }
export interface PortDraft { address: string; host: string; container: string; proto: 'tcp' | 'udp' }
export interface MountDraft { volume: boolean; source: string; target: string; readOnly: boolean }
export interface ContainerDraft {
  image: string; name: string; command: string; entrypoint: string;
  variables: Pair[]; ports: PortDraft[]; mounts: MountDraft[]; labels: Pair[];
  publishAll: boolean; network: string; restart: string; retries: string;
  workdir: string; user: string; hostname: string; start: boolean;
}
export type FormMode = 'create' | 'edit' | 'duplicate';

export type Sheet =
  | { kind: 'container'; mode: FormMode; id?: string; original: ContainerDraft; draft: ContainerDraft; closing?: boolean; saving?: boolean }
  | { kind: 'pull'; reference: string; closing?: boolean }
  | { kind: 'volume'; name: string; driver: string; labels: Pair[]; closing?: boolean }
  | { kind: 'network'; name: string; driver: string; subnet: string; gateway: string; internal: boolean; attachable: boolean; labels: Pair[]; closing?: boolean }
  | { kind: 'recipe'; id?: number; original: { name: string; dockerfile: string }; name: string; dockerfile: string; closing?: boolean }
  | { kind: 'connect'; address: string; closing?: boolean };

export type Alert =
  | { kind: 'failure'; failure: Failure }
  | { kind: 'refused'; title: string; message: string }
  | { kind: 'remove-container'; id: string }
  | { kind: 'remove-stack'; stack: string }
  | { kind: 'remove-image'; id: string }
  | { kind: 'remove-volume'; name: string }
  | { kind: 'remove-network'; name: string }
  | { kind: 'remove-recipe'; id: number }
  | { kind: 'prune-images' }
  | { kind: 'prune-volumes' }
  | { kind: 'recreate' }
  | { kind: 'discard' };

/** One of a card's action tiles (decision 008). */
export interface TileAction { title: string; symbol: string; enabled?: boolean; onselect: () => void }
