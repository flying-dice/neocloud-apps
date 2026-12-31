# NeoCloud (the backend and deploys)

An app's backend is a Luau handler run by NeoC2's NeoCloud host. The host serves the built web UI from the app's
`public/` and hands every other request to the handler. The host's source and contract are in the NeoC2 repository
(`requirements/NEOCLOUD.md`); read it for anything not here.

## The app folder

```
app/
  neocloud.json        the manifest
  main.luau            the handler (the entry), with helper modules beside it
```

```json
{
  "app": "notes",
  "name": "Notes",
  "version": "0.0.0-dev",
  "description": "Plain-text notes in folders.",
  "entry": "main.luau",
  "apis": ["@neocloud/http", "@neocloud/sql", "@neocloud/json"],
  "resource_allowlist": ["kv://apps/registry"]
}
```

- **The manifest's fields** are `app`, `name`, `version`, `description`, `entry`, `apis`, `vars`, `resources` (only the
  launcher's) and `resource_allowlist`. Any other, such as `exports`, is refused, and so is a `loom.config.luau`.
- **`apis` is zero trust.** An app gets no modules it doesn't list: name exactly those the code `require`s, helper
  modules included. There are nine: `@neocloud/http`, `@neocloud/json`, `@neocloud/sql`, `@neocloud/kv`,
  `@neocloud/env`, `@neocloud/log`, `@neocloud/url`, `@neocloud/uuid` and `@neocloud/unicode`.
- **Helper files** are required by their path from the file that asks (`require("./text")`), as one plain text.
- **`resource_allowlist`** can only name `kv://apps/registry`, the launcher's registry.
- **What the host doesn't have:** native modules, `@lute`, `@std`, `@neoc/*`, Docker, terminals, processes, services,
  files of the server, outgoing connections, queues, and calls between apps. An operation that needs one answers 501,
  before any side effect, with what is missing in plain words; it never pretends to succeed or returns made-up data. The
  app's README lists what is unavailable.
- **No secrets.** The host has no store for them: don't keep one in SQL, KV or `vars`.

## The handler

```lua
local http = require("@neocloud/http")
local sql = require("@neocloud/sql")

http.on_request(function(req)                     -- req.method, req.path, req.query, req:json(), req:header(name)
  if req.method == "GET" and req.path == "/api/health" then
    return { status = "ok" }
  end
  if req.method == "GET" and req.path == "/api/notes" then
    local rows = sql.query("SELECT coalesce(json_agg(n ORDER BY edited DESC), '[]') AS doc FROM notes n")
    return rows:get(1):get("doc")
  end
  return http.response(404, { error = "Not found." })
end)
```

- Keep the API under `/api/`, with `GET /api/health`. Match routes yourself.
- A handler returns a string, a JSON handle, `http.response(status, body?, headers?)`, a small table, or `nil` (204).
- **Reference first.** Request bodies, KV values and SQL rows are `@neocloud/json` handles onto one document held outside
  Lua; don't turn them into tables unless you must. Build replies with `json.object()` and `json.array()`, or let
  Postgres build the whole document (`json_build_object`, `json_agg`). An empty Lua table goes out as `{}`; send
  `json.array()` for an empty list.
- **Errors** are `{ error = "plain words" }`, plus `code` and `data` when a caller must tell failures apart. 400 for a
  malformed request, 422 for one the rules refuse, 404, 405, 409 for a conflict, 413 for a body over a limit, 501 for
  what the host can't do, 500 only for a bug.
- **Writes from the page** carry a same-origin header the handler checks (`x-pwadebug: log` in PWA Debug), so another
  origin can't write.
- **Schema** on first use, in one `sql.batch` that starts with `SELECT pg_advisory_xact_lock(hashtext(current_schema()))`.
  Never `pg_advisory_lock`: a session lock on one pooled connection never unlocks from another. What a version writes with
  SQL or KV stays, also if its deployment fails or is rolled back, so a schema change must suit the version before too.
- **Luau traps:** no `utf8` library (`@neocloud/unicode`); `string.lower` and Postgres `lower()` in the C locale are
  ASCII-only (`lower(x COLLATE pg_c_utf8)`); a `nil` hole in a parameter table breaks positional SQL parameters (pass
  `json.null`).
- **Limits:** 2,000 files and 8 MiB for an app with `public/`; 10 seconds to start, and for each request and SQL
  statement; 256 KiB for a KV value, and KV has no `list`. The rest are in the host's contract.

## Operations for agents

An operation for agents is an ordinary route under `/api/`. Keep agent operations narrow (read, and only the writes a
story asks for) and make the page use the same routes where results must match.

## On the launcher

The launcher (`apps/desktop`, app id `apps`) owns the `registry` KV namespace. Every app appears on it by writing its
entry, under its own id, as it starts (at the top of `main.luau`, not on the first request), and runs on without it:

```lua
do
  local ok, problem = pcall(function()
    require("kv://apps/registry"):put("notes", {
      title = "Notes", url = "/apps/notes/", icon = "square_pencil",
      color = "#f5b400", description = "Notes in folders, pinned and searchable.",
    })
  end)
  if not ok then print("not on the desktop: " .. tostring(problem)) end
end
```

The `put` fails until the launcher is live, so deploy `desktop` first or in the same command. Deploy an app again if it
started before that.

## Running it on your computer

Build the server with `cargo build -p neocloud` in a checkout of NeoC2's current `main`. Then `neocloud dev
apps/<name>/app` answers the app's API at `http://127.0.0.1:8080/apps/<name>/`. SQL needs `NEOCLOUD_DATABASE_URL`; give it
a PostgreSQL of its own, because `dev` with a server's database uses that server's data. An app whose `vite.config.js`
reads `<NAME>_API_ORIGIN` shows its page on that API: `NOTES_API_ORIGIN=http://127.0.0.1:8080 bun run dev`.

## Deploying

The whole repo carries one version. From the root, with app folder names in place of `--all` for only those:

- `bun run neoc2:test` runs the deploy tool's tests, offline.
- `bun run neoc2:stage -- --target dev --all` builds the apps, checks them against what the host offers and writes
  `build/neoc2/dev/<id>.tar.gz` for each. It needs no server and no token.
- `bun run neoc2:deploy -- --target dev --all` stages them again, uploads them, the launcher first, and checks that each
  is live. **Only a person starts it**: no CI job deploys.
- `--target` is `dev` or `main`, two separate servers with their own PostgreSQL, and has no default. The settings
  (`NEOC2_DEV_ORIGIN`, `NEOC2_DEV_TOKEN`, `NEOC2_MAIN_ORIGIN`, `NEOC2_MAIN_TOKEN`) come from the environment or `.env`;
  AGENTS.md says which a target needs. Never commit them.
- A new app is added to `APPS` in `scripts/neoc2-stage.mjs`; the tool refuses a folder that isn't there.
