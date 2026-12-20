-- Processes: the processes and machine of the node's host, read through the sysinfo module.
-- Endings need an explicit same-origin confirmation and name the exact process by its identity (boot, PID and start
-- time), which is checked against the process that has the PID now before anything is signalled. The operating system
-- decides what NeoCloud's user may signal: a refusal is the module's `permission_denied`.
local http = require("neocloud:http")
local sysinfo = require("@sysinfo")
local task = require("@neoc/task")

-- Show up on the NeoCloud desktop (flying-dice/neocloud-apps owns the shared `registry` namespace and this app
-- allowlists its URI in neocloud.json). The entry updates whenever the app loads.
pcall(function()
	require("kv://apps/registry"):put("processes", {
		title = "Processes", url = "/apps/processes/", icon = "speedometer", color = "#3a7d44",
		description = "Processes and resource use of this machine.",
	})
end)

local headers = { ["cache-control"] = "no-store" }
local KB = 1024

local function reply(status, payload)
	return http.response(status, payload, headers)
end

local function failure(status, message, code)
	return reply(status, { error = message, code = code })
end

-- What each sysinfo error means to the window.
local statuses = {
	process_gone = 404, pid_reused = 409, own_process = 403, permission_denied = 403,
	unknown_identity = 422, released = 409, unsupported = 501, too_soon = 429,
}
local function module_failure(err)
	return failure(statuses[err.kind] or 500, err.message, err.kind)
end

-- One System per VM. A load is the difference between two refreshes, so a new System is measured a second time
-- before its first reading. Later readings refresh the processes; one asked sooner than the module allows reads the
-- last measurement.
local system
-- When the networks were last measured (whole seconds). A rate is over the time between two refreshes, so one
-- taken right after another (a new System has just measured everything) reads a few milliseconds of traffic: 0.
local networks_at = 0
local NETWORKS_EVERY_S = 2
local function measure()
	if not system then
		local fresh, err = sysinfo.system()
		if not fresh then
			return nil, err
		end
		task.wait(sysinfo.MIN_CPU_INTERVAL_MS / 1000)
		fresh:refresh()
		networks_at = os.time()
		system = fresh
		return system
	end
	local ok, err = system:refresh_processes()
	if not ok and err and err.kind ~= "too_soon" then
		return nil, err
	end
	return system
end

local function boot_id(s)
	return string.format("%08x", s:host().boot_time)
end

local states = {
	run = "R", sleep = "S", idle = "I", uninterruptible_disk_sleep = "D", lock_blocked = "D", stop = "T",
	suspended = "T", tracing = "t", parked = "P", zombie = "Z", dead = "X",
}

local function kb(bytes)
	return bytes and bytes // KB
end

local function snapshot(s)
	local boot = boot_id(s)
	local all = s:processes()
	local rows, by_pid = {}, {}
	for _, p in all do
		local command = p:command()
		local row = {
			id = boot .. "-" .. string.format("%d-%d", p.pid, p.start_time),
			pid = p.pid, ppid = p:parent_pid(), name = p.name, user = p:user(), state = states[p:status() or ""],
			cpu_percent = p:cpu_usage(), rss_kb = kb(p:memory()), vsz_kb = kb(p:virtual_memory()),
			elapsed_s = p:run_time(), exe = p:exe(), cmdline = command and table.concat(command, " ") or nil,
			start_ticks = p.start_time, threads = 1, managed = true,
		}
		by_pid[p.pid] = row
		table.insert(rows, row)
	end
	-- On Linux the module lists each process's threads too, as children of their process with its memory and command.
	local processes = {}
	for _, row in rows do
		local owner = row.ppid and by_pid[row.ppid]
		if owner and owner.exe == row.exe and owner.cmdline == row.cmdline and owner.rss_kb == row.rss_kb
			and owner.vsz_kb == row.vsz_kb then
			owner.threads += 1
		else
			table.insert(processes, row)
		end
	end
	return { boot_id = boot, scope = { all = true }, processes = processes }
end

local function machine(s)
	s:refresh_memory()
	s:refresh_disks()
	if os.time() - networks_at >= NETWORKS_EVERY_S then
		s:refresh_networks()
		networks_at = os.time()
	end
	local host, cpu, memory, swap = s:host(), s:cpu(), s:memory(), s:swap()
	local disk_total, disk_free, seen = 0, 0, {}
	for _, disk in s:disks() do
		if not seen[disk.name] then
			seen[disk.name] = true
			disk_total += disk.total_bytes
			disk_free += disk.available_bytes
		end
	end
	local rx, tx
	for _, net in s:networks() do
		if net.name ~= "lo" and net.receive_rate and net.transmit_rate then
			rx, tx = (rx or 0) + net.receive_rate, (tx or 0) + net.transmit_rate
		end
	end
	local load = cpu.load_average
	return {
		boot_id = boot_id(s), arch = host.arch, kernel = host.kernel_version, uptime_s = host.uptime_secs,
		hostname = host.name, os = host.os_name, cpus = cpu.logical_cores, cpu_percent = cpu.usage,
		load = load and { load.one, load.five, load.fifteen } or nil,
		mem_total_kb = kb(memory.total), mem_available_kb = kb(memory.available),
		swap_total_kb = kb(swap.total), swap_used_kb = kb(swap.used),
		disk_total_kb = kb(disk_total), disk_used_kb = kb(disk_total - disk_free),
		rx_bytes_s = rx, tx_bytes_s = tx,
	}
end

local function ending_confirmation(req)
	local site = req:header("sec-fetch-site")
	if (site and site ~= "same-origin") or req:header("x-processes-request") ~= "1" then
		return nil, failure(403, "Submit process actions from the Processes app.", "wrong-origin")
	end
	if req:length() > 4096 then
		return nil, failure(413, "The request is too large.", "too-large")
	end
	local ok, body = pcall(req.json, req)
	if not ok or type(body) ~= "userdata" then
		return nil, failure(400, "Use a JSON object.", "bad-body")
	end
	return body
end

-- Signal the process the identity names, and say whether it has exited.
local function finish(id: string, how: string)
	local boot, pid, started = id:match("^(%x+)%-(%d+)%-(%d+)$")
	local s, err = measure()
	if not s then
		return module_failure(err)
	end
	if boot ~= boot_id(s) then
		return failure(409, "That process belongs to an earlier boot of this machine.", "pid_reused")
	end
	local p = s:process(tonumber(pid))
	if not p or p.start_time ~= tonumber(started) then
		return failure(404, "That process has quit.", "process_gone")
	end
	local done, refusal
	if how == "terminate" then
		done, refusal = p:terminate()
	else
		done, refusal = p:kill()
	end
	if not done then
		return module_failure(refusal)
	end
	task.wait(sysinfo.MIN_CPU_INTERVAL_MS / 1000)
	s:refresh_processes()
	return reply(200, { ended = not p:alive() })
end

http.on_request(function(req)
	if req.method == "GET" and req.path == "/api/health" then
		return { status = "ok" }
	end
	if req.path:sub(1, 5) ~= "/api/" then
		return http.response(404, { error = "Not found." })
	end
	if req.method == "GET" and (req.path == "/api/processes" or req.path == "/api/machine") then
		local s, err = measure()
		if not s then
			return module_failure(err)
		end
		return reply(200, if req.path == "/api/processes" then snapshot(s) else machine(s))
	end
	local id, how = req.path:match("^/api/processes/([^/]+)/(terminate)$")
	if not id then
		id, how = req.path:match("^/api/processes/([^/]+)/(force%-terminate)$")
	end
	if req.method == "POST" and id then
		if #id > 64 or not id:match("^%x+%-%d+%-%d+$") then
			return failure(422, "That is not a process identity.", "bad-identity")
		end
		local body, refusal = ending_confirmation(req)
		if not body then
			return refusal
		end
		if body:get("confirm") ~= true then
			return failure(422, "Confirm the ending: send {\"confirm\": true}.", "confirm-required")
		end
		return finish(id, how)
	end
	return http.response(404, { error = "Not found." })
end)
