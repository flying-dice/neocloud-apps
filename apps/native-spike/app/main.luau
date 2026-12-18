local http = require("neocloud:http")

-- A JSON-safe view of anything a module returns.
local function shape(value, depth)
	depth = depth or 0
	local kind = type(value)
	if kind == "nil" or kind == "boolean" or kind == "number" or kind == "string" then return value end
	if kind == "table" and depth < 3 then
		local out, count = {}, 0
		for key, item in value do
			count += 1
			if count > 12 then break end
			out[tostring(key)] = shape(item, depth + 1)
		end
		return out
	end
	return tostring(value)
end

local function try(name, fn)
	local ok, result = pcall(fn)
	if not ok then return { module = name, ok = false, error = tostring(result) } end
	return { module = name, ok = true, result = shape(result) }
end

local DOCKER = { host = "unix:///run/neocloud-docker/docker.sock", timeout = 30 }

local function basic()
	return {
		try("sysinfo", function()
			local sysinfo = require("@sysinfo")
			local system = assert(sysinfo.system())
			assert(system:refresh_processes())
			local count = 0
			for _ in system:processes() do count += 1 end
			return { host = system:host(), processes = count }
		end),
		try("service_manager", function()
			local manager = assert(require("@service_manager").manager())
			local services = assert(manager:list())
			local first = services[1]
			return { services = #services, first = first and first.label }
		end),
		try("portable_pty", function()
			local pty_module = require("@portable_pty")
			local pty = assert(pty_module.spawn_command({ program = "/bin/bash", args = { "-c", "echo ok" } }))
			local seen = ""
			while true do
				local bytes = pty:read()
				if bytes == nil then break end
				seen ..= bytes
			end
			local status = assert(pty:wait())
			pty:close()
			return { output = seen, exit = status.exit_code }
		end),
		try("keyring", function()
			local store, err = require("@keyring").store()
			if not store then return { store = false, err = shape(err) } end
			return { store = true }
		end),
		try("bollard", function()
			local docker = assert(require("@bollard").connect(DOCKER))
			local ping = assert(docker:ping())
			local images = assert(docker:list_images())
			local names = {}
			for _, image in images do
				for _, tag in image.RepoTags or {} do table.insert(names, tag) end
			end
			return { ping = ping, version = assert(docker:version()).Version, images = names }
		end),
		try("agent_client_protocol", function()
			local acp = require("@agent_client_protocol")
			return { loaded = acp ~= nil, client = acp.Client ~= nil, lines = acp.Lines ~= nil }
		end),
	}
end

-- The real test: start the sysadmin container, speak ACP over its stdio, remove it.
local function acp_over_stdio()
	local bollard = require("@bollard")
	local acp = require("@agent_client_protocol")
	local docker = assert(bollard.connect(DOCKER))
	local name = "native-spike-" .. tostring(os.time())
	local steps = {}
	local function note(text) table.insert(steps, text) end

	local created = assert(docker:create_container({
		Image = "sysadmin:latest",
		Cmd = { "sysadmin-agent" },
		WorkingDir = "/workspace",
		Tty = false,
		OpenStdin = true,
		AttachStdin = true,
		AttachStdout = true,
		AttachStderr = true,
		HostConfig = { NetworkMode = "host" },
	}, { name = name }))
	note("created " .. tostring(created.Id):sub(1, 12))
	local ok, outcome = pcall(function()
		local attach = assert(docker:attach_container(name, { stream = true, stdin = true, stdout = true, stderr = true }))
		assert(docker:start_container(name))
		note("started and attached")

		local buffer = ""
		local lines = acp.Lines.from_functions({
			read = function()
				while true do
					local cut = buffer:find("\n", 1, true)
					if cut then
						local line = buffer:sub(1, cut - 1)
						buffer = buffer:sub(cut + 1)
						return line
					end
					local piece, err = attach:next()
					if piece == nil then return nil end
					if piece.stream == "stdout" then buffer ..= piece.data end
				end
			end,
			write = function(line) assert(attach:write(line .. "\n")) end,
		})
		local cx = assert(acp.Client.v1():name("neocloud"):connect(lines))
		note("connected")
		local init = assert(cx:send_request({ protocol_version = 1 }))
		note("initialize answered")
		cx:close()
		return shape(init)
	end)
	pcall(function() docker:remove_container(name, { force = true }) end)
	note("removed")
	return { ok = ok, outcome = ok and outcome or tostring(outcome), steps = steps }
end

http.on_request(function(req)
	if req.path == "/api/spike" then return http.response(200, { modules = basic() }) end
	if req.path == "/api/spike/acp" then return http.response(200, try("acp_over_stdio", acp_over_stdio)) end
	return http.response(404, { error = "not found" })
end)
