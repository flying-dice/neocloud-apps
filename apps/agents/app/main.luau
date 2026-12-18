local http = require("neocloud:http")
local sql = require("neocloud:sql")
local url = require("@neoc/url")
local unicode = require("@neoc/unicode")
local kv = require("neocloud:kv")
local Request = require("request")

local providers = {
    remote = { supported = false, reason = "No operator-approved ACP provider is configured." },
    container = { supported = false, reason = "This node has no isolated container runner for agents." },
    program = { supported = false, reason = "This node has no restricted program runner for agents." },
}

pcall(function()
    require("kv://apps/registry"):put("agents", {
        title = "Agents", url = "/apps/agents/", icon = "cube_box", color = "#5742ce",
        description = "Register remote agents. Chat requires an approved ACP provider.",
    })
end)

-- A picture is a data URL in the app's own KV, under picture/<agent id>.
local PICTURES = "picture/"

local ready = false
local function setup()
    if ready then return end
    sql.batch({
        { sql = "SELECT pg_advisory_xact_lock(hashtext(current_schema()))" },
        { sql = [[CREATE TABLE IF NOT EXISTS agents (
            id serial PRIMARY KEY,
            name text NOT NULL,
            endpoint text NOT NULL,
            folder text NOT NULL
        );
        CREATE OR REPLACE FUNCTION register_agent(agent_name text, agent_endpoint text, agent_folder text)
            RETURNS integer LANGUAGE plpgsql AS $$
        DECLARE new_id integer;
        BEGIN
            LOCK TABLE agents IN SHARE ROW EXCLUSIVE MODE;
            IF (SELECT count(*) FROM agents) >= 200 THEN RETURN NULL; END IF;
            INSERT INTO agents (name, endpoint, folder)
                VALUES (agent_name, agent_endpoint, agent_folder) RETURNING id INTO new_id;
            RETURN new_id;
        END
        $$;]] },
    })
    ready = true
end

local function trim(value)
    return type(value) == "string" and value:match("^%s*(.-)%s*$") or ""
end

local function board()
    local row = sql.query([[SELECT json_build_object(
        'agents', coalesce(json_agg(json_build_object(
            'id', id, 'name', name, 'kind', 'remote', 'endpoint', endpoint, 'folder', folder)
            ORDER BY lower(name), id), '[]'::json),
        'providers', $1::jsonb) AS doc FROM agents]], { providers }):get(1)
    local doc = row:get("doc")
    -- Pictures are in KV, not the table: attach each agent's, so the list carries them.
    local agents = doc:get("agents")
    for i = 1, agents:len() do
        local agent = agents:get(i)
        local picture = kv.get(PICTURES .. agent:get("id"))
        if picture ~= nil then agent:set("picture", picture) end
    end
    return Request.json(200, doc)
end

local function save(req, id)
    -- Older registrations may have expanded during percent encoding. A PUT can
    -- carry that stored address only so the operator can keep it during an edit.
    -- The body can carry a picture: a small image as a base64 data URL, stored in KV.
    local body, failure = Request.body(req, 131072)
    if not body then return failure end
    if body:get("kind") ~= "remote" then
        return Request.failure(422, "Only a remote registration is available on this node.")
    end
    if body:get("token") ~= nil or body:get("secret") ~= nil or body:get("credentials") ~= nil then
        return Request.failure(422, "This node has no credential service for storing agent tokens.")
    end

    local name = trim(body:get("name"))
    if name == "" or unicode.grapheme_count(name) > 80 then
        return Request.failure(422, "Use a name of 1 to 80 characters.")
    end
    local endpoint = trim(body:get("endpoint"))
    if endpoint == "" or not endpoint:match("^wss?://") then
        return Request.failure(422, "Use a WebSocket address, such as wss://agents.example.test/acp.")
    end
    local info = url.parse(endpoint)
    if not info or not info.host then
        return Request.failure(422, "Use a WebSocket address with a host.")
    end
    if info.username ~= "" or info.password ~= nil or info.query ~= nil or info.fragment ~= nil then
        return Request.failure(422, "Use a public endpoint address without credentials, a query, or a fragment.")
    end
    local folder = trim(body:get("folder"))
    if folder == "" then folder = "/" end
    if #folder > 2000 or folder:sub(1, 1) ~= "/" or folder:find("[%z\r\n]") then
        return Request.failure(422, "Use an absolute work folder, such as /.")
    end

    -- A picture is a PNG, JPEG or WebP data URL, never SVG: it is drawn in an <img>, and an empty one removes it. 60,000
    -- characters keeps the request under the gateway's 64 KiB body limit.
    local picture = body:get("picture")
    if picture == nil or picture == "" then
        picture = ""
    else
        local kind = type(picture) == "string" and #picture <= 60000
            and picture:match("^data:image/(%a+);base64,[A-Za-z0-9+/]+=?=?$")
        if kind ~= "png" and kind ~= "jpeg" and kind ~= "webp" then
            return Request.failure(422, "Choose a PNG, JPEG or WebP picture that is small enough to store.")
        end
    end

    local address_fits = unicode.grapheme_count(endpoint) <= 2000
        and unicode.grapheme_count(info.href) <= 2000
    local address_limit = "Use a WebSocket address of at most 2,000 characters after normalisation."
    if not id and not address_fits then
        return Request.failure(422, address_limit)
    end

    local saved_id = id
    if id then
        local updated = sql.exec([[UPDATE agents SET name = $1, endpoint = $2, folder = $3
            WHERE id = $4 AND ($5::boolean OR endpoint = $2)]],
            { name, info.href, folder, id, address_fits })
        if updated == 0 then
            if not address_fits then return Request.failure(422, address_limit) end
            return Request.failure(404, "There is no such agent.")
        end
    else
        local result = sql.query("SELECT register_agent($1::text, $2::text, $3::text) AS id",
            { name, info.href, folder }):get(1)
        saved_id = result:get("id")
        if not saved_id then return Request.failure(409, "Remove an agent before registering more than 200.") end
    end
    if picture ~= "" then
        kv.put(PICTURES .. saved_id, picture)
    elseif id then
        kv.delete(PICTURES .. saved_id)
    end
    return Request.json(id and 200 or 201, {
        id = saved_id, name = name, kind = "remote", endpoint = info.href, folder = folder,
        picture = picture ~= "" and picture or nil,
    })
end

http.on_request(function(req)
    if req.method == "GET" and req.path == "/api/health" then
        return Request.json(200, { status = "ok", readiness = "partial", providers = providers })
    end
    local item = req.path:match("^/api/agents/(%d+)$")
    local collection = req.path == "/api/agents"
    if not item and not collection then return Request.failure(404, "There is no such operation.") end
    if item and (#item > 10 or tonumber(item) > 2147483647) then
        return Request.failure(404, "There is no such agent.")
    end
    if req.method == "GET" and collection then
        setup()
        return board()
    end
    local writes = (req.method == "POST" and collection) or (item and (req.method == "PUT" or req.method == "DELETE"))
    if not writes then return Request.failure(405, "There is no such operation for this method.") end
    if not Request.registry_write(req) then
        return Request.failure(403, "Open Agents directly to change a registration.")
    end
    setup()
    if req.method == "POST" and collection then return save(req) end
    if req.method == "PUT" and item then return save(req, tonumber(item)) end
    local count = sql.exec("DELETE FROM agents WHERE id = $1", { tonumber(item) })
    if count == 0 then return Request.failure(404, "There is no such agent.") end
    kv.delete(PICTURES .. item)
    return Request.json(200, { removed = true })
end)
