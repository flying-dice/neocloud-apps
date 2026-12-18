-- Services: the machine's services, read through the service_manager module. Every service the manager has is
-- listed. Read-only here: nothing starts, stops, registers or edits a service, and no agent surface exists.
local http = require("neocloud:http")
local service_manager = require("@service_manager")

-- Show up on the NeoCloud desktop (flying-dice/neocloud-apps owns the shared `registry` namespace and this app
-- allowlists its URI in neocloud.json). The entry updates whenever the app loads.
pcall(function()
	require("kv://apps/registry"):put("services", {
		title = "Services", url = "/apps/services/", icon = "gear_alt", color = "#5b5fc7",
		description = "Status of this machine's background services.",
	})
end)

local headers = { ["cache-control"] = "no-store" }

local function reply(status, payload)
	return http.response(status, payload, headers)
end

local statuses = { not_found = 404, permission_denied = 403, invalid_input = 422, unsupported = 501 }
local function module_failure(err)
	if err.kind == "unavailable" then
		return reply(503, { status = "unavailable", code = "service-provider-unavailable", error = err.message })
	end
	return reply(statuses[err.kind] or 502, { error = err.message, code = err.kind })
end

local manager, kind
local function open()
	if not manager then
		local opened, err = service_manager.manager()
		if not opened then
			return nil, err
		end
		manager, kind = opened, opened:capabilities().kind
	end
	return manager
end

-- The window's words for a state (systemd's ActiveState and SubState).
local active = { running = "active", paused = "active", stopped = "inactive", failed = "failed", starting = "activating", stopping = "deactivating" }
local restart = { never = "never", always = "always", on_failure = "on-failure" }

-- systemd's labels are units without `.service`; the window names the unit.
local function unit_of(label)
	return if kind == "systemd" then label .. ".service" else label
end

local function summary(service)
	return {
		unit = unit_of(service.label), ok = true, description = service.description,
		active = active[service.state], sub = if service.state == "paused" then "paused" else nil,
		detail = service.state_detail,
		enabled = if service.autostart == nil then nil elseif service.autostart then "enabled" else "disabled",
	}
end

-- The definition too. Environment values can be credentials: only the variable names are shown.
local function record(service)
	local row = summary(service)
	row.program, row.arguments, row.working_directory = service.program, service.args, service.working_directory
	row.user, row.defined_in, row.restart_policy = service.user, service.path, restart[service.restart or ""]
	if service.environment then
		local names = {}
		for name in service.environment do
			table.insert(names, name)
		end
		table.sort(names)
		row.environment = names
	end
	return row
end

http.on_request(function(req)
	if req.method == "GET" and req.path == "/api/health" then
		return { status = "ok" }
	end
	if req.path:sub(1, 5) ~= "/api/" then
		return http.response(404, { error = "Not found." })
	end
	if req.method == "GET" and req.path == "/api/services" then
		local m, err = open()
		if not m then
			return module_failure(err)
		end
		local list, problem = m:list()
		if not list then
			return module_failure(problem)
		end
		local services = {}
		for _, service in list do
			table.insert(services, summary(service))
		end
		return reply(200, { manager = { available = true, kind = kind }, services = services })
	end
	local unit = req.path:match("^/api/services/([^/]+)$")
	if req.method == "GET" and unit then
		if #unit > 140 or not unit:match("^[%w:_.@%-]+$") then
			return reply(422, { error = "That is not a service name.", code = "bad-service" })
		end
		local m, err = open()
		if not m then
			return module_failure(err)
		end
		local label = if kind == "systemd" then unit:gsub("%.service$", "") else unit
		local service, problem = m:get(label)
		if problem then
			return module_failure(problem)
		end
		if not service then
			return reply(404, { error = unit .. " is not there any more.", code = "not_found" })
		end
		return reply(200, record(service))
	end
	return http.response(404, { error = "Not found." })
end)
