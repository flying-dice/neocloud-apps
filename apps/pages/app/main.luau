-- Pages: publish a folder of static files under this node's Pages root, read-only, through nginx on a loopback port.
--
-- Docker is reached directly through the native `bollard` module, on the node's dedicated engine socket. Each site is one
-- nginx container, named `<owner>-site-<id>`, whose labels are the only store: `pages.owner`, `pages.id`, `pages.name`,
-- `pages.folder` and `pages.port`. The sites the former provider published carry the same labels and are adopted as they are.
local http = require("@neocloud/http")
local json = require("@neoc/json")
local tracing = require("@neoc/tracing")
local bollard = require("@bollard")

-- This node's Pages: the owner label, the folders it publishes and its ports differ by namespace, and the deploy sets
-- the NAMESPACE variable ("main", else dev). The pinned nginx and the network are shared.
local main = require("@neocloud/env").get("NAMESPACE") == "main"
local OWNER = main and "nc-pages-main" or "nc-pages-dev"
local ROOT = main and "/srv/neocloud/main" or "/srv/neocloud/dev"
local FIRST_PORT, LAST_PORT = 18900, 18909
if not main then FIRST_PORT, LAST_PORT = 18910, 18919 end
local IMAGE = "nginx@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10"
local NETWORK = "nc-pages"
local DOCKER = { host = "unix:///run/neocloud-docker/docker.sock", timeout = 60 }
local WEB_ROOT = "/usr/share/nginx/html"
local MAX_SITES, MAX_NAME, MAX_FOLDER, MAX_BODY = 100, 80, 1024, 16384

-- Show up on the NeoCloud desktop. The desktop owns the shared `registry` namespace and this app's neocloud.json
-- allowlists exactly `kv://apps/registry`. The entry is written again on every load.
local registered, why_not = pcall(function()
	require("kv://apps/registry"):put("pages", {
		title = "Pages", url = "/apps/pages/index.html", icon = "globe", color = "#5b5bd6",
		description = "Publish folders of static files.",
	})
end)
if not registered then
	tracing.warn("Pages could not register itself on the desktop", { error = tostring(why_not) })
end

local NO_STORE = { ["cache-control"] = "no-store" }

-- A refusal: raised inside `run`, answered as `{ error }` with its status.
local function refuse(status, message)
	error({ status = status, message = message }, 0)
end

-- Docker's error, raised as a refusal; `reason` is what Docker said.
local function must(value, err)
	if value == nil and err ~= nil then
		if err.kind == "connect" then
			refuse(503, "Docker is not reachable.")
		end
		refuse(({ not_found = 404, conflict = 409 })[err.kind] or 502, tostring(err.reason or err.message))
	end
	return value
end

local function docker()
	return must(bollard.connect(DOCKER))
end

local function site_name(id)
	return OWNER .. "-site-" .. id
end

-- A site from its container summary; nil for a container that is not one of this owner's sites.
local function site(c)
	local labels = c.Labels or {}
	local name = (c.Names and c.Names[1] or ""):gsub("^/", "")
	local id, port = tonumber(labels["pages.id"]), tonumber(labels["pages.port"])
	if labels["pages.owner"] ~= OWNER or not id or not port or name ~= site_name(id)
		or type(labels["pages.name"]) ~= "string" or type(labels["pages.folder"]) ~= "string"
	then
		return nil
	end
	local running = c.State == "running"
	-- `problem` is a site's own (a folder that isn't there); a server that isn't running is the server's (`server`).
	return {
		id = id, name = labels["pages.name"], folder = labels["pages.folder"], port = port, hostnames = json.array():to_table(),
		enabled = true, served = running,
		container = { id = c.Id, name = name, state = c.State, image = c.Image },
	}
end

local function sites(client)
	local out = {}
	for _, c in must(client:list_containers({ all = true, filters = { label = { "pages.owner=" .. OWNER } } })) do
		local found = site(c)
		if found then
			table.insert(out, found)
		end
	end
	table.sort(out, function(a, b)
		local x, y = a.name:lower(), b.name:lower()
		return x == y and a.id < b.id or x < y
	end)
	return out
end

-- The node's name as the person reached it (the request's Host, without its port): a site's own-port address.
local function host_of(req)
	local given = req:header("host") or ""
	return (given:gsub(":%d+$", ""))
end

-- The server as the web UI reads it (src/types.ts): its state, and the settings it runs with. Sites are served on their
-- own ports by this machine's Docker; the port for hostnames and another machine's Docker aren't offered yet.
local function server(list, host)
	local stopped = 0
	for _, s in list do
		if not s.served then
			stopped += 1
		end
	end
	return {
		state = #list == 0 and "absent" or (stopped > 0 and "stopped" or "running"),
		host = host, current = true, rebuilding = false, sharedPort = 80, dockerAnswering = true,
		problem = stopped > 0 and (stopped .. " of " .. #list .. " servers are not running.") or nil,
	}
end

-- A list for a JSON answer: an empty one is marked as an array, so it is written `[]`, not `{}`.
local function array(list)
	return #list > 0 and list or json.array():to_table()
end

-- A folder this node publishes: an absolute path at or below ROOT, with no `.` or `..` step and no character that could
-- change Docker's mount (commas, quotes, control characters). Docker refuses a folder that is not there.
local function folder_problem(folder)
	if type(folder) ~= "string" or not folder:find("%S") then
		return 422, "Give the full path of the folder."
	end
	if #folder > MAX_FOLDER then
		return 422, "The folder path is at most " .. MAX_FOLDER .. " characters."
	end
	if folder:find("[%c,\"']") then
		return 422, "The folder path may not contain commas, quotes or control characters."
	end
	if folder:sub(1, 1) ~= "/" then
		return 422, "Use the full path of a folder, like " .. ROOT .. "/blog."
	end
	for step in folder:gmatch("[^/]+") do
		if step == "." or step == ".." then
			return 422, "Use the full path of a folder, like " .. ROOT .. "/blog."
		end
	end
	local clean = folder:gsub("/+", "/"):gsub("/$", "")
	if clean ~= ROOT and clean:sub(1, #ROOT + 1) ~= ROOT .. "/" then
		return 403, "That folder is not one this node publishes."
	end
	return nil, clean
end

local function add_site(req)
	if req:length() > MAX_BODY then
		refuse(413, "The request is too large.")
	end
	local ok, body = pcall(function()
		return req:json():to_table()
	end)
	if not ok or type(body) ~= "table" then
		refuse(400, "Use a JSON object.")
	end
	local name, port = body.name, body.port
	if type(name) ~= "string" or not name:find("%S") then
		refuse(422, "Give the site a name.")
	end
	name = name:match("^%s*(.-)%s*$")
	if #name > MAX_NAME or name:find("%c") then
		refuse(422, "The name is at most " .. MAX_NAME .. " characters, on one line.")
	end
	if type(body.hostnames) == "table" and #body.hostnames > 0 then
		refuse(422, "Hostnames need the shared-port server, which this node does not offer yet. Use a port.")
	end
	local status, folder = folder_problem(body.folder)
	if status then
		refuse(status, folder)
	end
	if type(port) ~= "number" or port % 1 ~= 0 then
		refuse(422, "The port is a number, like " .. FIRST_PORT .. ".")
	end
	if port < FIRST_PORT or port > LAST_PORT then
		refuse(403, "Port " .. port .. " is not one this node allows (" .. FIRST_PORT .. " to " .. LAST_PORT .. ").")
	end

	local client = docker()
	local existing, next_id = sites(client), 1
	if #existing >= MAX_SITES then
		refuse(422, "At most " .. MAX_SITES .. " sites.")
	end
	for _, s in existing do
		if s.port == port then
			refuse(409, "Port " .. port .. " is the own port of " .. s.name .. ".")
		end
		next_id = math.max(next_id, s.id + 1)
	end

	local created, err = client:create_container({
		Image = IMAGE,
		Labels = {
			["pages.owner"] = OWNER, ["pages.id"] = tostring(next_id), ["pages.name"] = name,
			["pages.folder"] = folder, ["pages.port"] = tostring(port),
		},
		ExposedPorts = { ["80/tcp"] = {} },
		HostConfig = {
			NetworkMode = NETWORK,
			PortBindings = { ["80/tcp"] = { { HostIp = "127.0.0.1", HostPort = tostring(port) } } },
			Mounts = { { Type = "bind", Source = folder, Target = WEB_ROOT, ReadOnly = true } },
			ReadonlyRootfs = true,
			Tmpfs = { ["/var/cache/nginx"] = "", ["/var/run"] = "", ["/tmp"] = "" },
			CapDrop = { "ALL" }, CapAdd = { "CHOWN", "SETGID", "SETUID", "NET_BIND_SERVICE" },
			SecurityOpt = { "no-new-privileges" },
			PidsLimit = 64, Memory = 64 * 1024 * 1024,
			RestartPolicy = { Name = "no" },
		},
	}, { name = site_name(next_id) })
	if not created then
		local reason = tostring(err and (err.reason or err.message) or "")
		if reason:find("bind source path does not exist", 1, true) then
			refuse(422, "The folder is not there.")
		end
		if err and err.kind == "conflict" then
			refuse(409, "Another site was added at the same time. Try again.")
		end
		must(created, err)
	end

	-- From here the container is this call's own: any failure removes it.
	local started, problem = pcall(function()
		local _, start_err = client:start_container(created.Id)
		if start_err then
			local reason = tostring(start_err.reason or start_err.message)
			if reason:find("already allocated", 1, true) or reason:find("address already in use", 1, true) then
				refuse(409, "Port " .. port .. " is already in use on this machine.")
			end
			if reason:find("not a directory", 1, true) then
				refuse(422, "That is a file, not a folder.")
			end
			must(nil, start_err)
		end
		local check = must(client:exec(created.Id, { "test", "-f", WEB_ROOT .. "/index.html" }))
		if check.exit_code ~= 0 then
			refuse(422, "The folder has no index.html.")
		end
	end)
	if not started then
		client:remove_container(created.Id, { force = true })
		error(problem, 0)
	end

	local now = sites(client)
	local added
	for _, s in now do
		if s.id == next_id then
			added = s
		end
	end
	return 201, { added = true, id = next_id, site = added, server = server(now, host_of(req)) }
end

local function remove_site(id, host)
	local client = docker()
	for _, s in sites(client) do
		if s.id == id then
			must(client:remove_container(s.container.id, { force = true }))
			return 200, { removed = 1, server = server(sites(client), host) }
		end
	end
	return refuse(404, "There is no such site.")
end

local function list_sites(host)
	local ok, list = pcall(function()
		return sites(docker())
	end)
	if not ok then
		-- listing never fails because Docker is down: the problem is in `server`
		tracing.warn("could not list the sites", { error = type(list) == "table" and list.message or tostring(list) })
		local down = server({}, host)
		down.dockerAnswering = false
		down.problem = "Docker is not reachable."
		return 200, { hosting = true, server = down, sites = json.array():to_table() }
	end
	return 200, { hosting = true, server = server(list, host), sites = array(list) }
end

local function authorize_workspace(req)
	local fetch_site = req:header("sec-fetch-site")
	if fetch_site and fetch_site ~= "same-origin" and fetch_site ~= "none" then
		refuse(403, "Send this change from the Pages workspace.")
	end
	-- The custom header makes cross-origin browser writes require a CORS preflight.
	if req.method ~= "GET" and req.method ~= "HEAD" and req:header("x-workspace-request") ~= "1" then
		refuse(403, "Send this change from the Pages workspace.")
	end
end

local function route(req)
	local path, method = req.path, req.method
	if method == "GET" and path == "/api/health" then
		local ok = pcall(function()
			must(docker():ping())
		end)
		return 200, { status = "ok", provider = ok and "reachable" or "unreachable" }
	end
	if path == "/api/workspace/sites" then
		authorize_workspace(req)
		if method == "GET" then
			return list_sites(host_of(req))
		elseif method == "POST" then
			return add_site(req)
		end
		refuse(405, "Method not allowed")
	end
	local id = path:match("^/api/workspace/sites/(%d+)$")
	if id then
		authorize_workspace(req)
		if method == "DELETE" and #id <= 9 then
			return remove_site(tonumber(id), host_of(req))
		end
		refuse(405, "Method not allowed")
	end
	return refuse(404, "Not found")
end

http.on_request(function(req)
	local ok, status, payload = pcall(route, req)
	if ok then
		return http.response(status, payload, NO_STORE)
	end
	if type(status) == "table" and status.status then
		return http.response(status.status, { error = status.message }, NO_STORE)
	end
	error(status, 0)
end)
