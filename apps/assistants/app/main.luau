-- Assistants: an empty skeleton for now. NeoCloud serves the built page from public/ and hands every other request
-- to this handler. The design is the SwiftUI prototype in requirements/prototype; the web UI comes after its review.
local http = require("@neocloud/http")
local json = require("@neocloud/json")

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

-- No items yet: the page shows its empty state. An empty Lua table would go out as {}, so send a JSON array.
http.on_request(function(request)
	if request.method == "GET" and request.path == "/api/health" then
		return { status = "ok" }
	end
	if request.method == "GET" and request.path == "/api/items" then
		return json.array():to_table()
	end
	return http.response(404, { error = "Not found" })
end)
