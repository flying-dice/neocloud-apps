--[[
Chats keeps the assistants (the registry that the Assistants app edits through this API) and the chats with them.

NeoCloud runs no containers and opens no connections, so no assistant can answer here. The records can be read, edited
and deleted. Whatever needs a running assistant, Docker, Keychain or Skills answers 501 before anything is written.
]]
local http = require("@neocloud/http")
local json = require("@neocloud/json")
local kv = require("@neocloud/kv")
local sql = require("@neocloud/sql")
local unicode = require("@neocloud/unicode")
local url = require("@neocloud/url")
local Request = require("./request")

-- Show up on the desktop as soon as the app loads, before anyone opens it. The schema waits for the first request.
do
    local ok, problem = pcall(function()
        require("kv://apps/registry"):put("chats", {
            title = "Chats", url = "/apps/chats/", icon = "chat_bubble_2_fill", color = "#2f7d4f",
            description = "Chat with assistants, one to one or in groups, as Messages does.",
        })
    end)
    if not ok then print("not on the desktop: " .. tostring(problem)) end
end

local providers = {
    remote = { supported = false, reason = "This server can't connect to a remote assistant, so it can't chat here." },
    container = { supported = false, reason = "This server can't run containers, so this assistant can't chat here." },
    program = { supported = false, reason = "This node has no restricted program runner for assistants." },
}

local NO_RUNNER = "This server can't run assistants, so nothing was sent or saved. "
    .. "Existing chats can still be read and organised. To chat, use a server that can run containers."
local NO_ANSWER = "This server can't run assistants, so no assistant is waiting for this answer, and it wasn't saved."
local NO_JOINING = "This server can't run assistants, so none can join a chat here. The chat wasn't changed."
local NO_LOGS = "This server doesn't run containers, so it has no assistant logs. Read them where the assistant runs."
local NO_CHOICES = "This server can't list container images, Keychain items or skills. "
    .. "Edit an existing container assistant, or register a remote one."
local NO_SECRETS = "This server has no Keychain, so a new secret can't be attached, and nothing was saved. "
    .. "Remove the secret and save again. References the assistant already had can stay."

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
        ALTER TABLE agents ALTER COLUMN endpoint DROP NOT NULL;
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'remote';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS image text NOT NULL DEFAULT '';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS command text NOT NULL DEFAULT '';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS skills_dir text NOT NULL DEFAULT '';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS env jsonb NOT NULL DEFAULT '[]';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS skills jsonb NOT NULL DEFAULT '[]';
        ALTER TABLE agents ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';
        CREATE TABLE IF NOT EXISTS chats (
            id bigserial PRIMARY KEY,
            agent_id integer NOT NULL,
            title text NOT NULL,
            session_id text,
            container text,
            working boolean NOT NULL DEFAULT false,
            running boolean NOT NULL DEFAULT false,
            heartbeat timestamptz NOT NULL DEFAULT now(),
            updated timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS items (
            seq bigserial PRIMARY KEY,
            chat_id bigint NOT NULL,
            id text NOT NULL,
            doc jsonb NOT NULL
        );
        CREATE INDEX IF NOT EXISTS items_chat ON items (chat_id, seq);
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS deleted boolean NOT NULL DEFAULT false;
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS unread boolean NOT NULL DEFAULT false;
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS muted boolean NOT NULL DEFAULT false;
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS members jsonb NOT NULL DEFAULT '[]';
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'Ask';
        ALTER TABLE chats ADD COLUMN IF NOT EXISTS effort text NOT NULL DEFAULT 'Medium';
        CREATE TABLE IF NOT EXISTS chat_sessions (
            chat_id bigint NOT NULL,
            agent_id integer NOT NULL,
            session_id text NOT NULL,
            PRIMARY KEY (chat_id, agent_id)
        );]] },
    })
    ready = true
end

local function trim(value)
    return type(value) == "string" and value:match("^%s*(.-)%s*$") or ""
end

local function has_nul(text)
    return text:find("\0", 1, true) ~= nil
end

--- A JSON array of a body as a plain table, or nil for any other value. A null in it is json.null.
local function list_of(value)
    if type(value) ~= "userdata" then return nil end
    local ok, items = pcall(function() return value:to_table() end)
    if not ok then return nil end
    for key in items do
        if type(key) ~= "number" then return nil end
    end
    return items
end

local ISO = [[to_char(%s AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')]]
local CHAT_FIELDS = [['id', c.id, 'title', c.title, 'agent', c.agent_id, 'updated', ]] .. ISO:format("c.updated") .. [[,
    'working', c.working, 'pinned', c.pinned, 'archived', c.archived, 'deleted', c.deleted, 'unread', c.unread,
    'muted', c.muted, 'members', c.members, 'mode', c.mode, 'effort', c.effort]]

local function board()
    local row = sql.query([[SELECT json_build_object(
        'agents', (SELECT coalesce(json_agg(json_build_object(
            'id', id, 'name', name, 'kind', kind, 'endpoint', endpoint, 'folder', folder,
            'image', image, 'command', command, 'skills_dir', skills_dir, 'env', env, 'skills', skills, 'notes', notes)
            ORDER BY lower(name), id), '[]'::json) FROM agents),
        'chats', (SELECT coalesce(json_agg(json_build_object(]] .. CHAT_FIELDS .. [[)
            ORDER BY c.updated DESC), '[]'::json) FROM chats c),
        'providers', $1::jsonb) AS doc]], { json.encode(providers) }):get(1)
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

-- ---- Registering an agent ----

local ENV_NAME = "^[A-Za-z_][A-Za-z0-9_]*$"

local function field_text(value, limit)
    return type(value) == "string" and #value > 0 and #value <= limit and not value:find("[%c]")
end

local function secret_key(secret)
    return secret.service .. "\0" .. secret.account
end

--- Reads a container registration's fields from the body: a table of them, or nil and the message to refuse with.
--- `env` and `skills` are JSON arrays, and `secrets` has the Keychain items that `env` names.
local function container_fields(body)
    local image = trim(body:get("image"))
    if not field_text(image, 300) or image:find("%s") then return nil, "Choose the image the agent runs." end
    local command = trim(body:get("command"))
    if not field_text(command, 500) then return nil, "Give the command the container runs, such as sysadmin-agent." end
    local skills_dir = trim(body:get("skills_dir"))
    if skills_dir == "" then skills_dir = "/root/.claude/skills" end
    if #skills_dir > 500 or skills_dir:sub(1, 1) ~= "/" or skills_dir:find("[%c]") then
        return nil, "Use an absolute skills folder, such as /root/.claude/skills."
    end

    local env, secrets, seen = json.array(), {}, {}
    if body:get("env") ~= nil then
        local list = list_of(body:get("env"))
        if not list then return nil, "Send the environment variables as a list." end
        if #list > 64 then return nil, "Use at most 64 environment variables." end
        for _, entry in list do
            local name = type(entry) == "table" and entry.name
            if type(name) ~= "string" or #name > 64 or not name:match(ENV_NAME) then
                return nil, "Name each environment variable with letters, digits and underscores."
            end
            if seen[name] then return nil, "Each environment variable name must be different." end
            seen[name] = true
            local secret = entry.secret
            if secret ~= nil and secret ~= json.null then
                if type(secret) ~= "table" or not (field_text(secret.service, 200) and field_text(secret.account, 200)) then
                    return nil, "Choose a Keychain item for " .. name .. "."
                end
                local named = { service = secret.service, account = secret.account }
                table.insert(secrets, named)
                env:push({ name = name, secret = named })
            else
                local value = entry.value
                if value == nil or value == json.null then value = "" end
                if type(value) ~= "string" or #value > 2000 or has_nul(value) then
                    return nil, "Use a value of at most 2,000 characters for " .. name .. "."
                end
                env:push({ name = name, value = value })
            end
        end
    end

    local skills = json.array()
    if body:get("skills") ~= nil then
        local chosen = list_of(body:get("skills"))
        if not chosen then return nil, "Send the skills as a list." end
        if #chosen > 50 then return nil, "Attach at most 50 skills." end
        for _, name in chosen do
            if type(name) ~= "string" or #name > 64 or not name:match("^[A-Za-z0-9][A-Za-z0-9_%.%-]*$") then
                return nil, "Choose skills from the Skills app."
            end
            skills:push(name)
        end
    end
    return { image = image, command = command, skills_dir = skills_dir, env = env, skills = skills, secrets = secrets }
end

--- Whether `secrets` names a Keychain item that the stored `env` (a JSON array, or nil for a new agent) doesn't.
local function adds_secret(secrets, env)
    local kept = {}
    for _, entry in env and env:to_table() or {} do
        if type(entry.secret) == "table" then kept[secret_key(entry.secret)] = true end
    end
    for _, secret in secrets do
        if not kept[secret_key(secret)] then return true end
    end
    return false
end

local function save(req, id)
    -- Older registrations may have expanded during percent encoding. A PUT can
    -- carry that stored address only so the operator can keep it during an edit.
    -- The body can carry a picture: a small image as a base64 data URL, stored in KV.
    local body, failure = Request.body(req, 262144)
    if not body then return failure end
    local kind = body:get("kind")
    if kind ~= "remote" and kind ~= "container" then
        return Request.failure(422, "Choose a remote or a container agent.")
    end
    if body:get("token") ~= nil or body:get("credentials") ~= nil then
        return Request.failure(422, "This registry keeps no tokens or credentials. Remove them and save again.")
    end

    local name = trim(body:get("name"))
    if name == "" or unicode.grapheme_count(name) > 80 or has_nul(name) then
        return Request.failure(422, "Use a name of 1 to 80 characters.")
    end
    local folder = trim(body:get("folder"))
    if folder == "" then folder = "/" end
    if #folder > 2000 or folder:sub(1, 1) ~= "/" or folder:find("[\r\n]") or has_nul(folder) then
        return Request.failure(422, "Use an absolute work folder, such as /.")
    end

    -- Notes: the person's own words about the assistant, as a contact's notes.
    local notes = body:get("notes")
    if notes == nil then notes = "" end
    if type(notes) ~= "string" or unicode.grapheme_count(notes) > 4000 or has_nul(notes) then
        return Request.failure(422, "Keep the notes to 4,000 characters.")
    end

    -- A picture is a PNG, JPEG or WebP data URL, never SVG: it is drawn in an <img>, and an empty one removes it.
    local picture = body:get("picture")
    if picture == nil or picture == "" then
        picture = ""
    else
        local image_kind = type(picture) == "string" and #picture <= 200000
            and picture:match("^data:image/(%a+);base64,[A-Za-z0-9+/]+=?=?$")
        if image_kind ~= "png" and image_kind ~= "jpeg" and image_kind ~= "webp" then
            return Request.failure(422, "Choose a PNG, JPEG or WebP picture that is small enough to store.")
        end
    end

    local fields, info, address_fits
    if kind == "container" then
        local problem
        fields, problem = container_fields(body)
        if not fields then return Request.failure(422, problem) end
    else
        local endpoint = trim(body:get("endpoint"))
        if endpoint == "" or not endpoint:match("^wss?://") then
            return Request.failure(422, "Use a WebSocket address, such as wss://agents.example.test/acp.")
        end
        info = url.parse(endpoint)
        if not info or not info.host then
            return Request.failure(422, "Use a WebSocket address with a host.")
        end
        if info.username ~= "" or info.password ~= nil or info.query ~= nil or info.fragment ~= nil then
            return Request.failure(422, "Use a public endpoint address without credentials, a query, or a fragment.")
        end
        address_fits = unicode.grapheme_count(endpoint) <= 2000 and unicode.grapheme_count(info.href) <= 2000
    end
    local address_limit = "Use a WebSocket address of at most 2,000 characters after normalisation."
    if info and not id and not address_fits then return Request.failure(422, address_limit) end

    local stored
    if id then
        stored = sql.query("SELECT env FROM agents WHERE id = $1 AND kind = $2", { id, kind }):get(1)
        if not stored then return Request.failure(404, "There is no such agent.") end
    end
    if fields and adds_secret(fields.secrets, stored and stored:get("env")) then
        return Request.unsupported(NO_SECRETS)
    end

    local saved_id = id
    if id then
        local updated
        if fields then
            updated = sql.exec([[UPDATE agents SET name = $1, folder = $2, image = $3, command = $4, skills_dir = $5,
                env = $6::jsonb, skills = $7::jsonb, notes = $8 WHERE id = $9 AND kind = 'container']],
                { name, folder, fields.image, fields.command, fields.skills_dir, fields.env, fields.skills, notes, id })
        else
            updated = sql.exec([[UPDATE agents SET name = $1, endpoint = $2, folder = $3, notes = $4
                WHERE id = $5 AND kind = 'remote' AND ($6::boolean OR endpoint = $2)]],
                { name, info.href, folder, notes, id, address_fits })
        end
        if updated == 0 then
            if info and not address_fits then return Request.failure(422, address_limit) end
            return Request.failure(404, "There is no such agent.")
        end
    else
        local rows
        if fields then
            rows = sql.query([[INSERT INTO agents (name, endpoint, folder, kind, image, command, skills_dir, env, skills, notes)
                SELECT $1, NULL, $2, 'container', $3, $4, $5, $6::jsonb, $7::jsonb, $8 WHERE (SELECT count(*) FROM agents) < 200
                RETURNING id]],
                { name, folder, fields.image, fields.command, fields.skills_dir, fields.env, fields.skills, notes })
        else
            rows = sql.query([[INSERT INTO agents (name, endpoint, folder, kind, notes)
                SELECT $1, $2, $3, 'remote', $4 WHERE (SELECT count(*) FROM agents) < 200 RETURNING id]],
                { name, info.href, folder, notes })
        end
        if rows:len() == 0 then return Request.failure(409, "Remove an assistant before registering more than 200.") end
        saved_id = rows:get(1):get("id")
    end

    -- KV is outside the SQL transaction, and can be full, so say what was kept.
    local pictured, problem = pcall(function()
        if picture ~= "" then
            kv.put(PICTURES .. saved_id, picture)
        elseif id then
            kv.delete(PICTURES .. saved_id)
        end
    end)
    if not pictured then
        print("the picture of agent " .. saved_id .. " was not saved: " .. tostring(problem))
        if id then
            return Request.failure(503, "The details were saved, but the picture couldn't be changed. Try again.")
        end
        sql.exec("DELETE FROM agents WHERE id = $1", { saved_id })
        return Request.failure(503, "The picture couldn't be stored, so the assistant wasn't registered. Try again, or leave the picture out.")
    end

    -- An object and not a table, because a table can't hold the arrays' handles.
    local result = json.object()
    result:set("id", saved_id)
    result:set("name", name)
    result:set("kind", kind)
    result:set("folder", folder)
    result:set("notes", notes)
    if fields then
        for _, field in { "image", "command", "skills_dir", "env", "skills" } do result:set(field, fields[field]) end
    else
        result:set("endpoint", info.href)
    end
    if picture ~= "" then result:set("picture", picture) end
    return Request.json(id and 200 or 201, result)
end

--- Removes an agent, the chats with it, and its place in groups: all of it, or nothing.
local function remove_agent(id)
    local own = "(SELECT id FROM chats WHERE agent_id = $1)"
    local results = sql.batch({
        { sql = "DELETE FROM chat_sessions WHERE agent_id = $1 OR chat_id IN " .. own, params = { id } },
        { sql = "DELETE FROM items WHERE chat_id IN " .. own, params = { id } },
        { sql = "DELETE FROM chats WHERE agent_id = $1", params = { id } },
        { sql = [[UPDATE chats SET members = (SELECT coalesce(jsonb_agg(m), '[]'::jsonb) FROM jsonb_array_elements(members) m
            WHERE m <> to_jsonb($1::int)) WHERE members @> jsonb_build_array($1::int)]], params = { id } },
        { sql = "DELETE FROM agents WHERE id = $1", params = { id } },
    })
    if results:get(5):get("rows_affected") == 0 then return Request.failure(404, "There is no such agent.") end
    -- No later agent gets this id, so a picture that stays behind is never shown.
    local ok, problem = pcall(function() kv.delete(PICTURES .. id) end)
    if not ok then print("the picture of agent " .. id .. " was not removed: " .. tostring(problem)) end
    return Request.json(200, { removed = true })
end

-- ---- An assistant's card: its check and its logs ----

--- Whether an assistant can start here: none can, whatever its registration says.
local function check_agent(id)
    local agent = sql.query("SELECT kind, endpoint FROM agents WHERE id = $1", { id }):get(1)
    if not agent then return Request.failure(404, "There is no such assistant.") end
    local kind = agent:get("kind")
    local note = "Only the registration was read. Its image, Keychain items and skills can't be checked from this server."
    if kind == "remote" then note = "Registered at " .. tostring(agent:get("endpoint")) .. ". The address wasn't contacted." end
    local provider = providers[kind] or providers.program
    return Request.json(200, { ok = false, problems = { provider.reason }, notes = { note } })
end

local function agent_logs(id)
    if sql.query("SELECT 1 AS found FROM agents WHERE id = $1", { id }):len() == 0 then
        return Request.failure(404, "There is no such assistant.")
    end
    return Request.unsupported(NO_LOGS)
end

-- ---- Chats ----

local function chat_doc(id)
    local row = sql.query("SELECT json_build_object(" .. CHAT_FIELDS .. [[,
            'items', coalesce((SELECT json_agg(i.doc ORDER BY i.seq) FROM items i WHERE i.chat_id = c.id), '[]'::json)) AS doc
        FROM chats c WHERE c.id = $1]], { id }):get(1)
    return row and row:get("doc")
end

local function missing_chat() return Request.failure(404, "There is no such chat.") end

local MODES = { Ask = true, ["Accept Edits"] = true, Auto = true, Plan = true }
local EFFORTS = { Low = true, Medium = true, High = true }

--- The members a chat is left with, as a JSON array, and who leaves it; or nil and the response to refuse with.
--- Someone can leave a group, but nobody can join one on this server.
local function remaining_members(value, chat)
    local wanted = list_of(value)
    if not wanted then return nil, Request.failure(400, "Send the members as a list.") end
    if #wanted > 20 then return nil, Request.failure(422, "A group holds at most 20 assistants.") end
    local own, before, was = chat:get("agent_id"), chat:get("members"):to_table(), {}
    for _, member in before do was[member] = true end
    local list, seen, joins = json.array(), {}, false
    for _, item in wanted do
        local member = tonumber(item)
        if not member or member == own or seen[member] then return nil, Request.failure(422, "Choose each assistant once.") end
        seen[member] = true
        if not was[member] then
            local is_id = member % 1 == 0 and member > 0 and member <= 2147483647
            if not is_id or sql.query("SELECT 1 AS found FROM agents WHERE id = $1", { member }):len() == 0 then
                return nil, Request.failure(404, "There is no such assistant.")
            end
            joins = true
        end
        list:push(member)
    end
    if joins then return nil, Request.unsupported(NO_JOINING) end
    local left = {}
    for _, member in before do
        if not seen[member] then table.insert(left, member) end
    end
    return list, left
end

--- Changes what the person keeps about a chat: its name, pin, archive, Recently Deleted, read, alerts, group members,
--- permission mode and effort. Only the fields given change, and none do if one is refused.
local function update_chat(req, id)
    local body, failure = Request.body(req, 16384)
    if not body then return failure end
    local chat = sql.query("SELECT agent_id, members FROM chats WHERE id = $1", { id }):get(1)
    if not chat then return missing_chat() end

    local changes, params = {}, { id }
    local function change(column, value, cast)
        table.insert(params, value)
        table.insert(changes, column .. " = $" .. #params .. (cast or ""))
    end
    local title = body:get("title")
    if title ~= nil then
        title = trim(title)
        if title == "" or unicode.grapheme_count(title) > 120 or has_nul(title) then
            return Request.failure(422, "Use a name of 1 to 120 characters.")
        end
        change("title", title)
    end
    for _, flag in { "pinned", "archived", "deleted", "unread", "muted" } do
        local value = body:get(flag)
        if value ~= nil then
            if type(value) ~= "boolean" then return Request.failure(400, "Use true or false for " .. flag .. ".") end
            change(flag, value)
        end
    end
    local mode, effort = body:get("mode"), body:get("effort")
    if type(mode) == "string" and MODES[mode] then change("mode", mode) end
    if type(effort) == "string" and EFFORTS[effort] then change("effort", effort) end
    local left = {}
    local members = body:get("members")
    if members ~= nil then
        local list, rest = remaining_members(members, chat)
        if not list then return rest end
        change("members", list, "::jsonb")
        left = rest
    end

    if #changes > 0 then
        local statements = { { sql = "UPDATE chats SET " .. table.concat(changes, ", ") .. " WHERE id = $1", params = params } }
        -- A member who leaves takes their session with them.
        for _, member in left do
            table.insert(statements, { sql = "DELETE FROM chat_sessions WHERE chat_id = $1 AND agent_id = $2", params = { id, member } })
        end
        sql.batch(statements)
    end
    local doc = chat_doc(id)
    return doc and Request.json(200, doc) or missing_chat()
end

local function remove_chat(id)
    sql.batch({
        { sql = "DELETE FROM chat_sessions WHERE chat_id = $1", params = { id } },
        { sql = "DELETE FROM items WHERE chat_id = $1", params = { id } },
        { sql = "DELETE FROM chats WHERE id = $1", params = { id } },
    })
    return Request.json(200, { removed = true })
end

--- Ends a turn that a chat's record still shows as going on, such as one brought from another server. Nothing runs here,
--- so there is nothing else to stop: without this, the chat would say "Working…" for good.
local function end_turn(id)
    sql.batch({
        { sql = "UPDATE chats SET working = false, running = false, updated = now() WHERE id = $1 AND (working OR running)", params = { id } },
        { sql = [[UPDATE items SET doc = jsonb_set(doc, '{chosen}', '"stopped"')
            WHERE chat_id = $1 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL]], params = { id } },
    })
    local doc = chat_doc(id)
    if not doc then return missing_chat() end
    -- A handle cannot sit inside a plain table, so build the object.
    local out = json.object()
    out:set("chat", doc)
    return Request.json(200, out)
end

local function wrong_method() return Request.failure(405, "There is no such operation for this method.") end
local function no_operation() return Request.failure(404, "There is no such operation.") end

--- What can be done with one chat, by the rest of its path. A message, a run and an answer all need a running assistant.
local function chat_operations(tail)
    if tail == "" then
        return { PATCH = update_chat, DELETE = function(_, id) return remove_chat(id) end }
    elseif tail == "/cancel" then
        return { POST = function(_, id) return end_turn(id) end }
    elseif tail == "/messages" or tail == "/run" then
        return { POST = function() return Request.unsupported(NO_RUNNER) end }
    elseif tail:match("^/permissions/[^/]+$") then
        return { POST = function() return Request.unsupported(NO_ANSWER) end }
    end
    return nil
end

local function chats_route(req, rest)
    local method = req.method
    if rest == "" then
        if method ~= "POST" then return wrong_method() end
        if not Request.chat_write(req) then return Request.failure(403, "Open Chats directly to chat.") end
        -- A chat starts with its first message, and nobody here can answer one.
        return Request.unsupported(NO_RUNNER)
    end
    local digits, tail = rest:match("^/(%d+)(.*)$")
    if not digits or #digits > 15 then return missing_chat() end
    local id = tonumber(digits)
    if tail == "" and method == "GET" then
        setup()
        local doc = chat_doc(id)
        return doc and Request.json(200, doc) or missing_chat()
    end
    local operations = chat_operations(tail)
    if not operations then return no_operation() end
    local operation = operations[method]
    if not operation then return wrong_method() end
    if not Request.chat_write(req) then return Request.failure(403, "Open Chats directly to chat.") end
    setup()
    if sql.query("SELECT 1 AS found FROM chats WHERE id = $1", { id }):len() == 0 then return missing_chat() end
    return operation(req, id)
end

-- ---- Routes ----

--- The id of an agent in a path, or nil if no agent can have it.
local function agent_id(digits)
    local id = #digits <= 10 and tonumber(digits)
    return id and id <= 2147483647 and id or nil
end

http.on_request(function(req)
    local method, path = req.method, req.path
    if path == "/api/health" then
        if method ~= "GET" then return wrong_method() end
        return Request.json(200, { status = "ok" })
    end
    if path == "/api/choices" then
        if method ~= "GET" then return wrong_method() end
        return Request.unsupported(NO_CHOICES)
    end
    local rest = path:match("^/api/chats(.*)$")
    if rest then return chats_route(req, rest) end

    local looked, look = path:match("^/api/agents/(%d+)/(%a+)$")
    if looked then
        if look ~= "check" and look ~= "logs" then return no_operation() end
        if method ~= "GET" then return wrong_method() end
        local id = agent_id(looked)
        if not id then return Request.failure(404, "There is no such assistant.") end
        setup()
        if look == "check" then return check_agent(id) end
        return agent_logs(id)
    end

    local item = path:match("^/api/agents/(%d+)$")
    local collection = path == "/api/agents"
    if not item and not collection then return no_operation() end
    if method == "GET" and collection then
        setup()
        return board()
    end
    local id = item and agent_id(item)
    if item and not id then return Request.failure(404, "There is no such agent.") end
    local writes = (method == "POST" and collection) or (item and (method == "PUT" or method == "DELETE"))
    if not writes then return wrong_method() end
    if not Request.registry_write(req) then
        return Request.failure(403, "Open Assistants directly to change a registration.")
    end
    setup()
    if method == "DELETE" then return remove_agent(id) end
    return save(req, id)
end)
