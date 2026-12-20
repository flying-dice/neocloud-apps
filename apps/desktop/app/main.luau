-- The NeoCloud desktop (a Svelte page with no UI framework, built into public/): every app that registers itself, opened
-- in windows.
--
-- This app owns the `registry` KV namespace and shares it with every app ("share": "*" in neocloud.json). An app
-- appears on the desktop by allowlisting the registry URI and writing its entry under its own name:
--
--   "resource_allowlist": ["kv://apps/registry"]
--
--   require("kv://apps/registry"):put("notes", { title = "Notes", url = "/apps/notes/", icon = "pencil", color = "#f7b500" })
--
-- An entry: `title` and `url` (where its window opens), and optionally `icon` (a launcher symbol name such as pencil or square_pencil), `color` (the
-- icon's background, any CSS colour) and `description`. Deleting the key takes the app off the desktop.
local env = require("neocloud:env")
local http = require("neocloud:http")
local kv = require("neocloud:kv")
local node = require("neocloud:node")
local registry = require("kv://apps/registry")

-- A deleted app's entry outlives it. The deploy (scripts/deploy.mjs) finds entries whose app the node no longer has,
-- with the operator's API, and seals their keys into this revision as REGISTRY_ORPHANS, one per line. They are removed
-- once per revision, so an app made again later under the same name keeps its entry. No route deletes.
do
	local PRUNED = "registry-pruned-revision" -- the revision whose orphans are gone
	local orphans, revision = env.get("REGISTRY_ORPHANS"), node.revision()
	if orphans and kv.get(PRUNED) ~= revision then
		local ok, problem = pcall(function()
			for key in string.gmatch(orphans, "[^\n]+") do
				registry:delete(key)
			end
			kv.put(PRUNED, revision)
		end)
		if not ok then print("could not remove orphaned registry entries: " .. tostring(problem)) end
	end
end

http.on_request(function(req)
	if req.path == "/api/apps" and req.method == "GET" then
		-- the registry as it is: one lib:json array of { key, value }, never unpacked into tables
		return registry:list({ limit = 1000 })
	end
	return http.response(404, { error = "not found", path = req.path })
end)
