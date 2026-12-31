-- DNS: the names of a home network and the settings of its DNS server, kept in the app's own database.
--
-- This host gives apps no DNS server to run and no Docker to run one in. So what is kept here is what the person wants
-- (story 016): every answer says that no server runs (`supported = false`), and turning one on, its log and its Docker
-- answer 501 and change nothing.
local http = require("@neocloud/http")
local json = require("@neocloud/json")
local sql = require("@neocloud/sql")
local Request = require("./request")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app.
do
    local ok, problem = pcall(function()
        require("kv://apps/registry"):put("dns", {
            title = "DNS", url = "/apps/dns/", icon = "globe", color = "#007d80",
            description = "Manage names and settings.",
        })
    end)
    if not ok then print("not on the desktop: " .. tostring(problem)) end
end

local NO_SERVER = "This NeoCloud host gives apps no DNS server to run. Names and settings are kept, but nothing answers for them."

-- The operations that need a DNS server or Docker, each with its only method.
local UNSUPPORTED = {
    ["/api/server"] = { method = "PUT",
        error = "The DNS server can’t be turned on or off: this NeoCloud host gives apps no DNS server to run. Your names and settings are kept." },
    ["/api/server/retry"] = { method = "POST",
        error = "The DNS server can’t be started: this NeoCloud host gives apps no DNS server to run. Your names and settings are kept." },
    ["/api/log"] = { method = "GET",
        error = "There is no log: this NeoCloud host gives apps no DNS server to run." },
    ["/api/docker"] = { method = "PUT",
        error = "Docker can’t be chosen: this NeoCloud host gives apps no access to Docker. The address was not kept." },
}

-- The server as the window and agents read it. `port` is the one saved in the settings, on which nothing listens.
local function server(port)
    return { supported = false, enabled = false, state = "absent", port = port, current = true,
        capabilities = json.array():to_table(), problem = NO_SERVER }
end

local schema = [[
CREATE TABLE IF NOT EXISTS records (
    name text NOT NULL,
    address inet NOT NULL,
    subdomains boolean NOT NULL DEFAULT false,
    PRIMARY KEY (name, address)
);
CREATE TABLE IF NOT EXISTS settings (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    port integer NOT NULL DEFAULT 53 CHECK (port BETWEEN 1 AND 65535),
    upstream text NOT NULL DEFAULT '',
    log_every boolean NOT NULL DEFAULT false
);
INSERT INTO settings (singleton) VALUES (true) ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION natural_name(value text) RETURNS text
    LANGUAGE sql IMMUTABLE AS $$
    SELECT string_agg(CASE WHEN parts[1] ~ '^[0-9]+$'
        THEN lpad(parts[1], 64, '0') ELSE parts[1] END, '' ORDER BY n)
    FROM regexp_matches(value, '([0-9]+|[^0-9]+)', 'g') WITH ORDINALITY AS matches(parts, n)
$$;
CREATE OR REPLACE FUNCTION add_dns_record(record_name text, record_address inet, wildcard boolean)
    RETURNS text LANGUAGE plpgsql AS $$
BEGIN
    PERFORM singleton FROM settings WHERE singleton FOR UPDATE;
    IF EXISTS (SELECT 1 FROM records WHERE name = record_name AND address = record_address) THEN
        RETURN 'duplicate';
    END IF;
    IF (SELECT count(*) FROM records) >= 500 THEN RETURN 'limit'; END IF;
    INSERT INTO records (name, address, subdomains) VALUES (record_name, record_address, wildcard);
    RETURN 'added';
END
$$;
]]

local ready = false
local function setup()
    if ready then return end
    sql.batch({
        { sql = "SELECT pg_advisory_xact_lock(hashtext(current_schema()))" },
        { sql = schema },
    })
    ready = true
end

local function trim(value)
    return type(value) == "string" and value:match("^%s*(.-)%s*$") or ""
end

local function valid_v4(address)
    local count = 0
    for piece in address:gmatch("[^.]+") do
        if not piece:match("^%d+$") or #piece > 3 or (#piece > 1 and piece:sub(1, 1) == "0")
            or tonumber(piece) > 255 then
            return false
        end
        count += 1
    end
    return count == 4 and address:match("^%d+%.%d+%.%d+%.%d+$") ~= nil
end

local function first(statement, params)
    return sql.query(statement, params):get(1)
end

local function saved_port()
    return first("SELECT port FROM settings WHERE singleton"):get("port")
end

local function canonical_address(input)
    local addr = trim(input)
    if #addr == 0 or #addr > 45 then return nil end
    if addr:find(":", 1, true) then
        if not addr:match("^[%x:.]+$") then return nil end
        if addr:find(".", 1, true) and not valid_v4(addr:match("[^:]+$") or "") then return nil end
    elseif not valid_v4(addr) then
        return nil
    end
    return first([[SELECT CASE WHEN pg_input_is_valid($1::text, 'inet')
        THEN host($1::text::inet) ELSE null END AS address]], { addr }):get("address")
end

local name_error = "Only letters, digits, hyphens and dots, like nas.example.test."
local address_error = "Not an IP address, like 192.0.2.10 or 2001:db8::10."
local function canonical_name(input)
    local name = trim(input):lower():gsub("%.$", "")
    if valid_v4(name) or name:find(":", 1, true) then
        return nil, "Put the IP address in Address."
    end
    if #name == 0 or #name > 253 or not name:match("^[a-z0-9.-]+$")
        or name:sub(1, 1) == "." or name:sub(-1) == "." or name:find("..", 1, true) then
        return nil, name_error
    end
    for segment in name:gmatch("[^.]+") do
        if #segment > 63 or segment:sub(1, 1) == "-" or segment:sub(-1) == "-" then
            return nil, name_error
        end
    end
    return name
end

local function board(agent)
    local row = first([[SELECT port, jsonb_build_object(
        'upstream', CASE WHEN upstream = '' THEN '[]'::json ELSE to_json(string_to_array(upstream, ', ')) END,
        'records', (SELECT coalesce(json_agg(json_build_object(
            'name', name, 'address', host(address), 'subdomains', subdomains)
            ORDER BY natural_name(name), name, address), '[]'::json) FROM records)
    ) || CASE WHEN $1::boolean THEN '{}'::jsonb ELSE jsonb_build_object(
        'settings', jsonb_build_object('port', port, 'upstream', upstream, 'log_every', log_every)
    ) END AS doc FROM settings WHERE singleton]], { agent == true })
    local doc = row:get("doc")
    doc:set("server", server(row:get("port")))
    return Request.json(200, doc)
end

local function add(req)
    local payload, invalid = Request.body(req)
    if not payload then return invalid end
    local name, message = canonical_name(payload:get("name"))
    if not name then return Request.failure(422, message) end
    local address = canonical_address(payload:get("address"))
    if not address then return Request.failure(422, address_error) end
    local subdomains = payload:get("subdomains")
    if subdomains ~= nil and type(subdomains) ~= "boolean" then
        return Request.failure(422, "Every Name Under It must be on or off.")
    end
    local result = first("SELECT add_dns_record($1::text, $2::inet, $3::boolean) AS outcome",
        { name, address, subdomains == true }):get("outcome")
    if result == "duplicate" then
        return Request.failure(409, "That name and address are already held.")
    end
    if result ~= "added" then
        return Request.failure(409, "Remove a record before adding more than 500.")
    end
    return Request.json(201, { name = name, address = address, subdomains = subdomains == true, server = server(saved_port()) })
end

local function remove(req, whole_name_allowed)
    local name, message = canonical_name(req:param("name"))
    if not name then return Request.failure(422, message) end
    local input = req:param("address")
    local count
    if input ~= nil or not whole_name_allowed then
        local address = canonical_address(input)
        if not address then return Request.failure(422, address_error) end
        count = sql.exec("DELETE FROM records WHERE name = $1 AND address = $2::inet", { name, address })
    else
        count = sql.exec("DELETE FROM records WHERE name = $1", { name })
    end
    if count == 0 then return Request.failure(404, "There is no such record.") end
    return Request.json(200, { removed = count, server = server(saved_port()) })
end

local function save_settings(req, field)
    local body, failure = Request.body(req)
    if not body then return failure end
    local input = body:get("value")
    if field == "port" then
        local value = trim(input)
        local number = value:match("^%d+$") and tonumber(value)
        if not number or number < 1 or number > 65535 then
            return Request.failure(422, "A number from 1 to 65535.")
        end
        sql.exec("UPDATE settings SET port = $1 WHERE singleton", { number })
    elseif field == "upstream" then
        if type(input) ~= "string" or #input > 400 then
            return Request.failure(422, "Use at most 400 characters for upstream servers.")
        end
        local addresses, seen = {}, {}
        for piece in input:gmatch("[^,%s]+") do
            local address = canonical_address(piece)
            if not address then
                return Request.failure(422, "Not an IP address: " .. piece .. ".")
            end
            if not seen[address] then
                if #addresses == 8 then return Request.failure(422, "Use at most 8 upstream servers.") end
                table.insert(addresses, address)
                seen[address] = true
            end
        end
        sql.exec("UPDATE settings SET upstream = $1 WHERE singleton", { table.concat(addresses, ", ") })
    elseif field == "log_every" then
        if type(input) ~= "boolean" then return Request.failure(422, "Logging must be on or off.") end
        sql.exec("UPDATE settings SET log_every = $1 WHERE singleton", { input })
    else
        return Request.failure(404, "There is no such setting.")
    end
    return board()
end

http.on_request(function(req)
    if req.path == "/api/health" then
        if req.method ~= "GET" then return Request.failure(405, "There is no such operation for this method.") end
        return Request.json(200, { status = "ok" })
    end
    local unsupported = UNSUPPORTED[req.path]
    if unsupported then
        if req.method ~= unsupported.method then
            return Request.failure(405, "There is no such operation for this method.")
        end
        return Request.failure(501, unsupported.error)
    end
    local agent = req.path == "/api/agent/records"
    local setting = req.path:match("^/api/settings/([a-z_]+)$")
    local known = agent or setting or req.path == "/api/board" or req.path == "/api/records"
    if not known then return Request.failure(404, "There is no such operation.") end
    local accepted, denied = Request.accepts(req)
    if not accepted then return denied end
    setup()
    if req.method == "GET" and (agent or req.path == "/api/board") then return board(agent) end
    if req.method == "POST" and (agent or req.path == "/api/records") then return add(req) end
    if req.method == "DELETE" and (agent or req.path == "/api/records") then return remove(req, agent) end
    if req.method == "PUT" and setting then return save_settings(req, setting) end
    return Request.failure(405, "There is no such operation for this method.")
end)
