-- Services: the page, and an API that says why there are no services to show. NeoCloud gives apps no service manager, so
-- every service route answers 501 before it reads the request or changes anything. The code is the one the window knows
-- as "No Service Manager" (story 012): an answer with its reason, and nothing offered that can't be done.
local http = require("@neocloud/http")

-- Show up on the desktop (flying-dice/neocloud-apps): it owns the `registry` KV namespace and shares it with every app,
-- and this app allowlists its URI in neocloud.json. The entry updates whenever the app loads.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("services", {
			title = "Services",
			url = "/apps/services/",
			icon = "gear_alt",
			color = "#5b5fc7",
			description = "Background services. This NeoCloud host can't read them.",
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

local function unsupported()
	return reply(501, {
		status = "unavailable",
		code = "service-provider-unavailable",
		error = "This NeoCloud host doesn’t let apps read or change the machine’s services. "
			.. "Use the machine’s own service manager instead, such as systemctl.",
	})
end

local routes = {
	{ pattern = "^/api/health$", methods = {
		GET = function()
			return { status = "ok" }
		end,
	} },
	{ pattern = "^/api/services$", methods = { GET = unsupported, POST = unsupported } },
	{ pattern = "^/api/services/[^/]+$", methods = { GET = unsupported, PATCH = unsupported, DELETE = unsupported } },
	{ pattern = "^/api/services/[^/]+/start$", methods = { POST = unsupported } },
	{ pattern = "^/api/services/[^/]+/stop$", methods = { POST = unsupported } },
	{ pattern = "^/api/services/[^/]+/restart$", methods = { POST = unsupported } },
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
