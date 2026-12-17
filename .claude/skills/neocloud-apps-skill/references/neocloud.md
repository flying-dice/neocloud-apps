# NeoCloud (the platform)

NeoCloud is one binary that hot-deploys Luau apps on the neoc VM, from a laptop to a cluster. Source: `~/Projects/neoc/crates/neocloud`; its `README.md` is the full manual (read it for anything not here) and `CLAUDE.md` in the neoc repo holds the handover and traps.

## An app

An app is a directory, `app/` in its repository:

```
app/
  neocloud.json        the manifest
  main.luau            the backend (the entry)
  public/index.html    the Framework7 page, served at /apps/<app>/
```

```json
{
  "name": "Notes",
  "version": "0.0.0-dev",
  "description": "An iPad-style notes app.",
  "entry": "main.luau",
  "vars": { "GREETING": "hello" },
  "crons": ["*/5 * * * *"],
  "queues": { "jobs": { "max_retries": 3 } },
  "apis": ["neocloud:http", "neocloud:kv", "neocloud:sql", "lib:json"],
  "resources": { "kv": { "registry": { "share": "*" } } },
  "bindings": { "APPS": { "kv": "apps/registry", "optional": true } }
}
```

`name`, `version` and `description` are for the catalog (CI stamps `version` from the tag). **`apis` is zero trust:** an app VM gets no modules, so list exactly the modules the code `require`s (`neocloud:*`, `std:*`, `lib:*`, `vnd:*`; including those required in helper modules), nothing extra. An undeclared or ungranted `require` fails with "<module> isn't granted to <app>"; an unknown or duplicate entry is refused at deploy. A catalog install asks the person to accept the declared modules (Environment page); a later release that adds a module is held as `needs-approval` until they accept it, so add modules deliberately. Same or fewer modules deploy as usual. Direct deploys: `neocloud deploy --grant-declared`; `neocloud dev` grants them itself. Only `public/` is served as static files; text files only (no binary assets in bundles yet, so use SVG or data URLs, or a CDN).

## The backend

```lua
local http = require("neocloud:http")
local sql = require("neocloud:sql")
local json = require("lib:json")

http.on_request(function(req)                     -- req.method, req.path, req.query, req:json(), req:text()
  if req.path == "/api/notes" and req.method == "GET" then
    -- reference first: Postgres builds the document, the handler hands the handle straight back
    return sql.query("SELECT coalesce(json_agg(n ORDER BY edited DESC), '[]') AS doc FROM notes n")
  end
  return http.response(404, { error = "Not found." })
end)
```

- **Reference first.** Requests, KV values, SQL rows and messages are `lib:json` handles onto one Rust-held document; never turn them into Lua tables. Build replies with `json.object()` / `json.array()`, or let Postgres build the whole document (`json_build_object`, `json_agg`).
- A handler returns a string, a `lib:json` handle, `http.response(status, body?, headers?)`, a small table, or `nil` (204).
- Modules: `neocloud:http`, `kv` (get/put with ttl/delete/list), `cache` (Valkey-shaped), `sql` (the app's own schema and role: query/exec/batch), `queue` (send/on_message), `cron` (on_schedule), `env` (vars then secrets), `node`. Plus `std:*`, most `lib:*` and some `vnd:*`; no filesystem, processes or sockets. Every one needs an entry in `apis` (and a grant).
- Keep the API under `/api/` and match routes yourself (a table of `"METHOD /api/path/:id"` → handler).
- **Errors** are `{ error = "plain words" }`, plus `code` (a stable number or string) and `data` (detail) when a caller needs to tell failures apart. Status: 400 for a malformed request (not JSON, missing field), 422 for a well-formed request the rules refuse (divide by zero, a name taken), 404, 405, 413 for a body over a limit, 500 only for a bug.
- **`lib:json`:** `json.object()` and `json.array()` make handles; an object has `:get(key)`, `:set(key, value)`, `:len()`; an array `:get(i)` (1-based), `:set(i, v)`, `:push(v)`, `:len()`; both have `:to_table()` (only when you truly need a table). Values set can be plain Lua values or other handles. A small reply can also be a plain table.
- Create the schema on first use in one `sql.batch` that starts with `SELECT pg_advisory_xact_lock(hashtext(current_schema()))`, so nodes starting together don't race. Never `pg_advisory_lock`: a session lock taken on one pooled connection and released on another never unlocks, and every later request times out.

**Luau traps:** there's no `utf8` library (use `lib:unicode`, `grapheme_count`); `string.lower` is ASCII-only, and so is Postgres `lower()` in the C locale (use `lower(x COLLATE pg_c_utf8)`); a table with a `nil` hole (`{ nil, x }`) breaks positional SQL params, so pass a sentinel and `coalesce`.

## Agent APIs

An operation for agents is an ordinary route under `/api/`, documented in the app's design page (its API proposal). Conventions:

- `GET /api/` describes the operations (method, path, input, result, errors), so an agent can discover them.
- Keep agent operations narrow and say so in the design (the notes agent API can list, read, create and append, never delete).
- Agents reach an app through NeoCloud's MCP endpoint (`/mcp`, tool `invoke_app` with `app`, `method`, `path`, `body`), or over plain HTTP. Nothing per-app needs registering for that.
- The page uses the same operations as agents where the design says results must match (one rule, one place: the backend).

## Resources and bindings

An app has its own KV, queues and SQL schema without declaring anything. To share, the owner declares named resources and opts in (`"share": "*"` or a list of apps, `"access": "read"` for read-only); others reach them through `bindings` (`"<owner>/<resource>"`) and `kv.bind("NAME")`, `sql.bind`, `queue.bind`. Bindings are checked at the binder's deploy (`"optional": true` skips that, and use fails with the reason instead), and an owner's deploy reloads its binders, so a revoked share stops at once.

## The desktop

`flying-dice/neocloud-apps` owns the `registry` namespace, shared with every app. To appear on the desktop, bind it and write an entry on load:

```json
"bindings": { "APPS": { "kv": "apps/registry", "optional": true } }
```

```lua
do
  local ok, problem = pcall(function()
    require("neocloud:kv").bind("APPS"):put("notes", {
      title = "Notes", url = "/apps/notes/", icon = "square_pencil",   -- a Framework7 Icons name
      color = "#f5b400", description = "Notes in folders, pinned and searchable.",
    })
  end)
  if not ok then print("not on the desktop: " .. tostring(problem)) end
end
```

Written on every load, so a new title or icon shows straight away. Optional, so the app also runs on a node without the desktop.

## Releasing

CI makes the archive; NeoCloud stays out of the pipeline. The template's `.gitlab-ci.yml`, on a tag `vX.Y.Z` (or `vX.Y.Z-pre`):

1. stamps `version` into `app/neocloud.json`;
2. `tar czf <app>-<version>.tar.gz -C app .`;
3. uploads it to the project's generic package registry;
4. creates the release with the package as an asset link (release-cli).

A prerelease tag (`v1.2.0-rc.1`) becomes a preview at `/apps/<app>@<revision>/`. To release a fix:

```sh
git add -A && git -c user.name=fd-shockwave-bot -c user.email=shockwave@flying-dice.com commit -m "fix: …"
git push origin main && git tag v1.5.4 && git push origin v1.5.4
# then wait for it to go live
until [ "$(curl -s http://127.0.0.1:8080/api/apps/notes/source | python3 -c 'import json,sys; print(json.load(sys.stdin)["live"])')" = v1.5.4 ]; do sleep 3; done
```

Versions: a fix bumps the patch, a visible feature or restyle the minor. The GitLab host is `https://gitlab.beluga-sirius.ts.net`, group `flying-dice`; the apps live in one project, `flying-dice/nc/neocloud-apps` (older notes below may still mention a project per app, `neocloud-<app>`). Use `glab` (or its MCP tools) for projects and pipelines.

## Installing from the catalog

In the console, **Projects → Add from releases**: the app name, GitLab with the host URL, the project (`flying-dice/neocloud-notes`), a token with `read_api` (the user's group access token covers every project), an asset pattern (`notes-*.tar.gz`), and auto-deploy on. Or through the API:

```sh
curl -X PUT http://127.0.0.1:8080/api/apps/notes/source -H 'content-type: application/json' \
  -d '{"kind":"gitlab","url":"https://gitlab.beluga-sirius.ts.net","location":"flying-dice/neocloud-notes","token":"…","asset":"notes-*.tar.gz","auto_deploy":true}'
```

The node polls every `--source-poll-secs` (the demo node: 15 s); the app's webhook (`/api/webhooks/<app>/<token>`, shown on its Releases page) only triggers a fetch. The app's log shows each step: release found, archive downloaded, deployed, loaded.

## Test locally

A scratch node with embedded Postgres, in the scratchpad, then deploy the working copy straight from disk:

```sh
S=<scratchpad>; cargo build -p neocloud   # once, in ~/Projects/neoc
~/Projects/neoc/target/debug/neocloud serve --listen 127.0.0.1:18500 --node scratch --data-dir $S/node > $S/node.log 2>&1 &
until curl -sf http://127.0.0.1:18500/api/healthz >/dev/null; do sleep 1; done
cd ~/Projects/neoc/crates/neocloud && NEOCLOUD_API=http://127.0.0.1:18500 bun scripts/deploy.ts notes <monorepo>/apps/notes/app
# http://127.0.0.1:18500/apps/notes/ ... then: pkill -f "listen 127.0.0.1:18500"
```

Give `deploy.ts` an absolute app path: it runs from `crates/neocloud`, so a relative one resolves there. A scratch node's control API accepts the token `dev-token` (the deploy script sends `NEOCLOUD_TOKEN`, defaulting to it). Use your own port and data dir if another session may be running a node.

**Checking the desktop entry locally:** a scratch node has no `apps` app, so the optional binding fails and the app logs `not on the desktop: …` (`GET /api/apps/<app>/logs`). To check the entry itself, deploy a stand-in owner (`{"files":{"main.luau":"return nil"},"resources":{"kv":{"registry":{"share":"*"}}}}` as app `apps` via `POST /api/apps/apps/deployments`), redeploy the app, then read `GET /api/apps/apps/kv?namespace=registry`.

Or `neocloud dev app/` for a node that redeploys on save. Keep the user's own node (`127.0.0.1:8080`, started by `~/.neocloud/demo/start.sh`) for released versions only; never deploy a working copy to it. Don't touch the DarkSpark compose stack (project `darkspark`, ports 8787/3000).
