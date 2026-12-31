-- Assistants: NeoCloud serves the built page from public/ and hands every other request to this handler. The registry is
-- kept by Chats, whose API the page calls on the same origin (src/api.ts), so this app stores nothing itself.
local http = require("@neocloud/http")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app, and this app
-- allowlists its URI in neocloud.json. The entry updates whenever the app loads.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("assistants", {
			title = "Assistants",
			url = "/apps/assistants/",
			icon = "person_crop_circle",
			color = "#636366",
			description = "Add and register assistants, remote or in a container, as Contacts keeps people.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local function fail(status, message)
	return http.response(status, { error = message })
end

local routes = {
	["/api/health"] = function()
		return { status = "ok" }
	end,
	-- There never were items here. An empty list would say that there are no assistants, which only Chats knows.
	["/api/items"] = function()
		return fail(501, "Assistants keeps no items of its own. Read the registry from Chats, at /apps/chats/api/agents.")
	end,
}

http.on_request(function(request)
	local route = routes[request.path]
	if not route then
		return fail(404, "Not found")
	end
	if request.method ~= "GET" then
		return fail(405, "That method isn't allowed here.")
	end
	return route()
end)
