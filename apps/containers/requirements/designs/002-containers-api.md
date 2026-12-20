---
type: design
---

# Containers API

The operations agents use (stories 021, 022, 024), offered by the app as NeoCloud tools. They observe, and they start,
stop and restart; they never create, edit, remove, prune, pull or build anything
([decision 007](../decisions/007-agents-observe-and-restart.md)). Every failure is one sentence: Docker's words when
Docker refused, or the app's when the thing named doesn't exist.

## API proposal

### Types

| Type | Fields |
| --- | --- |
| Container | `name`, `image`, `state` (`running`, `restarting`, `paused`, `exited`, `created`), `status` (Docker's words, "Up 3 hours"), `ports` (`["8080→80/tcp", "5432/tcp"]`), `stack` (or null) |
| Image | `reference` (or null when dangling), `id`, `size` (bytes), `created` (ISO 8601), `containers` (count) |
| Volume | `name`, `driver`, `created`, `containers` (count) |
| Network | `name`, `driver`, `subnet` (or null), `containers` (count), `builtIn` |

### Operations

| Operation | Input | Result | Fails when |
| --- | --- | --- | --- |
| `list_containers` | `{ "stack": "notes" }` (optional) | `{ "docker": "27.4.1", "containers": [{ "name": "notes-db", "image": "postgres:17", "state": "running", "status": "Up 3 hours (healthy)", "ports": ["5432/tcp"], "stack": "notes" }] }` | Docker is unreachable: "Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?"; the stack doesn't exist: "There's no stack called “notes”." |
| `container_logs` | `{ "name": "notes-db", "lines": 200 }` (`lines` 1 to 2000, default 200) | `{ "text": "…", "truncated": true }` | No such container: "There's no container called “notes-db”."; `lines` out of range: "Lines is a whole number from 1 to 2000." |
| `list_images` | `{}` | `{ "images": [{ "reference": "postgres:17", "id": "sha256:e1f0…", "size": 459276288, "created": "2026-11-29T10:12:00Z", "containers": 1 }] }` | Docker is unreachable |
| `list_volumes` | `{}` | `{ "volumes": [{ "name": "notes-data", "driver": "local", "created": "2026-11-29T10:14:00Z", "containers": 1 }] }` | Docker is unreachable |
| `list_networks` | `{}` | `{ "networks": [{ "name": "notes_default", "driver": "bridge", "subnet": "172.20.0.0/16", "containers": 2, "builtIn": false }] }` | Docker is unreachable |
| `start_container` | `{ "name": "redis-dev" }` | `{ "name": "redis-dev", "state": "running", "status": "Up less than a second" }` | No such container; Docker refuses: "Error response from daemon: … port is already allocated" |
| `stop_container` | `{ "name": "notes-web" }` (Docker stops it forcibly after 10 seconds) | `{ "name": "notes-web", "state": "exited", "status": "Exited (0) less than a second ago" }` | No such container; Docker refuses |
| `restart_container` | `{ "name": "notes-web" }` | `{ "name": "notes-web", "state": "running", "status": "Up less than a second" }` | No such container; Docker refuses |
| `start_stack` | `{ "stack": "notes" }` | `{ "started": ["notes-db", "notes-web"] }` (dependency order) | No such stack; Docker refuses one: "Couldn't start “notes-web”: …", and the rest are left as they were |
| `stop_stack` | `{ "stack": "notes" }` | `{ "stopped": ["notes-web", "notes-db"] }` (reverse order) | No such stack; Docker refuses one |
| `restart_stack` | `{ "stack": "notes" }` | `{ "stopped": ["notes-web", "notes-db"], "started": ["notes-db", "notes-web"] }` | No such stack; the first refusal, in Docker's words |

The five list and log operations are read-only. Anyone looking at the app sees an agent's change without a refresh
(story 020).

## Related

- Story: [Observe as an agent](../stories/021-observe-as-an-agent.md)
- Story: [Start, stop and restart as an agent](../stories/022-control-as-an-agent.md)
- Story: [Restart a stack as an agent](../stories/024-agents-restart-a-stack.md)
- Decision: [Agents observe and restart, nothing more](../decisions/007-agents-observe-and-restart.md)
- Design: [Containers](001-containers.md)
