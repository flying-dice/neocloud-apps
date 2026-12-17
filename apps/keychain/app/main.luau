local http = require("neocloud:http")

local headers = { ["cache-control"] = "no-store" }
local message = "An operator-installed host credential adapter and owner authorization are required."

pcall(function()
    require("kv://apps/registry"):put("keychain", {
        title = "Keychain", url = "/apps/keychain/", icon = "lock_shield", color = "#5742ce",
        description = "Host credentials require an operator-installed adapter and owner authorization.",
    })
end)

http.on_request(function(req)
    if req.method == "GET" and req.path == "/api/health" then
        return http.response(200, {
            status = "ok", readiness = "partial",
            credential_access = false, reason = message,
        }, headers)
    end
    -- The browser gets a capability explanation only. No password or metadata endpoint is registered.
    if req.method == "GET" and req.path == "/api/capabilities" then
        return http.response(200, { credential_access = false, reason = message }, headers)
    end
    return http.response(404, { error = "There is no such operation." }, headers)
end)
