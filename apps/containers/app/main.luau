-- Containers: every container on this node's Docker Engine, plus image recipes.
--
-- Docker is reached directly through the native `bollard` module (`docker.luau`), on the node's dedicated engine socket.
-- The workspace lists, inspects, creates, starts, stops and restarts containers, reads their logs and lists images,
-- volumes and networks. Recipes are kept in the app's own database; building one is not supported yet (501).
local http = require("@neocloud/http")
local sql = require("@neocloud/sql")
local tracing = require("@neoc/tracing")
local image_reference = require("./image_reference")
local Docker = require("./docker")

-- Show up on the NeoCloud desktop (flying-dice/neocloud-apps owns the shared `registry` namespace and this app
-- allowlists its URI in neocloud.json). The entry updates whenever the app loads.
pcall(function()
	require("kv://apps/registry"):put("containers", {
		title = "Containers", url = "/apps/containers/", icon = "cube_box", color = "#0a6ea8",
		description = "Docker containers and image recipes.",
	})
end)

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

-- One Docker answer: `fn(docker)`'s result as JSON, or Docker's own error with its status.
local function answer(fn, status, timeout)
	local result, problem = Docker.run(fn, timeout)
	if problem then
		tracing.warn("Docker refused a request", { status = problem.status, error = problem.error })
		return refuse(problem.status, "docker", problem.error)
	end
	if result == nil then
		return refuse(404, "not-found", "No such container.")
	end
	return http.response(status or 200, result, NO_STORE)
end

local function read_form(req)
	local ok, form = pcall(function()
		return req:json():to_table()
	end)
	if not ok or type(form) ~= "table" or type(form.image) ~= "string" or form.image == "" then
		return nil
	end
	return form
end

-- /api/workspace/docker, /containers, /containers/<id>[/logs|/start|/stop|/restart], /images, /volumes, /networks.
local function docker_route(req, path)
	local method = req.method
	if path == "/docker" and method == "GET" then
		return answer(Docker.health)
	end
	if path == "/containers" and method == "GET" then
		return answer(function(docker)
			return { containers = Docker.list(docker) }
		end)
	end
	if path == "/containers" and method == "POST" then
		local form = read_form(req)
		if not form then
			return refuse(400, "invalid", "Send the new container as a JSON object with an image.")
		end
		return answer(function(docker)
			return { container = Docker.create(docker, form) }
		end, 201, 600)
	end
	local kind = path:match("^/(%a+)$")
	if (kind == "images" or kind == "volumes" or kind == "networks") and method == "GET" then
		return answer(function(docker)
			return { [kind] = Docker[kind](docker) }
		end)
	end
	local id, action = path:match("^/containers/(%x+)/?(%a*)$")
	if not id or #id < 12 or #id > 64 then
		return refuse(404, "not-found", "Not found.")
	end
	id = id:lower()
	if action == "" and method == "GET" then
		return answer(function(docker)
			local container = Docker.inspect(docker, id)
			return container and { container = container }
		end)
	end
	if action == "logs" and method == "GET" then
		return answer(function(docker)
			return { lines = Docker.logs(docker, id) }
		end)
	end
	if (action == "start" or action == "stop" or action == "restart") and method == "POST" then
		return answer(function(docker)
			Docker.must(docker[action .. "_container"](docker, id))
			return { container = Docker.row(docker, id) }
		end, 200, 60)
	end
	return refuse(405, "method", "That is not something this app does to a container.")
end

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
	if req.method == "GET" and req.path == "/api/health" then
		return { status = "ok" }
	end
	local path = req.path
	local docker_path = path:match("^/api/workspace(/.+)$")
	if docker_path and not docker_path:match("^/recipes") then
		local denied = authorize_workspace(req)
		if denied then
			return denied
		end
		return docker_route(req, docker_path)
	end
	if path:match("^/api/recipes/%d+/build$") then
		return refuse(501, "not-supported", "Building an image from a recipe is not supported yet.")
	end
	if path == "/api/recipes" or path:match("^/api/recipes/%d+$") then
		local denied = authorize_workspace(req)
		if denied then
			return denied
		end
	end
	if path == "/api/recipes" then
		setup()
		if req.method == "GET" then
			return document([[
				SELECT json_build_object('recipes', coalesce(json_agg(
					json_build_object('id', id, 'name', name) ORDER BY name, id
				), '[]'::json)) AS doc FROM image_recipes
			]])
		end
		if req.method == "POST" then
			return save(req)
		end
		return http.response(405, { error = "Use GET or POST for the recipes collection." }, { allow = "GET, POST" })
	end

	local raw_id = req.path:match("^/api/recipes/([1-9]%d*)$")
	local id = raw_id and #raw_id <= 10 and tonumber(raw_id)
	if id and id <= 2147483647 then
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
		if req.method == "DELETE" then
			local removed = sql.exec("DELETE FROM image_recipes WHERE id = $1", { id })
			if removed == 0 then
				return reply(404, "This recipe no longer exists.")
			end
			return http.response(204)
		end
		return http.response(405, { error = "Use GET, PUT or DELETE for an image recipe." }, { allow = "GET, PUT, DELETE" })
	end

	return reply(404, "Not found.")
end)
