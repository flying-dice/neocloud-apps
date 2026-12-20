-- Terminal: one human, one window, one shell on this machine, through the portable_pty module. There is no route that
-- takes a command, a program or a path: opening a session takes no options, and what runs is fixed here.
--
-- The app is served from several VMs and a request may land on any of them, so a session is not held in a VM: the
-- module keeps it in the process, under an id, and every request finds it again with `portable_pty.session(id)`.
local http = require("neocloud:http")
local portable_pty = require("@portable_pty")

-- Show up on the NeoCloud desktop (flying-dice/neocloud-apps owns the shared `registry` namespace and this app
-- allowlists its URI in neocloud.json). The entry updates whenever the app loads.
pcall(function()
	require("kv://apps/registry"):put("terminal", {
		title = "Terminal", url = "/apps/terminal/", icon = "chevron_left_slash_chevron_right", color = "#1c1c1e",
		description = "A terminal session on this machine.",
	})
end)

local SHELL = "/bin/bash"
local DIRECTORY = "/var/lib/neocloud" -- the neocloud user's shell is nologin, so the shell is named here
local MAX_INPUT_BASE64 = 2732 -- base64 of a 2 KiB write
local headers = { ["cache-control"] = "no-store" }

local function reply(status, payload) return http.response(status, payload, headers) end
local function failure(status, message, code) return reply(status, { error = message, code = code }) end

-- ---- base64 (the frontend sends input and reads output as base64) ----

local ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local ENCODE: { string } = {}
local DECODE: { [number]: number } = {}
for i = 1, 64 do
	ENCODE[i - 1] = ALPHABET:sub(i, i)
	DECODE[ALPHABET:byte(i)] = i - 1
end

local function encode(data: string): string
	local out = {}
	for i = 1, #data, 3 do
		local a, b, c = data:byte(i, i + 2)
		local n = a * 65536 + (b or 0) * 256 + (c or 0)
		out[#out + 1] = ENCODE[bit32.rshift(n, 18)] .. ENCODE[bit32.band(bit32.rshift(n, 12), 63)]
			.. (b and ENCODE[bit32.band(bit32.rshift(n, 6), 63)] or "=") .. (c and ENCODE[bit32.band(n, 63)] or "=")
	end
	return table.concat(out)
end

local function decode(text: string): string
	local out = {}
	for i = 1, #text, 4 do
		local a, b, c, d = text:byte(i, i + 3)
		local n = DECODE[a] * 262144 + DECODE[b] * 4096 + (c ~= 61 and DECODE[c] * 64 or 0) + (d ~= 61 and DECODE[d] or 0)
		local piece = string.char(bit32.rshift(n, 16), bit32.band(bit32.rshift(n, 8), 255), bit32.band(n, 255))
		out[#out + 1] = d ~= 61 and piece or (c ~= 61 and piece:sub(1, 2) or piece:sub(1, 1))
	end
	return table.concat(out)
end

-- The request's JSON object, or `nil` and the response to send. Small bodies only.
local function json_body(req)
	if req:length() > 4096 then
		return nil, failure(413, "The request is too large.", "too-large")
	end
	local ok, payload = pcall(req.json, req)
	if not ok or type(payload) ~= "userdata" then
		return nil, failure(400, "Use a JSON object.", "bad-body")
	end
	return payload
end

local function found(id)
	return portable_pty.session(id)
end

http.on_request(function(req)
	if req.method == "GET" and req.path == "/api/health" then
		return { status = "ok" }
	end
	if req.path:sub(1, 5) ~= "/api/" then
		return http.response(404, { error = "Not found." })
	end
	-- Window-scoped routes require a custom header, so a cross-origin browser cannot call them without a CORS preflight.
	local site = req:header("sec-fetch-site")
	if site and site ~= "same-origin" then
		return failure(403, "Open Terminal directly to use a session.", "wrong-origin")
	end
	if req.method == "GET" and req.path == "/api/session" then
		return reply(200, { available = true })
	end
	local window = req:header("x-window")
	if type(window) ~= "string" or #window ~= 32 or not window:match("^[0-9a-f]+$") then
		return failure(400, "The request needs a Terminal window identifier.", "bad-window")
	end
	if req.method == "POST" and req.path == "/api/session" then
		if req:length() > 2 then
			return failure(422, "Opening a session takes no options.", "no-options")
		end
		local text = req:text()
		if text ~= "" and text ~= "{}" then
			return failure(422, "Opening a session takes no options.", "no-options")
		end
		local id, err = portable_pty.open({
			program = SHELL, cwd = DIRECTORY, rows = 24, cols = 80, env = { TERM = "xterm-256color" },
		})
		if not id then
			return reply(503, { status = "unavailable", code = "pty-unavailable", error = "The shell could not be started: " .. tostring(err) })
		end
		return reply(201, { id = id, scope = { shell = SHELL, directory = DIRECTORY } })
	end
	local id, op = req.path:match("^/api/session/([%w_%-]+)/(%a+)$")
	if not id then
		id = req.path:match("^/api/session/([%w_%-]+)$")
	end
	if not id or #id > 64 then
		return http.response(404, { error = "Not found." })
	end
	local pty = found(id)
	if not pty then
		return failure(404, "No such session.", "no-such-session")
	end
	if req.method == "GET" and op == "output" then
		local cursor = req:param("after") or "0"
		local after = #cursor <= 15 and cursor:match("^%d+$") and tonumber(cursor)
		if not after then
			return failure(422, "after is a byte offset.", "bad-offset")
		end
		local out, err = pty:output(after)
		if not out then
			return failure(500, "The session could not be read: " .. tostring(err), "read-failed")
		end
		return reply(200, {
			data = encode(out.data), next = out.next, truncated = out.truncated,
			state = out.exited and "exited" or "running", exit = out.exit_code,
		})
	end
	if req.method == "POST" and op == "input" then
		local body, bad = json_body(req)
		if not body then
			return bad
		end
		local data = body:get("data")
		if type(data) ~= "string" or #data > MAX_INPUT_BASE64 or #data % 4 ~= 0 or not data:match("^[A-Za-z0-9+/]*=?=?$")
			or (#data == MAX_INPUT_BASE64 and data:sub(-1) ~= "=") then
			return failure(422, "data is base64.", "bad-input")
		end
		local bytes = decode(data)
		local _, err = pty:write(bytes)
		if err then
			return failure(409, "The shell is not taking input.", "not-running")
		end
		return reply(200, { accepted = #bytes })
	end
	if req.method == "POST" and op == "resize" then
		local body, bad = json_body(req)
		if not body then
			return bad
		end
		local rows, cols = body:get("rows"), body:get("cols")
		if type(rows) ~= "number" or type(cols) ~= "number" or rows ~= math.floor(rows) or cols ~= math.floor(cols)
			or rows < 2 or rows > 200 or cols < 2 or cols > 500 then
			return failure(422, "Terminal size must be 2–500 columns by 2–200 rows.", "bad-size")
		end
		local _, err = pty:resize(rows, cols)
		if err then
			return failure(409, "The shell is not running.", "not-running")
		end
		return reply(200, { rows = rows, cols = cols })
	end
	if req.method == "DELETE" and op == nil then
		pty:close()
		return reply(200, { closed = true })
	end
	return http.response(404, { error = "Not found." })
end)
