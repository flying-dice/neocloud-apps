# NeoCloud (the backend and deploys)

An app's backend is a Luau handler run by NeoCloud on the neoc VM. NeoCloud serves the built web UI from the app's
`public/` and hands every other request to the handler. The platform's own source and manual are in `~/Projects/neoc`;
read it for anything not here.

## The app folder

```
app/
  neocloud.json        the manifest
  main.luau            the handler (the entry), with helper modules beside it
  loom.config.luau     the package: runtime, entry, native modules it may load, targets
```

```json
{
  "app": "assistants",
  "name": "Assistants",
  "version": "0.0.0-dev",
  "description": "Add and register assistants, remote or in a container, as Contacts keeps people.",
  "entry": "main.luau",
  "apis": ["neocloud:http", "@neoc/json"],
  "resource_allowlist": ["kv://apps/registry"]
}
```

- **`apis` is zero trust.** An app gets no modules it doesn't list: name exactly those the code `require`s, helper
  modules included (`neocloud:http`, `neocloud:sql`, `neocloud:kv`, `neocloud:queue`, `neocloud:env`, `@neoc/json`,
  `@neoc/unicode`, `@neoc/url`, `@neoc/task` …). Nothing extra.
- **`resource_allowlist`** names what the app reaches outside itself: `kv://apps/registry` (the launcher's registry) and
  other apps' exports (`ipc://keychain/secrets_get`). Only Keychain holds secrets; other apps ask it through that
  export.
- **Native modules** (`bollard` for Docker, `agent_client_protocol`, `portable_pty`, `keyring`, `sysinfo`,
  `service_manager` …) are allowed in `loom.config.luau` (`neoc.allow`) and required as `@<module>`. The deploy puts
  each allowed module's library in the package (pinned in `scripts/deploy.mjs`).

## The handler

```lua
local http = require("neocloud:http")
local sql = require("neocloud:sql")

http.on_request(function(req)                     -- req.method, req.path, req.query, req:json(), req:header(name)
  if req.method == "GET" and req.path == "/api/notes" then
    return sql.query("SELECT coalesce(json_agg(n ORDER BY edited DESC), '[]') AS doc FROM notes n")
  end
  return http.response(404, { error = "Not found." })
end)
```

- Keep the API under `/api/`, with `GET /api/health`. Match routes yourself.
- A handler returns a string, a JSON handle, `http.response(status, body?, headers?)`, a small table, or `nil` (204).
- **Reference first.** Request bodies, KV values and SQL rows are `@neoc/json` handles onto one document held outside
  Lua; don't turn them into tables unless you must. Build replies with `json.object()` and `json.array()`, or let
  Postgres build the whole document (`json_build_object`, `json_agg`). An empty Lua table goes out as `{}`; send
  `json.array()` for an empty list.
- **Errors** are `{ error = "plain words" }`, plus `code` and `data` when a caller must tell failures apart. 400 for a
  malformed request, 422 for one the rules refuse, 404, 405, 409 for a conflict, 413 for a body over a limit, 500 only
  for a bug. Pass a dependency's own words on unchanged (Docker's, for example), after a sentence naming what was being
  done.
- **Writes from the page** carry a same-origin header the handler checks (`x-workspace-request: 1` in Containers), so
  another origin can't write.
- **Schema** on first use, in one `sql.batch` that starts with `SELECT pg_advisory_xact_lock(hashtext(current_schema()))`.
  Never `pg_advisory_lock`: a session lock on one pooled connection never unlocks from another.
- **Luau traps:** no `utf8` library (`@neoc/unicode`); `string.lower` and Postgres `lower()` in the C locale are
  ASCII-only (`lower(x COLLATE pg_c_utf8)`); a `nil` hole in a parameter table breaks positional SQL parameters (pass a
  sentinel and `coalesce`).

## Operations for agents

An operation for agents is an ordinary route under `/api/`. Keep agent operations narrow (read, and only the writes a
story asks for) and make the page use the same routes where results must match. An app can also export operations to
other apps (`ipc://<app>/<export>`), allowlisted by the caller.

## On the launcher

The launcher (`apps/desktop`, app id `apps`) owns the `registry` KV namespace. An app appears on it by writing its entry
every time it loads, and runs on without it:

```lua
do
  local ok, problem = pcall(function()
    require("kv://apps/registry"):put("assistants", {
      title = "Assistants", url = "/apps/assistants/", icon = "person_crop_circle",
      color = "#636366", description = "Add and register assistants, remote or in a container, as Contacts keeps people.",
    })
  end)
  if not ok then print("not on the desktop: " .. tostring(problem)) end
end
```

Deleting an app leaves its entry behind; the next deploy run (`scripts/deploy.mjs`) finds it and has the desktop
remove it.

## Deploying

The whole repo carries one version. Deploys run `scripts/deploy.mjs`, locally and in CI: it
seals each app's `app/` folder and its build into one package (`.app.ntar`) with the pinned `neoc` CLI, uploads it, and
waits until the listener serves the new revision. An app without `loom.config.luau` gets a default one.

- `bun run deploy:dev` (root) deploys the apps changed since `origin/main` to the dev namespace (`dev~<app>`);
  `bun run deploy:dev -- <app> …` names them; `--dry-run` and `--seal-only` stop before the upload.
- `bun run deploy:main` deploys to the main namespace (bare app ids).
- `VOS_DEV_HOST` and `NEOCLOUD_API_TOKEN` come from `.env` (copy `.env.example`; never commit it).
- A merge request or a push to `main` deploys the apps it changed to the dev namespace.
