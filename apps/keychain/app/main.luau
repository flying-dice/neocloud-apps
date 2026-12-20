-- Keychain: the host's credential store, through the keyring module. This is the only app with that grant.
-- Other apps ask for a secret through the `secrets_get` export, which is shared with Agents alone.
local http = require("neocloud:http")
local sql = require("neocloud:sql")
local keyring = require("@keyring")

local headers = { ["cache-control"] = "no-store" }

pcall(function()
    require("kv://apps/registry"):put("keychain", {
        title = "Keychain", url = "/apps/keychain/", icon = "lock_shield", color = "#5742ce",
        description = "Store and reveal credentials for the apps and agents on this machine.",
    })
end)

-- The keyring holds every secret. The app's own table lists only the service and account names, because a
-- keyring search is not guaranteed to report them.
local ready = false
local function setup()
    if ready then return end
    sql.batch({
        { sql = "SELECT pg_advisory_xact_lock(hashtext(current_schema()))" },
        { sql = "CREATE TABLE IF NOT EXISTS items (service text NOT NULL, account text NOT NULL, PRIMARY KEY (service, account))" },
    })
    ready = true
end

local store
local function open()
    if store then return store end
    local opened, problem = keyring.store()
    if opened then store = opened end
    return opened, problem
end

local function reply(status, payload) return http.response(status, payload, headers) end
local function fail(status, message) return reply(status, { error = message }) end

local function text(value, limit)
    return type(value) == "string" and #value > 0 and #value <= limit and not value:find("\0", 1, true)
end

local function field(body, name)
    if type(body) == "table" then return body[name] end
    if type(body) == "userdata" then return body:get(name) end
end

local function list()
    local rows = sql.query("SELECT service, account FROM items ORDER BY service, account", {})
    local items = {}
    for i = 1, rows:len() do
        local row = rows:get(i)
        table.insert(items, { service = row:get("service"), account = row:get("account") })
    end
    return items
end

local function body_of(req)
    if req:length() > 65536 then return nil, fail(413, "The request is too large.") end
    local ok, body = pcall(req.json, req)
    if not ok or type(body) ~= "userdata" then return nil, fail(400, "Use a JSON object.") end
    return body
end

local function pair(body)
    local service, account = field(body, "service"), field(body, "account")
    if not (text(service, 200) and text(account, 200)) then return nil end
    return service, account
end

local function availability()
    local opened, problem = open()
    if opened then
        return { status = "ok", readiness = "ready", credential_access = true,
            capabilities = { "list", "add", "delete", "reveal" } }
    end
    return { status = "ok", readiness = "partial", credential_access = false,
        reason = problem and problem.message or "The credential store is unavailable." }
end

http.on_request(function(req)
    local method, path = req.method, req.path
    if method == "GET" and (path == "/api/health" or path == "/api/capabilities") then
        return reply(200, availability())
    end
    if path ~= "/api/items" and path ~= "/api/items/reveal" and path ~= "/api/items/remove" then
        return fail(404, "There is no such operation.")
    end
    setup()
    local opened, problem = open()
    if not opened then return fail(503, problem and problem.message or "The credential store is unavailable.") end

    if method == "GET" and path == "/api/items" then return reply(200, { items = list() }) end
    if method ~= "POST" then return fail(405, "That method isn't allowed here.") end
    local body, bad = body_of(req)
    if not body then return bad end
    local service, account = pair(body)
    if not service then return fail(400, "Give a service and an account of at most 200 characters.") end
    local entry = opened:entry(service, account)

    if path == "/api/items" then
        local password = field(body, "password")
        if not text(password, 4000) then return fail(400, "Give a secret of at most 4,000 characters.") end
        if entry:get_password() ~= nil then return fail(409, "Already stored.") end
        local stored, why = entry:set_password(password)
        if not stored then return fail(500, why and why.message or "The secret could not be stored.") end
        sql.exec("INSERT INTO items (service, account) VALUES ($1, $2) ON CONFLICT DO NOTHING", { service, account })
    elseif path == "/api/items/reveal" then
        local password = entry:get_password()
        if password == nil then return fail(404, "There is no such credential.") end
        return reply(200, { password = password })
    else
        entry:delete_credential()
        sql.exec("DELETE FROM items WHERE service = $1 AND account = $2", { service, account })
    end
    return reply(200, { items = list() })
end)

-- For the Agents app: the stored names (never the secrets), and the secret behind a service and account.
return {
    secrets_list = function()
        setup()
        return { items = list() }
    end,
    secrets_get = function(input)
        local service, account = pair(input)
        if not service then return { error = "Give a service and an account." } end
        local opened = open()
        if not opened then return { error = "The credential store is unavailable." } end
        local password = opened:entry(service, account):get_password()
        if password == nil then return { error = "There is no such credential." } end
        return { password = password }
    end,
}
