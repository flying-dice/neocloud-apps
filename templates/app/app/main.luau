-- The starter's API. NeoCloud serves the built page from public/ and hands every other request to this handler.
-- Replace the sample items with the app's own data, for example from a KV namespace the manifest declares.
local http = require("neocloud:http")

-- Harmless sample data: what to change first in a generated app.
local ITEMS = {
	{
		id = "identity",
		title = "Name the app",
		summary = "Give the app its own name, title and description.",
		file = "app/neocloud.json",
		detail = "The manifest's app name becomes the archive prefix and the path the app is served at. Declare only the platform modules and resource permissions the app needs.",
	},
	{
		id = "requirements",
		title = "Write the requirements",
		summary = "Replace the starter vault with the app's stories and decisions.",
		file = "requirements/index.md",
		detail = "Build and review the SwiftUI prototype before the web UI, then express its design with Framework7's components and theme variables.",
	},
	{
		id = "api",
		title = "Serve the app's data",
		summary = "Answer the page's API requests from Luau.",
		file = "app/main.luau",
		detail = "The page reads api/items relative to its mount. Keep api/health for checks and add the routes the app needs.",
	},
	{
		id = "pages",
		title = "Build the pages",
		summary = "Shape the list and the detail around the app's own items.",
		file = "src/",
		detail = "Each page is a Framework7 Page with its Navbar. The list is the master page, so an item opens beside it on wide windows and over it on phones.",
	},
}

http.on_request(function(request)
	if request.method == "GET" and request.path == "/api/health" then
		return { status = "ok" }
	end
	if request.method == "GET" and request.path == "/api/items" then
		return ITEMS
	end
	return http.response(404, { error = "Not found" })
end)
