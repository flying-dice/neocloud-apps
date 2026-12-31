-- Terminal: the page, and an API that says why there is no shell. NeoCloud gives apps no terminals and no processes, so
-- every session route answers 501 before it reads the request or changes anything. The window shows the sentence where
-- the typing would happen (story 006).
local http = require("@neocloud/http")

-- Show up on the desktop (flying-dice/neocloud-apps): it owns the `registry` KV namespace and shares it with every app,
-- and this app allowlists its URI in neocloud.json. The entry updates whenever the app loads.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("terminal", {
			title = "Terminal",
			url = "/apps/terminal/",
			icon = "chevron_left_slash_chevron_right",
			color = "#1c1c1e",
			description = "Terminal sessions. This NeoCloud host can't open them.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local HEADERS = { ["cache-control"] = "no-store" }
local NO_SHELLS = "This NeoCloud host doesn’t let apps open a shell, so Terminal can’t start a session here. "
	.. "Use SSH or the machine’s own console instead."

local function reply(status, payload)
	return http.response(status, payload, HEADERS)
end

local function unsupported()
	return reply(501, { status = "unavailable", error = NO_SHELLS, code = "unsupported" })
end

local routes = {
	{ pattern = "^/api/health$", methods = {
		GET = function()
			return { status = "ok" }
		end,
	} },
	{ pattern = "^/api/session$", methods = {
		-- Whether sessions can be opened is a question this host can answer.
		GET = function()
			return reply(200, { available = false, error = NO_SHELLS, code = "unsupported" })
		end,
		POST = unsupported,
	} },
	{ pattern = "^/api/session/[%w_%-]+$", methods = { DELETE = unsupported } },
	{ pattern = "^/api/session/[%w_%-]+/output$", methods = { GET = unsupported } },
	{ pattern = "^/api/session/[%w_%-]+/input$", methods = { POST = unsupported } },
	{ pattern = "^/api/session/[%w_%-]+/resize$", methods = { POST = unsupported } },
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
