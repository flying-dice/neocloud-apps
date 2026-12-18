-- A chat turn with a container agent: the agent's container is started, spoken to over its standard input and output
-- with the Agent Client Protocol, and stopped again. Every event is saved to SQL as it arrives, because the app cannot
-- stream: the browser polls the chat while the `run` request is open.
local sql = require("neocloud:sql")
local task = require("@neoc/task")
local bollard = require("@bollard")
local acp = require("@agent_client_protocol")
local Json = require("json")
local Tar = require("tar")

local Chat = {}

Chat.DOCKER = { host = "unix:///run/neocloud-docker/docker.sock", timeout = 3600 }
local ANSWER_SECONDS = 180

local function container_name(chat_id) return "agent-chat-" .. tostring(chat_id) end
Chat.container_name = container_name

local function new_id(prefix)
    return prefix .. string.format("%08x%08x", math.random(0, 0x7fffffff), math.random(0, 0x7fffffff))
end

-- ---- Items ----

local function save_item(chat_id, item)
    local doc = Json.encode(item)
    local changed = sql.exec("UPDATE items SET doc = $3::jsonb WHERE chat_id = $1 AND id = $2", { chat_id, item.id, doc })
    if changed == 0 then
        sql.exec("INSERT INTO items (chat_id, id, doc) VALUES ($1, $2, $3::jsonb)", { chat_id, item.id, doc })
    end
    sql.exec("UPDATE chats SET heartbeat = now(), updated = now() WHERE id = $1", { chat_id })
end

local function still_working(chat_id)
    local rows = sql.query("SELECT working FROM chats WHERE id = $1", { chat_id })
    return rows:len() > 0 and rows:get(1):get("working") == true
end

-- ---- The agent's container ----

local function field(handle, name)
    if type(handle) == "table" then return handle[name] end
    if type(handle) == "userdata" then return handle:get(name) end
end

local function resolve_env(env)
    local out = {}
    local get
    for _, entry in env do
        local name = entry.name
        if entry.secret then
            if not get then get = require("ipc://keychain/secrets_get") end
            local found = get({ service = entry.secret.service, account = entry.secret.account })
            local password = field(found, "password")
            if type(password) ~= "string" then
                error("The secret " .. entry.secret.service .. " / " .. entry.secret.account .. " is not in the Keychain.")
            end
            table.insert(out, name .. "=" .. password)
        else
            table.insert(out, name .. "=" .. tostring(entry.value or ""))
        end
    end
    return out
end

local function skill_entries(agent)
    local files = {}
    if #agent.skills == 0 then return files end
    local base = agent.skills_dir:match("([^/]+)/*$") or "skills"
    local lookup = require("ipc://skills/skill_files")
    for _, name in agent.skills do
        local skill = lookup({ name = name })
        local text = field(skill, "text")
        if type(text) ~= "string" then error("The skill " .. name .. " is not in Skills.") end
        table.insert(files, { path = base .. "/" .. name .. "/SKILL.md", text = text })
        local extra = field(skill, "files")
        if extra then
            for index = 1, extra:len() do
                local file = extra:get(index)
                table.insert(files, { path = base .. "/" .. name .. "/" .. file:get("path"), text = file:get("text") })
            end
        end
    end
    return files
end

-- Each chat has one container of its own, made the first time it is needed and kept between turns, so the agent's
-- session and work are still there. A turn restarts it.
local function ensure_container(docker, chat_id, agent)
    local name = container_name(chat_id)
    local existing = docker:inspect_container(name)
    if existing then return name end
    local body = {
        Image = agent.image,
        Cmd = {},
        WorkingDir = agent.folder,
        Env = resolve_env(agent.env),
        Tty = false,
        OpenStdin = true,
        AttachStdin = true,
        AttachStdout = true,
        AttachStderr = true,
        -- The engine has no bridge network, so the agent shares the machine's.
        HostConfig = { NetworkMode = "host" },
    }
    for word in agent.command:gmatch("%S+") do table.insert(body.Cmd, word) end
    assert(docker:create_container(body, { name = name }))
    local files = skill_entries(agent)
    if #files > 0 then
        local parent = agent.skills_dir:match("^(.*)/[^/]+/*$")
        assert(docker:upload_to_container(name, { path = (parent == nil or parent == "") and "/" or parent }, Tar.build(files)))
    end
    return name
end

-- ---- The turn ----

local function load_chat(chat_id)
    local rows = sql.query([[SELECT c.session_id, c.title, a.id AS agent_id, a.name, a.image, a.command, a.folder, a.skills_dir,
            a.env AS env, a.skills AS skills,
            (SELECT i.doc->>'text' FROM items i WHERE i.chat_id = c.id AND i.doc->>'kind' = 'user'
                ORDER BY i.seq DESC LIMIT 1) AS prompt
        FROM chats c JOIN agents a ON a.id = c.agent_id WHERE c.id = $1 AND a.kind = 'container']], { chat_id })
    if rows:len() == 0 then return nil end
    local row = rows:get(1)
    return {
        session_id = row:get("session_id"),
        prompt = row:get("prompt"),
        agent = {
            id = row:get("agent_id"), name = row:get("name"), image = row:get("image"), command = row:get("command"),
            folder = row:get("folder"), skills_dir = row:get("skills_dir"),
            env = row:get("env"):to_table(), skills = row:get("skills"):to_table(),
        },
    }
end

local function turn(chat_id)
    local chat = load_chat(chat_id)
    if not chat then error("This chat's agent is no longer a container agent.") end
    if type(chat.prompt) ~= "string" or chat.prompt == "" then error("There is nothing to send.") end
    local agent = chat.agent

    local docker = assert(bollard.connect(Chat.DOCKER))
    local name = ensure_container(docker, chat_id, agent)
    sql.exec("UPDATE chats SET container = $2 WHERE id = $1", { chat_id, name })

    local attach = assert(docker:attach_container(name, { stream = true, stdin = true, stdout = true, stderr = true }))
    assert(docker:start_container(name))

    local buffer = ""
    local lines = acp.Lines.from_functions({
        read = function()
            while true do
                local cut = buffer:find("\n", 1, true)
                if cut then
                    local line = buffer:sub(1, cut - 1)
                    buffer = buffer:sub(cut + 1)
                    return line
                end
                local piece = attach:next()
                if piece == nil then return nil end
                if piece.stream == "stdout" then buffer ..= piece.data end
            end
        end,
        write = function(line) assert(attach:write(line .. "\n")) end,
    })
    local cx = assert(acp.Client.v1():name("neocloud"):connect(lines))
    assert(cx:send_request({ protocol_version = 1 }))
    local session
    if chat.session_id then
        session = assert(cx:load_session(chat.session_id, agent.folder):start_session())
    else
        session = assert(cx:build_session(agent.folder):start_session())
    end
    sql.exec("UPDATE chats SET session_id = $2 WHERE id = $1", { chat_id, session.session_id })

    local text_item, text_so_far, saved_at, chunks = nil, "", 0, 0
    local function flush()
        if text_item then
            text_item.text = text_so_far
            save_item(chat_id, text_item)
        end
    end
    local function next_text_item()
        text_item = { id = new_id("a"), kind = "agent", text = "" }
        text_so_far = ""
        save_item(chat_id, text_item)
    end
    local problem
    assert(session:send_prompt(chat.prompt))
    while true do
        local message, err = session:read_update()
        if message == nil then
            problem = err and err.message or "The agent stopped answering."
            break
        end
        if message.type == "prompt_response" then break end
        if message.type == "update" then
            local update = message.update
            if update.type == "agent_message_chunk" and update.content.type == "text" then
                if not text_item then next_text_item() end
                text_so_far ..= update.content.text
                chunks += 1
                if os.time() ~= saved_at or chunks % 8 == 0 then
                    saved_at = os.time()
                    flush()
                end
            elseif update.type == "tool_call" or update.type == "tool_call_update" then
                if update.title and update.title ~= "" then
                    flush()
                    save_item(chat_id, { id = "t" .. update.tool_call_id, kind = "tool", title = update.title })
                    -- Text after a tool is a new message, so the transcript keeps its order.
                    if text_so_far ~= "" then text_item = nil end
                end
            end
        elseif message.type == "request_permission" then
            flush()
            if text_so_far ~= "" then text_item = nil end
            local options, ids = {}, {}
            for _, option in message.options do
                table.insert(options, {
                    id = option.option_id, label = option.name,
                    kind = option.kind:sub(1, 6) == "reject" and "reject" or "allow",
                })
                ids[option.option_id] = true
            end
            local tool = message.tool_call or {}
            local detail = ""
            if tool.raw_input ~= nil then
                local ok, encoded = pcall(Json.encode, tool.raw_input)
                if ok then detail = encoded end
            end
            local card = { id = new_id("p"), kind = "permission", title = tool.title or "Tool request", detail = detail, options = options }
            save_item(chat_id, card)

            local chosen
            for _ = 1, ANSWER_SECONDS * 2 do
                local rows = sql.query("SELECT doc->>'chosen' AS chosen FROM items WHERE chat_id = $1 AND id = $2", { chat_id, card.id })
                chosen = rows:len() > 0 and rows:get(1):get("chosen") or nil
                if chosen ~= nil or not still_working(chat_id) then break end
                sql.exec("UPDATE chats SET heartbeat = now() WHERE id = $1", { chat_id })
                task.wait(0.5)
            end
            if chosen ~= nil and ids[chosen] then
                assert(session:respond_permission(message.id, { outcome = "selected", option_id = chosen }))
            else
                card.chosen = "stopped"
                save_item(chat_id, card)
                assert(session:respond_permission(message.id, { outcome = "cancelled" }))
            end
        end
    end
    flush()
    if problem then
        local note = { id = new_id("a"), kind = "agent", text = "The agent turn was interrupted: " .. problem }
        save_item(chat_id, note)
    end
    pcall(function() cx:close() end)
    pcall(function() docker:stop_container(name) end)
end

--- Runs the chat's pending turn to its end. Returns true, or nil and a reason ("busy").
function Chat.run(chat_id)
    local claimed = sql.exec([[UPDATE chats SET running = true, heartbeat = now()
        WHERE id = $1 AND working AND (NOT running OR heartbeat < now() - interval '15 minutes')]], { chat_id })
    if claimed == 0 then return nil, "busy" end
    local ok, failure = pcall(turn, chat_id)
    if not ok then
        save_item(chat_id, { id = new_id("a"), kind = "agent", text = "The agent turn was interrupted: " .. tostring(failure) })
        pcall(function()
            local docker = bollard.connect(Chat.DOCKER)
            if docker then docker:stop_container(container_name(chat_id)) end
        end)
    end
    -- Whatever happened, no card is left waiting, and the chat is idle.
    sql.exec([[UPDATE items SET doc = jsonb_set(doc, '{chosen}', '"stopped"')
        WHERE chat_id = $1 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL]], { chat_id })
    sql.exec("UPDATE chats SET running = false, working = false, updated = now() WHERE id = $1", { chat_id })
    return true
end

--- Stops a running turn: the chat is idle, a waiting card is stopped, and the container is killed so the read ends.
function Chat.cancel(chat_id)
    sql.exec("UPDATE chats SET working = false, running = false, updated = now() WHERE id = $1", { chat_id })
    sql.exec([[UPDATE items SET doc = jsonb_set(doc, '{chosen}', '"stopped"')
        WHERE chat_id = $1 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL]], { chat_id })
    pcall(function()
        local docker = bollard.connect(Chat.DOCKER)
        if docker then docker:kill_container(container_name(chat_id)) end
    end)
end

--- Removes the chat's container; its rows are removed by the caller.
function Chat.forget(chat_id)
    pcall(function()
        local docker = bollard.connect(Chat.DOCKER)
        if docker then docker:remove_container(container_name(chat_id), { force = true }) end
    end)
end

return Chat
