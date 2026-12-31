-- Keychain on a host with no credential store.
--
-- This host gives apps no keyring, and `@neocloud/sql` and `@neocloud/kv` are no place for secrets. So nothing is kept
-- here, not even the names of items: the window is told that there is no keychain and why (story 014), and each
-- operation answers 501. The body of a request, which can hold a password, is never read, kept or written to the log.
local http = require("@neocloud/http")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app.
do
    local ok, problem = pcall(function()
        require("kv://apps/registry"):put("keychain", {
            title = "Keychain", url = "/apps/keychain/", icon = "lock_shield", color = "#5742ce",
            description = "Passwords for your apps, on hosts with a credential store.",
        })
    end)
    if not ok then print("not on the desktop: " .. tostring(problem)) end
end

local headers = { ["cache-control"] = "no-store" }
local function reply(status, payload) return http.response(status, payload, headers) end
local function fail(status, message) return reply(status, { error = message }) end

local NO_STORE = "This NeoCloud host gives apps no credential store, so there is nowhere to keep passwords."

local LIST = "The items can’t be listed: this NeoCloud host gives apps no credential store."
local ADD = "Nothing was kept: this NeoCloud host gives apps no credential store. Keep this password in a password manager instead."
local REVEAL = "The password can’t be shown: this NeoCloud host gives apps no credential store."
local REMOVE = "Nothing was deleted: this NeoCloud host gives apps no credential store."

local UNSUPPORTED = {
    ["/api/items"] = { GET = LIST, POST = ADD },
    ["/api/items/reveal"] = { POST = REVEAL },
    ["/api/items/remove"] = { POST = REMOVE },
}

http.on_request(function(req)
    local method, path = req.method, req.path
    if path == "/api/health" or path == "/api/capabilities" then
        if method ~= "GET" then return fail(405, "That method isn't allowed here.") end
        -- The app is well (`status`), and the window reads the rest to say that there is no keychain.
        return reply(200, { status = "ok", readiness = "partial", credential_access = false, reason = NO_STORE })
    end
    local operations = UNSUPPORTED[path]
    if not operations then return fail(404, "There is no such operation.") end
    local message = operations[method]
    if not message then return fail(405, "That method isn't allowed here.") end
    return fail(501, message)
end)
