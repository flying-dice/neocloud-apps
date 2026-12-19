local http = require("neocloud:http")
local sql = require("neocloud:sql")
local url = require("@neoc/url")
local unicode = require("@neoc/unicode")
local kv = require("neocloud:kv")
local bollard = require("@bollard")
local jsonlib = require("@neoc/json")
local queue = require("neocloud:queue")
local Request = require("request")
local Json = require("json")
local Chat = require("chat")

local providers = {
    remote = { supported = true },
    container = { supported = true },
    program = { supported = false, reason = "This node has no restricted program runner for assistants." },
}

-- Chats keeps the assistants (the registry the Assistants app edits through this API) and the chats with them.
pcall(function()
    require("kv://apps/registry"):put("chats", {
        title = "Chats", url = "/apps/chats/", icon = "chat_bubble_2_fill", color = "#2f7d4f",
        description = "Chat with assistants, one to one or in groups, as Messages does.",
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

local ISO = [[to_char(%s AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')]]

local function board()
    local row = sql.query([[SELECT json_build_object(
        'agents', (SELECT coalesce(json_agg(json_build_object(
            'id', id, 'name', name, 'kind', kind, 'endpoint', endpoint, 'folder', folder,
            'image', image, 'command', command, 'skills_dir', skills_dir, 'env', env, 'skills', skills, 'notes', notes)
            ORDER BY lower(name), id), '[]'::json) FROM agents),
        'chats', (SELECT coalesce(json_agg(json_build_object(
            'id', c.id, 'title', c.title, 'agent', c.agent_id, 'updated', ]] .. ISO:format("c.updated") .. [[, 'working', c.working,
            'pinned', c.pinned, 'archived', c.archived, 'deleted', c.deleted, 'unread', c.unread, 'muted', c.muted, 'members', c.members, 'mode', c.mode, 'effort', c.effort)
            ORDER BY c.updated DESC), '[]'::json) FROM chats c),
        'providers', $1::jsonb) AS doc]], { Json.encode(providers) }):get(1)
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

--- Reads a container registration's fields from the body: a table of them, or nil and the message to refuse with.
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

    local env, seen = {}, {}
    local list = body:get("env")
    if list ~= nil then
        if list:len() > 64 then return nil, "Use at most 64 environment variables." end
        for i = 1, list:len() do
            local entry = list:get(i)
            local name = type(entry) == "userdata" and entry:get("name")
            if type(name) ~= "string" or #name > 64 or not name:match(ENV_NAME) then
                return nil, "Name each environment variable with letters, digits and underscores."
            end
            if seen[name] then return nil, "Each environment variable name must be different." end
            seen[name] = true
            local secret = entry:get("secret")
            if secret ~= nil then
                local service, account = secret:get("service"), secret:get("account")
                if not (field_text(service, 200) and field_text(account, 200)) then
                    return nil, "Choose a Keychain item for " .. name .. "."
                end
                table.insert(env, { name = name, secret = { service = service, account = account } })
            else
                local value = entry:get("value")
                if value == nil then value = "" end
                if type(value) ~= "string" or #value > 2000 or value:find("%z") then
                    return nil, "Use a value of at most 2,000 characters for " .. name .. "."
                end
                table.insert(env, { name = name, value = value })
            end
        end
    end

    local skills = {}
    local chosen = body:get("skills")
    if chosen ~= nil then
        if chosen:len() > 50 then return nil, "Attach at most 50 skills." end
        for i = 1, chosen:len() do
            local name = chosen:get(i)
            if type(name) ~= "string" or #name > 64 or not name:match("^[A-Za-z0-9][A-Za-z0-9_%.%-]*$") then
                return nil, "Choose skills from the Skills app."
            end
            table.insert(skills, name)
        end
    end
    return { image = image, command = command, skills_dir = skills_dir, env = env, skills = skills }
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
        return Request.failure(422, "Give an agent its secrets through environment variables that name Keychain items.")
    end

    local name = trim(body:get("name"))
    if name == "" or unicode.grapheme_count(name) > 80 then
        return Request.failure(422, "Use a name of 1 to 80 characters.")
    end
    local folder = trim(body:get("folder"))
    if folder == "" then folder = "/" end
    if #folder > 2000 or folder:sub(1, 1) ~= "/" or folder:find("[%z\r\n]") then
        return Request.failure(422, "Use an absolute work folder, such as /.")
    end

    -- Notes: the person's own words about the assistant, as a contact's notes.
    local notes = body:get("notes")
    if notes == nil then notes = "" end
    if type(notes) ~= "string" or unicode.grapheme_count(notes) > 4000 or notes:find("%z") then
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

    local saved_id = id
    local result = { name = name, kind = kind, folder = folder }
    if kind == "container" then
        local fields, problem = container_fields(body)
        if not fields then return Request.failure(422, problem) end
        local env, skills = Json.encode(fields.env), Json.encode(fields.skills)
        if id then
            local updated = sql.exec([[UPDATE agents SET name = $1, folder = $2, image = $3, command = $4, skills_dir = $5,
                env = $6::jsonb, skills = $7::jsonb WHERE id = $8 AND kind = 'container']],
                { name, folder, fields.image, fields.command, fields.skills_dir, env, skills, id })
            if updated == 0 then return Request.failure(404, "There is no such agent.") end
        else
            local rows = sql.query([[INSERT INTO agents (name, endpoint, folder, kind, image, command, skills_dir, env, skills)
                SELECT $1, NULL, $2, 'container', $3, $4, $5, $6::jsonb, $7::jsonb WHERE (SELECT count(*) FROM agents) < 200
                RETURNING id]], { name, folder, fields.image, fields.command, fields.skills_dir, env, skills })
            if rows:len() == 0 then return Request.failure(409, "Remove an agent before registering more than 200.") end
            saved_id = rows:get(1):get("id")
        end
        result.image, result.command, result.skills_dir = fields.image, fields.command, fields.skills_dir
        result.env, result.skills = fields.env, fields.skills
    else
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
        local address_fits = unicode.grapheme_count(endpoint) <= 2000
            and unicode.grapheme_count(info.href) <= 2000
        local address_limit = "Use a WebSocket address of at most 2,000 characters after normalisation."
        if not id and not address_fits then return Request.failure(422, address_limit) end
        if id then
            local updated = sql.exec([[UPDATE agents SET name = $1, endpoint = $2, folder = $3
                WHERE id = $4 AND kind = 'remote' AND ($5::boolean OR endpoint = $2)]],
                { name, info.href, folder, id, address_fits })
            if updated == 0 then
                if not address_fits then return Request.failure(422, address_limit) end
                return Request.failure(404, "There is no such agent.")
            end
        else
            -- A plain insert, capped at 200 as a container's is (the Agents app's register_agent() function only
            -- exists in its own schema).
            local rows = sql.query([[INSERT INTO agents (name, endpoint, folder, kind)
                SELECT $1, $2, $3, 'remote' WHERE (SELECT count(*) FROM agents) < 200 RETURNING id]], { name, info.href, folder })
            if rows:len() == 0 then return Request.failure(409, "Remove an assistant before registering more than 200.") end
            saved_id = rows:get(1):get("id")
        end
        result.endpoint = info.href
    end
    sql.exec("UPDATE agents SET notes = $1 WHERE id = $2", { notes, saved_id })
    result.notes = notes
    if picture ~= "" then
        kv.put(PICTURES .. saved_id, picture)
    elseif id then
        kv.delete(PICTURES .. saved_id)
    end
    result.id = saved_id
    result.picture = picture ~= "" and picture or nil
    return Request.json(id and 200 or 201, result)
end

local function remove_agent(id)
    local chats = sql.query("SELECT id FROM chats WHERE agent_id = $1", { id })
    for i = 1, chats:len() do
        local chat_id = chats:get(i):get("id")
        Chat.forget(chat_id)
        sql.exec("DELETE FROM items WHERE chat_id = $1", { chat_id })
    end
    sql.exec("DELETE FROM chats WHERE agent_id = $1", { id })
    sql.exec([[UPDATE chats SET members = (SELECT coalesce(jsonb_agg(m), '[]'::jsonb) FROM jsonb_array_elements(members) m
        WHERE m <> to_jsonb($1::int)) WHERE members @> jsonb_build_array($1::int)]], { id })
    local count = sql.exec("DELETE FROM agents WHERE id = $1", { id })
    if count == 0 then return Request.failure(404, "There is no such agent.") end
    kv.delete(PICTURES .. id)
    return Request.json(200, { removed = true })
end

-- ---- What a container agent can be given: images here, Keychain items and skills (names only) ----

local function choices()
    local images, seen = {}, {}
    pcall(function()
        local docker = assert(bollard.connect(Chat.DOCKER))
        for _, image in assert(docker:list_images()) do
            for _, tag in image.RepoTags or {} do
                if tag ~= "<none>:<none>" and not seen[tag] then
                    seen[tag] = true
                    table.insert(images, tag)
                end
            end
        end
        table.sort(images)
    end)
    local secrets, skills = {}, {}
    pcall(function()
        local listed = require("ipc://keychain/secrets_list")({})
        local items = listed:get("items")
        for i = 1, items:len() do
            table.insert(secrets, { service = items:get(i):get("service"), account = items:get(i):get("account") })
        end
    end)
    pcall(function()
        local listed = require("ipc://skills/skills_list")({})
        local names = listed:get("skills")
        for i = 1, names:len() do table.insert(skills, names:get(i)) end
    end)
    return Request.json(200, { images = images, secrets = secrets, skills = skills })
end

-- ---- Checking an assistant and reading its logs (its card's check and logs) ----

--- Whether a container assistant can start here: its image is on this node, its Keychain items and skills exist.
--- A remote assistant is only registered: this node doesn't connect to one yet.
local function check_agent(id)
    local rows = sql.query("SELECT kind, name, endpoint, image, env, skills FROM agents WHERE id = $1", { id })
    if rows:len() == 0 then return Request.failure(404, "There is no such assistant.") end
    local agent = rows:get(1)
    local problems, notes = {}, {}
    if agent:get("kind") ~= "container" then
        return Request.json(200, { ok = false, problems = { "This node can't connect to a remote assistant yet, so it can't chat." },
            notes = { "Registered at " .. tostring(agent:get("endpoint")) .. "." } })
    end
    local image = agent:get("image")
    local found = false
    local reached = pcall(function()
        local docker = assert(bollard.connect(Chat.DOCKER))
        for _, listed in assert(docker:list_images()) do
            for _, tag in listed.RepoTags or {} do if tag == image then found = true end end
        end
    end)
    if not reached then table.insert(problems, "Docker isn't answering on this node.")
    elseif not found then table.insert(problems, "The image " .. image .. " isn't on this node.")
    else table.insert(notes, "The image " .. image .. " is on this node.") end
    local secrets = {}
    pcall(function()
        local items = require("ipc://keychain/secrets_list")({}):get("items")
        for i = 1, items:len() do secrets[items:get(i):get("service") .. "\0" .. items:get(i):get("account")] = true end
    end)
    for _, entry in agent:get("env"):to_table() do
        if entry.secret and not secrets[entry.secret.service .. "\0" .. entry.secret.account] then
            table.insert(problems, entry.name .. " names " .. entry.secret.service .. " · " .. entry.secret.account .. ", which isn't in Keychain.")
        end
    end
    local skills = {}
    pcall(function()
        local names = require("ipc://skills/skills_list")({}):get("skills")
        for i = 1, names:len() do skills[names:get(i)] = true end
    end)
    for _, skill in agent:get("skills"):to_table() do
        if not skills[skill] then table.insert(problems, "The skill " .. skill .. " isn't in Skills.") end
    end
    return Request.json(200, { ok = #problems == 0, problems = problems, notes = notes })
end

--- The last lines the assistant wrote to its standard error in its most recent chat (standard output carries the
--- protocol, not logs).
local function agent_logs(id)
    local rows = sql.query([[SELECT id, agent_id FROM chats WHERE agent_id = $1 OR members @> jsonb_build_array($1::int)
        ORDER BY updated DESC LIMIT 1]], { id })
    if rows:len() == 0 then return Request.json(200, { lines = {}, note = "No chats with this assistant yet." }) end
    local chat = rows:get(1)
    local name = Chat.container_name(chat:get("id"), chat:get("agent_id") ~= id and id or nil)
    local lines = {}
    local ok, problem = pcall(function()
        local docker = assert(bollard.connect(Chat.DOCKER))
        local stream = assert(docker:logs(name, { follow = false, tail = 200, stdout = false, stderr = true }))
        local text, size = {}, 0
        while size < 65536 do
            local piece = stream:next()
            if not piece then break end
            if piece.stream ~= "stdout" then
                table.insert(text, piece.data)
                size += #piece.data
            end
        end
        pcall(function() stream:close() end)
        for line in (table.concat(text) .. "\n"):gmatch("([^\n]*)\n") do
            if line ~= "" then table.insert(lines, (line:gsub("\r$", ""))) end
        end
    end)
    if not ok then return Request.json(200, { lines = {}, note = "The container's logs aren't available: " .. tostring(problem) }) end
    return Request.json(200, { lines = lines, container = name })
end

-- ---- Chats ----

local function chat_doc(id)
    local rows = sql.query([[SELECT json_build_object('id', c.id, 'title', c.title, 'agent', c.agent_id,
            'updated', ]] .. ISO:format("c.updated") .. [[, 'working', c.working,
            'pinned', c.pinned, 'archived', c.archived, 'deleted', c.deleted, 'unread', c.unread, 'muted', c.muted, 'members', c.members, 'mode', c.mode, 'effort', c.effort,
            'items', coalesce((SELECT json_agg(i.doc ORDER BY i.seq) FROM items i WHERE i.chat_id = c.id), '[]'::json)) AS doc
        FROM chats c WHERE c.id = $1]], { id })
    if rows:len() == 0 then return nil end
    return rows:get(1):get("doc")
end

-- { chat = <the chat> }: a handle cannot sit inside a plain table, so build the object.
local function with_chat(id)
    local out = jsonlib.object()
    out:set("chat", chat_doc(id))
    return out
end

local function missing_chat() return Request.failure(404, "There is no such chat.") end

local function message_text(body)
    local text = body:get("text")
    if type(text) ~= "string" or #trim(text) == 0 or #text > 16000 then return nil end
    return text
end

local MODES = { Ask = true, ["Accept Edits"] = true, Auto = true, Plan = true }
local EFFORTS = { Low = true, Medium = true, High = true }

--- A message may carry the chat's effort and permission mode, as the composer's + menu set them.
local function settings(id, body)
    local mode, effort = body:get("mode"), body:get("effort")
    if type(mode) == "string" and MODES[mode] then sql.exec("UPDATE chats SET mode = $2 WHERE id = $1", { id, mode }) end
    if type(effort) == "string" and EFFORTS[effort] then sql.exec("UPDATE chats SET effort = $2 WHERE id = $1", { id, effort }) end
end

--- Changes what the person keeps about a chat: its name, pin, archive, Recently Deleted, read, alerts, group members,
--- permission mode and effort. Only the fields given change.
local function update_chat(req, id)
    local body, failure = Request.body(req, 16384)
    if not body then return failure end
    local main = sql.query("SELECT agent_id FROM chats WHERE id = $1", { id })
    if main:len() == 0 then return missing_chat() end
    local title = body:get("title")
    if title ~= nil then
        title = trim(title)
        if title == "" or unicode.grapheme_count(title) > 120 then return Request.failure(422, "Use a name of 1 to 120 characters.") end
        sql.exec("UPDATE chats SET title = $2 WHERE id = $1", { id, title })
    end
    for _, flag in { "pinned", "archived", "deleted", "unread", "muted" } do
        local value = body:get(flag)
        if value ~= nil then
            if type(value) ~= "boolean" then return Request.failure(400, "Use true or false for " .. flag .. ".") end
            sql.exec("UPDATE chats SET " .. flag .. " = $2 WHERE id = $1", { id, value })
        end
    end
    local members = body:get("members")
    if members ~= nil then
        local list, seen = {}, {}
        local own = main:get(1):get("agent_id")
        if members:len() > 20 then return Request.failure(422, "A group holds at most 20 assistants.") end
        for i = 1, members:len() do
            local member = tonumber(members:get(i))
            if not member or member == own or seen[member] then return Request.failure(422, "Choose each assistant once.") end
            local found = sql.query("SELECT kind FROM agents WHERE id = $1", { member })
            if found:len() == 0 then return Request.failure(404, "There is no such assistant.") end
            if found:get(1):get("kind") ~= "container" then
                return Request.failure(422, "Only a container assistant can join a chat on this node.")
            end
            seen[member] = true
            table.insert(list, member)
        end
        -- A member who leaves takes their container and session with them.
        local before = sql.query("SELECT members FROM chats WHERE id = $1", { id }):get(1):get("members"):to_table()
        for _, old in before do
            if not seen[old] then
                pcall(function()
                    local docker = bollard.connect(Chat.DOCKER)
                    if docker then docker:remove_container(Chat.container_name(id, old), { force = true }) end
                end)
                sql.exec("DELETE FROM chat_sessions WHERE chat_id = $1 AND agent_id = $2", { id, old })
            end
        end
        sql.exec("UPDATE chats SET members = $2::jsonb WHERE id = $1", { id, Json.encode(list) })
    end
    settings(id, body)
    return Request.json(200, chat_doc(id))
end

local function start_chat(req)
    local body, failure = Request.body(req, 65536)
    if not body then return failure end
    local text = message_text(body)
    if not text then return Request.failure(400, "Write something first.") end
    local agent = tonumber(body:get("agent"))
    if not agent then return Request.failure(400, "Choose an agent.") end
    local found = sql.query("SELECT kind FROM agents WHERE id = $1", { agent })
    if found:len() == 0 then return Request.failure(404, "There is no such agent.") end
    if found:get(1):get("kind") ~= "container" then
        return Request.failure(422, "Only a container agent can chat on this node.")
    end
    local title = unicode.grapheme_count(text) > 70 and text:sub(1, 70) or text
    local id = sql.query("INSERT INTO chats (agent_id, title, working) VALUES ($1, $2, true) RETURNING id",
        { agent, title }):get(1):get("id")
    local item_id = "user-" .. id .. "-1"
    sql.exec([[INSERT INTO items (chat_id, id, doc) VALUES ($1, $2, $3::jsonb || jsonb_build_object('at', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))]],
        { id, item_id, Json.encode({ id = item_id, kind = "user", text = text }) })
    settings(id, body)
    return Request.json(201, chat_doc(id))
end

local function add_message(req, id)
    local body, failure = Request.body(req, 65536)
    if not body then return failure end
    local text = message_text(body)
    if not text then return Request.failure(400, "Write something first.") end
    -- A turn is idle only when the chat is not working; refuse a message while one runs.
    local claimed = sql.exec("UPDATE chats SET working = true, updated = now() WHERE id = $1 AND NOT working", { id })
    if claimed == 0 then
        if not chat_doc(id) then return missing_chat() end
        return Request.failure(409, "The agent is still working on the last message.")
    end
    local count = sql.query("SELECT count(*) AS n FROM items WHERE chat_id = $1", { id }):get(1):get("n")
    local item_id = "user-" .. id .. "-" .. (count + 1)
    sql.exec([[INSERT INTO items (chat_id, id, doc) VALUES ($1, $2, $3::jsonb || jsonb_build_object('at', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))]],
        { id, item_id, Json.encode({ id = item_id, kind = "user", text = text }) })
    settings(id, body)
    return Request.json(200, chat_doc(id))
end

local function answer_permission(req, id, card)
    local body, failure = Request.body(req, 4096)
    if not body then return failure end
    local option = body:get("option")
    if type(option) ~= "string" then return Request.failure(400, "Choose one of the options.") end
    local changed = sql.exec([[UPDATE items SET doc = jsonb_set(doc, '{chosen}', to_jsonb($3::text))
        WHERE chat_id = $1 AND id = $2 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL
          AND doc->'options' @> jsonb_build_array(jsonb_build_object('id', $3::text))]], { id, card, option })
    if changed == 0 then return Request.failure(409, "That request has already been answered.") end
    return Request.json(200, with_chat(id))
end

local function chats_route(req, rest)
    local method = req.method
    if rest == "" then
        if method ~= "POST" then return Request.failure(405, "There is no such operation for this method.") end
        if not Request.chat_write(req) then return Request.failure(403, "Open Chats directly to chat.") end
        return start_chat(req)
    end
    local id, tail = rest:match("^/(%d+)(.*)$")
    if not id or #id > 15 then return missing_chat() end
    id = tonumber(id)
    if tail == "" and method == "GET" then
        local doc = chat_doc(id)
        return doc and Request.json(200, doc) or missing_chat()
    end
    if tail == "" and method == "PATCH" then
        if not Request.chat_write(req) then return Request.failure(403, "Open Chats directly to chat.") end
        return update_chat(req, id)
    end
    if method ~= "POST" and not (tail == "" and method == "DELETE") then
        return Request.failure(405, "There is no such operation for this method.")
    end
    if not Request.chat_write(req) then return Request.failure(403, "Open Chats directly to chat.") end
    if not chat_doc(id) then return missing_chat() end
    if tail == "" then
        Chat.cancel(id)
        Chat.forget(id)
        sql.exec("DELETE FROM items WHERE chat_id = $1", { id })
        sql.exec("DELETE FROM chats WHERE id = $1", { id })
        return Request.json(200, { removed = true })
    end
    if tail == "/messages" then return add_message(req, id) end
    if tail == "/run" then
        -- The turn runs from the queue, not from this request, so a closed tab or a reload cannot cut it off.
        local job = jsonlib.object()
        job:set("chat", id)
        queue.send("turns", job)
        return Request.json(200, chat_doc(id))
    end
    if tail == "/cancel" then
        Chat.cancel(id)
        return Request.json(200, with_chat(id))
    end
    local card = tail:match("^/permissions/([%w]+)$")
    if card then return answer_permission(req, id, card) end
    return Request.failure(404, "There is no such operation.")
end

-- ---- Routes ----

queue.on_message("turns", function(message)
    setup()
    pcall(Chat.run, message:body():get("chat"))
end)

http.on_request(function(req)
    if req.method == "GET" and req.path == "/api/health" then
        return Request.json(200, { status = "ok", readiness = "ready", providers = providers })
    end
    local rest = req.path:match("^/api/chats(.*)$")
    if rest then
        setup()
        return chats_route(req, rest)
    end
    if req.method == "GET" and req.path == "/api/choices" then
        setup()
        return choices()
    end
    local looked, look = req.path:match("^/api/agents/(%d+)/(%a+)$")
    if looked and #looked <= 10 and req.method == "GET" then
        setup()
        if look == "check" then return check_agent(tonumber(looked)) end
        if look == "logs" then return agent_logs(tonumber(looked)) end
        return Request.failure(404, "There is no such operation.")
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
        return Request.failure(403, "Open Assistants directly to change a registration.")
    end
    setup()
    if req.method == "POST" and collection then return save(req) end
    if req.method == "PUT" and item then return save(req, tonumber(item)) end
    return remove_agent(tonumber(item))
end)
