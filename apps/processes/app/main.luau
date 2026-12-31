-- Processes: the page, and an API that says why there are no readings. NeoCloud gives apps neither the machine's
-- processes nor its measurements, so every reading and ending answers 501 before it reads the request or changes
-- anything. The window shows the sentence under "Readings Unavailable" (stories 013 and 017).
local http = require("@neocloud/http")

-- Show up on the desktop (flying-dice/neocloud-apps): it owns the `registry` KV namespace and shares it with every app,
-- and this app allowlists its URI in neocloud.json. The entry updates whenever the app loads.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("processes", {
			title = "Processes",
			url = "/apps/processes/",
			icon = "speedometer",
			color = "#3a7d44",
			description = "Processes and resource use. This NeoCloud host can't read them.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local HEADERS = { ["cache-control"] = "no-store" }

local function reply(status, payload)
	return http.response(status, payload, HEADERS)
end

local function no_readings()
	return reply(501, {
		error = "This NeoCloud host doesn’t let apps read the machine’s processes or resource use. "
			.. "Use the machine’s own tools instead, such as top.",
		code = "unsupported",
	})
end

local function no_endings()
	return reply(501, {
		error = "This NeoCloud host doesn’t let apps end the machine’s processes. Nothing was stopped. "
			.. "Use the machine’s own tools instead, such as kill.",
		code = "unsupported",
	})
end

local routes = {
	{ pattern = "^/api/health$", methods = {
		GET = function()
			return { status = "ok" }
		end,
	} },
	{ pattern = "^/api/processes$", methods = { GET = no_readings } },
	{ pattern = "^/api/machine$", methods = { GET = no_readings } },
	{ pattern = "^/api/processes/[^/]+/terminate$", methods = { POST = no_endings } },
	{ pattern = "^/api/processes/[^/]+/force%-terminate$", methods = { POST = no_endings } },
}

http.on_request(function(req)
	for _, route in routes do
		if req.path:match(route.pattern) then
			local handler = route.methods[req.method]
			if handler then
				return handler()
			end
			return reply(405, { error = "That method isn't allowed here.", code = "method-not-allowed" })
		end
	end
	return reply(404, { error = "Not found." })
end)
