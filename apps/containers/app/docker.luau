-- The node's Docker Engine through the native `bollard` module: every container on it, as the workspace shows them.
--
-- Every call blocks until Docker answers. `logs` never follows, so it ends with what there is.
local bollard = require("@bollard")
local json = require("@neoc/json")

local Docker = {}

Docker.ENDPOINT = "unix:///run/neocloud-docker/docker.sock"
Docker.OPERATIONS = { "list", "inspect", "create", "start", "stop", "restart", "logs", "images", "volumes", "networks" }

local LOG_LINES = 200
local LOG_BYTES = 262144

-- A failure the caller can show: an HTTP status and a sentence, from Docker's own error.
local function failure(err)
	local status = ({ invalid_input = 400, not_found = 404, conflict = 409, connect = 503, timed_out = 504 })[err.kind] or 502
	local text = err.kind == "connect" and "Docker is not answering on this node." or tostring(err.reason or err.message)
	return { status = status, error = text }
end

-- Runs `fn(docker)`; a Docker error anywhere inside comes back as `nil, failure`.
function Docker.run(fn, timeout)
	local ok, result = pcall(function()
		local docker, err = bollard.connect({ host = Docker.ENDPOINT, timeout = timeout or 30 })
		if not docker then
			error(err, 0)
		end
		return fn(docker)
	end)
	if ok then
		return result, nil
	end
	if type(result) == "table" and result.kind then
		return nil, failure(result)
	end
	error(result, 0)
end

-- `assert` that keeps Docker's error table, so `run` can read its kind.
local function must(value, err)
	if value == nil and err ~= nil then
		error(err, 0)
	end
	return value
end
Docker.must = must

-- A list for a JSON answer: an empty one is marked as an array, so it is written `[]`, not `{}`.
local function list(items)
	return #items > 0 and items or json.array():to_table()
end

local function ports(summary)
	local out = {}
	for _, port in summary or {} do
		table.insert(out, { private_port = port.PrivatePort, public_port = port.PublicPort, type = port.Type, ip = port.IP })
	end
	return list(out)
end

-- A row of the list: what the frontend's `normalize` reads.
local function row(c)
	local name = (c.Names and c.Names[1] or c.Id):gsub("^/", "")
	return {
		id = c.Id, name = name, image = c.Image, image_id = c.ImageID, state = c.State, status = c.Status,
		ports = ports(c.Ports), labels = c.Labels, network_mode = c.HostConfig and c.HostConfig.NetworkMode,
		mounts = c.Mounts and #c.Mounts or 0,
	}
end

function Docker.list(docker)
	local rows = {}
	for _, c in must(docker:list_containers({ all = true })) do
		table.insert(rows, row(c))
	end
	return list(rows)
end

-- One container's row, as the list shows it after a change.
function Docker.row(docker, id)
	local found = must(docker:list_containers({ all = true, filters = { id = { id } } }))
	return found[1] and row(found[1]) or nil
end

-- The inspector's Details: the inspection, flattened to the fields the frontend shows.
function Docker.inspect(docker, id)
	local c = must(docker:inspect_container(id))
	if not c then
		return nil
	end
	local state, host, config = c.State or {}, c.HostConfig or {}, c.Config or {}
	local published = {}
	for inner, bindings in (c.NetworkSettings and c.NetworkSettings.Ports) or {} do
		local number, kind = inner:match("^(%d+)/(%a+)$")
		for _, binding in bindings or {} do
			table.insert(published, { private_port = tonumber(number), public_port = tonumber(binding.HostPort), type = kind, ip = binding.HostIp })
		end
	end
	return {
		id = c.Id, name = (c.Name or ""):gsub("^/", ""), image = config.Image, image_id = c.Image, created = c.Created,
		state = state.Status, running = state.Running, exit_code = state.ExitCode,
		restart_policy = host.RestartPolicy and host.RestartPolicy.Name or nil, network_mode = host.NetworkMode,
		ports = list(published), published_ports = #published, mounts = c.Mounts and #c.Mounts or 0,
		privileged = host.Privileged, read_only_rootfs = host.ReadonlyRootfs, cap_drop = list(host.CapDrop or {}),
		labels = config.Labels,
	}
end

-- The last lines the container wrote, both streams, in order.
function Docker.logs(docker, id)
	local stream = docker:logs(id, { follow = false, tail = LOG_LINES })
	local text, size = {}, 0
	while size < LOG_BYTES do
		local piece = must(stream:next())
		if not piece then
			break
		end
		table.insert(text, piece.data)
		size += #piece.data
	end
	stream:close()
	local lines = {}
	for line in (table.concat(text) .. "\n"):gmatch("([^\n]*)\n") do
		table.insert(lines, (line:gsub("\r$", "")))
	end
	if lines[#lines] == "" then
		table.remove(lines)
	end
	return list(lines)
end

local function megabytes(bytes)
	return type(bytes) == "number" and string.format("%.1f MB", bytes / 1e6) or nil
end

function Docker.images(docker)
	local out = {}
	for _, image in must(docker:list_images()) do
		local tags = image.RepoTags or {}
		local name = tags[1] or (image.RepoDigests and image.RepoDigests[1]) or image.Id
		table.insert(out, { id = image.Id, name = name, summary = megabytes(image.Size) })
	end
	return list(out)
end

function Docker.volumes(docker)
	local out = {}
	for _, volume in must(docker:list_volumes()).Volumes or {} do
		table.insert(out, { id = volume.Name, name = volume.Name, summary = volume.Driver })
	end
	return list(out)
end

function Docker.networks(docker)
	local out = {}
	for _, network in must(docker:list_networks()) do
		table.insert(out, { id = network.Id, name = network.Name, summary = network.Driver })
	end
	return list(out)
end

function Docker.health(docker)
	local version = must(docker:version())
	return {
		operations = Docker.OPERATIONS,
		docker = { endpoint = Docker.ENDPOINT, version = version.Version },
		inventory = {
			images = #must(docker:list_images()),
			volumes = #(must(docker:list_volumes()).Volumes or {}),
			networks = #must(docker:list_networks()),
		},
	}
end

-- The New Container form's request (src/container-form.js `request`) as Docker's create body.
function Docker.body(form)
	local function words(value)
		return type(value) == "table" and #value > 0 and value or nil
	end
	local function text(value)
		return type(value) == "string" and value ~= "" and value or nil
	end
	local host = {
		NetworkMode = text(form.network), PublishAllPorts = form.publish_all == true, Mounts = {}, PortBindings = {},
	}
	local exposed = {}
	for _, port in form.ports or {} do
		local key = tostring(port.container_port) .. "/" .. (port.protocol or "tcp")
		exposed[key] = {}
		host.PortBindings[key] = host.PortBindings[key] or {}
		table.insert(host.PortBindings[key], {
			HostIp = text(port.host_ip), HostPort = port.host_port and tostring(port.host_port) or nil,
		})
	end
	for _, mount in form.mounts or {} do
		table.insert(host.Mounts, { Type = mount.type, Source = mount.source, Target = mount.target, ReadOnly = mount.read_only == true })
	end
	local policy = form.restart_policy or {}
	if text(policy.name) then
		host.RestartPolicy = { Name = policy.name, MaximumRetryCount = policy.maximum_retry_count }
	end
	return {
		Image = form.image, Cmd = words(form.command), Entrypoint = words(form.entrypoint), Env = words(form.env),
		Labels = form.labels, WorkingDir = text(form.working_dir), User = text(form.user), Hostname = text(form.hostname),
		ExposedPorts = exposed, HostConfig = host,
	}
end

-- Create (pulling the image when Docker has not got it) and, unless asked not to, start.
function Docker.create(docker, form)
	local body, options = Docker.body(form), { name = form.name }
	local created, err = docker:create_container(body, options)
	if not created and err and err.kind == "not_found" and tostring(err.reason or err.message):lower():find("image") then
		-- Without a tag Docker would pull every tag of the repository; the CLI's default is `latest`.
		local ref = form.image
		if not ref:find("@", 1, true) and not ref:match(":[^/]+$") then
			ref ..= ":latest"
		end
		local pull = docker:pull_image(ref)
		while must(pull:next()) do
		end
		created = must(docker:create_container(body, options))
	else
		must(created, err)
	end
	if form.start ~= false then
		must(docker:start_container(created.Id))
	end
	return Docker.row(docker, created.Id)
end

return Docker
