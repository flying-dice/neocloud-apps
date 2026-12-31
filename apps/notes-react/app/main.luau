-- The shell demo is a static page: NeoCloud serves it from public/ and hands every other request here.
local http = require("@neocloud/http")

http.on_request(function(request)
	if request.method == "GET" and request.path == "/api/health" then
		return { status = "ok" }
	end
	return http.response(404, { error = "Not found" })
end)
