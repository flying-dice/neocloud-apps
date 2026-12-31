-- Containers: the person's image recipes, kept in the app's own database.
--
-- This host gives apps no Docker. `GET /api/workspace/docker` says so (`supported = false`, no operations, and why), and
-- every operation on containers, stacks, images, volumes, networks and builds answers 501 before anything happens.
local http = require("@neocloud/http")
local json = require("@neocloud/json")
local sql = require("@neocloud/sql")
local image_reference = require("./image_reference")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("containers", {
			title = "Containers", url = "/apps/containers/", icon = "cube_box", color = "#0a6ea8",
			description = "Image recipes, and containers on hosts that share their Docker.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local LARGEST_REQUEST = 262144

local setup_done = false

local function setup()
	if setup_done then
		return
	end
	sql.batch({
		{ sql = "SELECT pg_advisory_xact_lock(hashtext(current_schema()))" },
		{ sql = [[
			CREATE TABLE IF NOT EXISTS image_recipes (
				id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
				name text NOT NULL,
				image_key text NOT NULL CONSTRAINT image_recipes_image_key UNIQUE,
				dockerfile text NOT NULL
			)
		]] },
	})
	setup_done = true
end

local function reply(status, text, field)
	return http.response(status, { error = text, field = field })
end

local function read_recipe(req)
	if req:length() > LARGEST_REQUEST then
		return nil, reply(413, "The recipe is too large. Use a Dockerfile of less than 256 KB.", "dockerfile")
	end
	local ok, name, dockerfile = pcall(function()
		local body = req:json()
		return body:get("name"), body:get("dockerfile")
	end)
	if not ok then
		return nil, reply(400, "Send the image name and Dockerfile as a JSON object.")
	end
	if type(name) ~= "string" then
		return nil, reply(400, "Enter a valid Docker image name such as workspace/app:latest.", "name")
	end
	name = name:match("^%s*(.-)%s*$")
	local key = image_reference.normalised_tag(name)
	if not key then
		return nil, reply(400, "Enter a valid Docker image name such as workspace/app:latest.", "name")
	end
	if type(dockerfile) ~= "string" or not dockerfile:find("%S") then
		return nil, reply(400, "Enter a Dockerfile.", "dockerfile")
	end
	if dockerfile:find("\0", 1, true) then
		return nil, reply(400, "The Dockerfile cannot contain a null character.", "dockerfile")
	end
	return { name = name, key = key, dockerfile = dockerfile }
end

local function first(statement, params)
	local rows = sql.query(statement, params)
	return rows:get(1)
end

local function document(statement, params)
	local row = first(statement, params)
	return row and row:get("doc")
end

local NO_STORE = { ["cache-control"] = "no-store" }

local function refuse(status, code, text)
	return http.response(status, { error = text, code = code }, NO_STORE)
end

local function authorize_workspace(req)
	local fetch_site = req:header("sec-fetch-site")
	local message = "Send this change from the Containers workspace."
	if fetch_site and fetch_site ~= "same-origin" and fetch_site ~= "none" then
		return refuse(403, "workspace-origin", message)
	end
	-- The custom header makes cross-origin browser writes require a CORS preflight.
	if req.method ~= "GET" and req.method ~= "HEAD" and req:header("x-workspace-request") ~= "1" then
		return refuse(403, "workspace-request", message)
	end
	return nil
end

-- ---- Docker, which this host doesn't give ----

local NO_DOCKER = "This NeoCloud host gives apps no Docker, so there are no containers, images, volumes or networks to show. "
	.. "Your recipes are kept under Recipes."

-- Each operation of the workspace: its method, its path after /api/workspace, and what can't be done.
local DOCKER_OPERATIONS = {
	{ "PUT", "^/docker$", "Another Docker can’t be chosen" },
	{ "GET", "^/containers$", "Containers can’t be listed" },
	{ "POST", "^/containers$", "The container was not created" },
	{ "GET", "^/containers/%x+$", "The container can’t be read" },
	{ "PUT", "^/containers/%x+$", "The container was not changed" },
	{ "DELETE", "^/containers/%x+$", "The container was not removed" },
	{ "GET", "^/containers/%x+/logs$", "The logs can’t be read" },
	{ "POST", "^/containers/%x+/start$", "The container was not started" },
	{ "POST", "^/containers/%x+/stop$", "The container was not stopped" },
	{ "POST", "^/containers/%x+/restart$", "The container was not restarted" },
	{ "POST", "^/stacks/[^/]+/start$", "The stack was not started" },
	{ "POST", "^/stacks/[^/]+/stop$", "The stack was not stopped" },
	{ "POST", "^/stacks/[^/]+/restart$", "The stack was not restarted" },
	{ "DELETE", "^/stacks/[^/]+$", "The stack was not removed" },
	{ "GET", "^/images$", "Images can’t be listed" },
	{ "POST", "^/images/pull$", "The image was not pulled" },
	{ "POST", "^/images/pull/cancel$", "There is no pull to cancel" },
	{ "POST", "^/images/prune$", "No image was removed" },
	{ "DELETE", "^/images/[^/]+$", "The image was not removed" },
	{ "GET", "^/volumes$", "Volumes can’t be listed" },
	{ "POST", "^/volumes$", "The volume was not created" },
	{ "POST", "^/volumes/prune$", "No volume was removed" },
	{ "DELETE", "^/volumes/[^/]+$", "The volume was not removed" },
	{ "GET", "^/networks$", "Networks can’t be listed" },
	{ "POST", "^/networks$", "The network was not created" },
	{ "DELETE", "^/networks/[^/]+$", "The network was not removed" },
}

local function not_supported(what)
	return refuse(501, "not-supported", what .. ": this NeoCloud host gives apps no Docker.")
end

local function docker_route(method, path)
	if path == "/docker" and method == "GET" then
		return http.response(200, {
			supported = false, reason = NO_DOCKER, operations = json.array():to_table(), docker = json.null,
		}, NO_STORE)
	end
	local is_known = path == "/docker"
	for _, operation in DOCKER_OPERATIONS do
		if path:match(operation[2]) then
			is_known = true
			if operation[1] == method then
				return not_supported(operation[3])
			end
		end
	end
	if is_known then
		return refuse(405, "method", "That method isn’t allowed here.")
	end
	return refuse(404, "not-found", "Not found.")
end

-- ---- recipes ----

local function save(req, id)
	local recipe, problem = read_recipe(req)
	if not recipe then
		return problem
	end

	if not id then
		local doc = document([[
			INSERT INTO image_recipes (name, image_key, dockerfile) VALUES ($1, $2, $3)
			ON CONFLICT (image_key) DO NOTHING
			RETURNING json_build_object('id', id, 'name', name, 'dockerfile', dockerfile) AS doc
		]], { recipe.name, recipe.key, recipe.dockerfile })
		if not doc then
			return reply(409, "A recipe already uses this image name.", "name")
		end
		return http.response(201, doc)
	end

	local ok, doc = pcall(document, [[
		UPDATE image_recipes SET name = $1, image_key = $2, dockerfile = $3 WHERE id = $4
		RETURNING json_build_object('id', id, 'name', name, 'dockerfile', dockerfile) AS doc
	]], { recipe.name, recipe.key, recipe.dockerfile, id })
	if not ok then
		if tostring(doc):find("image_recipes_image_key", 1, true) then
			return reply(409, "A recipe already uses this image name.", "name")
		end
		error(doc)
	end
	if not doc then
		return reply(404, "This recipe no longer exists.")
	end
	return doc
end

http.on_request(function(req)
	local path = req.path
	if path == "/api/health" then
		if req.method ~= "GET" then
			return http.response(405, { error = "Use GET for the health check." }, { allow = "GET" })
		end
		return { status = "ok" }
	end
	local docker_path = path:match("^/api/workspace(/.+)$")
	if docker_path then
		return authorize_workspace(req) or docker_route(req.method, docker_path)
	end
	if path == "/api/recipes" or path:match("^/api/recipes/%d+$") or path:match("^/api/recipes/%d+/build$") then
		local denied = authorize_workspace(req)
		if denied then
			return denied
		end
	end
	if path:match("^/api/recipes/%d+/build$") then
		if req.method == "POST" then
			return not_supported("The image was not built")
		elseif req.method == "DELETE" then
			return not_supported("There is no build to cancel")
		end
		return http.response(405, { error = "Use POST or DELETE for a recipe's build." }, { allow = "POST, DELETE" })
	end
	if path == "/api/recipes" then
		if req.method == "GET" then
			setup()
			return document([[
				SELECT json_build_object('recipes', coalesce(json_agg(
					json_build_object('id', id, 'name', name) ORDER BY name, id
				), '[]'::json)) AS doc FROM image_recipes
			]])
		end
		if req.method == "POST" then
			setup()
			return save(req)
		end
		return http.response(405, { error = "Use GET or POST for the recipes collection." }, { allow = "GET, POST" })
	end

	local raw_id = path:match("^/api/recipes/([1-9]%d*)$")
	local id = raw_id and #raw_id <= 10 and tonumber(raw_id)
	if id and id <= 2147483647 then
		if req.method ~= "GET" and req.method ~= "PUT" and req.method ~= "DELETE" then
			return http.response(405, { error = "Use GET, PUT or DELETE for an image recipe." }, { allow = "GET, PUT, DELETE" })
		end
		setup()
		if req.method == "GET" then
			local doc = document([[
				SELECT json_build_object('id', id, 'name', name, 'dockerfile', dockerfile) AS doc
				FROM image_recipes WHERE id = $1
			]], { id })
			return doc or reply(404, "This recipe no longer exists.")
		end
		if req.method == "PUT" then
			return save(req, id)
		end
		local removed = sql.exec("DELETE FROM image_recipes WHERE id = $1", { id })
		if removed == 0 then
			return reply(404, "This recipe no longer exists.")
		end
		return http.response(204)
	end

	return reply(404, "Not found.")
end)
