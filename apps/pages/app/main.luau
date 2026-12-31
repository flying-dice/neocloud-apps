-- Pages on a host that can't publish sites.
--
-- A site is a folder of the machine that a web server serves, and this host gives apps neither: no files of the machine
-- and no Docker for the server. So Pages keeps no sites, and each operation, also the list, answers 501 with the reason
-- and changes nothing. The window shows it as "Hosting Unavailable" (story 019).
local http = require("@neocloud/http")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("pages", {
			title = "Pages", url = "/apps/pages/", icon = "globe", color = "#5b5bd6",
			description = "Publish folders as sites, on hosts that can serve them.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local NO_STORE = { ["cache-control"] = "no-store" }

local function reply(status, payload)
	return http.response(status, payload, NO_STORE)
end

local function fail(status, message)
	return reply(status, { error = message })
end

local NO_HOSTING = "This NeoCloud host gives apps no Docker and no folders of the machine, so Pages can’t publish sites here. "
	.. "Use a host that can serve folders."
local WHY = " this NeoCloud host gives apps no Docker and no folders of the machine."

-- What each path would do, by its method.
local SITE = {
	PATCH = "The site can’t be changed:" .. WHY,
	DELETE = "The site can’t be removed:" .. WHY,
}
local UNSUPPORTED = {
	["/api/workspace/sites"] = { GET = NO_HOSTING, POST = "The site was not added:" .. WHY },
	["/api/workspace/settings"] = { PUT = "The setting was not saved:" .. WHY },
	["/api/workspace/server"] = { POST = "The server can’t be started:" .. WHY },
	["/api/workspace/log"] = { GET = "There is no log, because no server runs:" .. WHY },
}

-- Changes are taken only from Pages itself, also those that are refused afterwards.
local function is_own(req)
	local site = req:header("sec-fetch-site")
	if site and site ~= "same-origin" and site ~= "none" then
		return false
	end
	-- The custom header makes cross-origin browser writes require a CORS preflight.
	return req.method == "GET" or req.method == "HEAD" or req:header("x-workspace-request") == "1"
end

http.on_request(function(req)
	local path, method = req.path, req.method
	if path == "/api/health" then
		if method ~= "GET" then
			return fail(405, "Method not allowed")
		end
		return reply(200, { status = "ok" })
	end
	local operations = UNSUPPORTED[path] or (path:match("^/api/workspace/sites/%d+$") and SITE)
	if not operations then
		return fail(404, "Not found")
	end
	if not is_own(req) then
		return fail(403, "Send this change from the Pages workspace.")
	end
	if not operations[method] then
		return fail(405, "Method not allowed")
	end
	return reply(501, { error = operations[method], code = "unsupported" })
end)
