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

-- The chat's own assistant has the chat's container; each other member of a group has one of its own.
local function container_name(chat_id, member)
    if member then return "agent-chat-" .. tostring(chat_id) .. "-a" .. tostring(member) end
    return "agent-chat-" .. tostring(chat_id)
end
Chat.container_name = container_name

local function new_id(prefix)
    return prefix .. string.format("%08x%08x", math.random(0, 0x7fffffff), math.random(0, 0x7fffffff))
end

-- ---- Items ----

-- Each item keeps the time it was first saved (`at`), for the transcript's date lines.
local AT = [[jsonb_build_object('at', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))]]
local function save_item(chat_id, item)
    local doc = Json.encode(item)
    local changed = sql.exec([[UPDATE items SET doc = CASE WHEN doc ? 'at' THEN $3::jsonb || jsonb_build_object('at', doc->'at')
        ELSE $3::jsonb || ]] .. AT .. [[ END WHERE chat_id = $1 AND id = $2]], { chat_id, item.id, doc })
    if changed == 0 then
        sql.exec("INSERT INTO items (chat_id, id, doc) VALUES ($1, $2, $3::jsonb || " .. AT .. ")", { chat_id, item.id, doc })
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
local function ensure_container(docker, chat_id, agent, member)
    local name = container_name(chat_id, member and agent.id or nil)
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

local function agent_row(row)
    return {
        id = row:get("id"), name = row:get("name"), image = row:get("image"), command = row:get("command"),
        folder = row:get("folder"), skills_dir = row:get("skills_dir"),
        env = row:get("env"):to_table(), skills = row:get("skills"):to_table(),
    }
end

--- What a round needs: the person's latest message, the chat's mode and effort, and each assistant that answers (the
--- chat's own first, then the group's other container members) with its session.
local function load_chat(chat_id)
    local rows = sql.query([[SELECT c.session_id, c.agent_id, c.members, c.mode, c.effort,
            (SELECT i.doc->>'text' FROM items i WHERE i.chat_id = c.id AND i.doc->>'kind' = 'user'
                ORDER BY i.seq DESC LIMIT 1) AS prompt
        FROM chats c WHERE c.id = $1]], { chat_id })
    if rows:len() == 0 then return nil end
    local row = rows:get(1)
    local chat = { prompt = row:get("prompt"), mode = row:get("mode"), effort = row:get("effort"), speakers = {} }
    local order = { row:get("agent_id") }
    for _, member in row:get("members"):to_table() do table.insert(order, member) end
    for index, id in order do
        local found = sql.query([[SELECT a.id, a.name, a.image, a.command, a.folder, a.skills_dir, a.env, a.skills,
                (SELECT s.session_id FROM chat_sessions s WHERE s.chat_id = $2 AND s.agent_id = a.id) AS member_session
            FROM agents a WHERE a.id = $1 AND a.kind = 'container']], { id, chat_id })
        if found:len() > 0 then
            local agent = agent_row(found:get(1))
            local main = index == 1
            table.insert(chat.speakers, { agent = agent, member = not main,
                session_id = main and row:get("session_id") or found:get(1):get("member_session") })
        end
    end
    return chat
end

-- What the person's effort setting adds to what the assistant is sent.
local EFFORT = { Low = "Keep this brief.", High = "Think this through carefully before answering." }

-- An assistant's tool request answered by the chat's permission mode, without asking: Auto allows everything,
-- Accept Edits allows file edits, Plan refuses tool use. Ask (or anything else) asks the person.
local function standing_answer(mode, tool, options)
    local allow, reject
    for _, option in options do
        if option.kind == "reject" then reject = reject or option.id else allow = allow or option.id end
    end
    if mode == "Auto" then return allow end
    if mode == "Plan" then return reject end
    if mode == "Accept Edits" then
        local kind = type(tool.kind) == "string" and tool.kind or ""
        local title = type(tool.title) == "string" and tool.title or ""
        if kind == "edit" or title:match("^Edit") or title:match("^Write") or title:match("^MultiEdit") then return allow end
    end
    return nil
end

--- One assistant's part of a round: its container is started, sent the prompt, and every event saved as it arrives.
local function turn(chat_id, chat, speaker, prompt)
    local agent = speaker.agent
    local docker = assert(bollard.connect(Chat.DOCKER))
    local name = ensure_container(docker, chat_id, agent, speaker.member)
    if not speaker.member then sql.exec("UPDATE chats SET container = $2 WHERE id = $1", { chat_id, name }) end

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
    if speaker.session_id then
        session = assert(cx:load_session(speaker.session_id, agent.folder):start_session())
    else
        session = assert(cx:build_session(agent.folder):start_session())
    end
    if speaker.member then
        sql.exec([[INSERT INTO chat_sessions (chat_id, agent_id, session_id) VALUES ($1, $2, $3)
            ON CONFLICT (chat_id, agent_id) DO UPDATE SET session_id = EXCLUDED.session_id]], { chat_id, agent.id, session.session_id })
    else
        sql.exec("UPDATE chats SET session_id = $2 WHERE id = $1", { chat_id, session.session_id })
    end

    local text_item, text_so_far, saved_at, chunks = nil, "", 0, 0
    -- The turn's plan: one item, replaced whole each time the agent sends its plan again.
    local plan_id = nil
    local function flush()
        if text_item then
            text_item.text = text_so_far
            save_item(chat_id, text_item)
        end
    end
    local function next_text_item()
        text_item = { id = new_id("a"), kind = "agent", text = "", from = agent.id }
        text_so_far = ""
        save_item(chat_id, text_item)
    end
    local problem
    assert(session:send_prompt(prompt))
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
            elseif update.type == "plan" and update.entries then
                flush()
                plan_id = plan_id or new_id("p")
                local entries = {}
                for _, entry in update.entries do
                    table.insert(entries, { content = entry.content, status = entry.status })
                end
                save_item(chat_id, { id = plan_id, kind = "plan", entries = entries, from = agent.id })
                if text_so_far ~= "" then text_item = nil end
            elseif update.type == "tool_call" or update.type == "tool_call_update" then
                if update.title and update.title ~= "" then
                    flush()
                    save_item(chat_id, { id = "t" .. update.tool_call_id, kind = "tool", title = update.title, from = agent.id })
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
            local card = { id = new_id("p"), kind = "permission", title = tool.title or "Tool request", detail = detail,
                options = options, from = agent.id }
            -- The chat's permission mode may answer for the person; the card still shows what was asked and chosen.
            local standing = standing_answer(chat.mode, tool, options)
            if standing then
                card.chosen = standing
                card.mode = chat.mode
            end
            save_item(chat_id, card)

            local chosen = standing
            for _ = 1, standing and 0 or ANSWER_SECONDS * 2 do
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
        local note = { id = new_id("a"), kind = "agent", text = "The agent turn was interrupted: " .. problem, from = agent.id }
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
    local ok, failure = pcall(function()
        local chat = load_chat(chat_id)
        if not chat or #chat.speakers == 0 then error("No assistant in this chat can run on this node.") end
        if type(chat.prompt) ~= "string" or chat.prompt == "" then error("There is nothing to send.") end
        local base = EFFORT[chat.effort] and (EFFORT[chat.effort] .. "\n\n" .. chat.prompt) or chat.prompt
        local group = #chat.speakers > 1
        local said = {}
        for index, speaker in chat.speakers do
            if index > 1 and not still_working(chat_id) then break end
            local prompt = base
            if group then
                -- In a group each assistant hears the person and what the others have said this round.
                local others = {}
                for _, other in chat.speakers do if other ~= speaker then table.insert(others, other.agent.name) end end
                prompt = "You are " .. speaker.agent.name .. " in a group chat with the person and " .. table.concat(others, ", ") .. ".\n\n" .. base
                if #said > 0 then prompt ..= "\n\nSo far this round:\n" .. table.concat(said, "\n") end
            end
            local before = sql.query("SELECT coalesce(max(seq), 0) AS seq FROM items WHERE chat_id = $1", { chat_id }):get(1):get("seq")
            local spoke, problem = pcall(turn, chat_id, chat, speaker, prompt)
            if not spoke then
                save_item(chat_id, { id = new_id("a"), kind = "agent", from = speaker.agent.id,
                    text = "The agent turn was interrupted: " .. tostring(problem) })
                pcall(function()
                    local docker = bollard.connect(Chat.DOCKER)
                    if docker then docker:stop_container(container_name(chat_id, speaker.member and speaker.agent.id or nil)) end
                end)
            end
            if group then
                local replies = sql.query([[SELECT string_agg(doc->>'text', ' ' ORDER BY seq) AS text FROM items
                    WHERE chat_id = $1 AND seq > $2 AND doc->>'kind' = 'agent']], { chat_id, before }):get(1):get("text")
                if type(replies) == "string" and replies ~= "" then table.insert(said, "- " .. speaker.agent.name .. ": " .. replies) end
            end
        end
    end)
    if not ok then
        save_item(chat_id, { id = new_id("a"), kind = "agent", text = "The agent turn was interrupted: " .. tostring(failure) })
    end
    -- Whatever happened, no card is left waiting, and the chat is idle.
    sql.exec([[UPDATE items SET doc = jsonb_set(doc, '{chosen}', '"stopped"')
        WHERE chat_id = $1 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL]], { chat_id })
    -- A finished round is unread until the person opens the chat.
    sql.exec("UPDATE chats SET running = false, working = false, unread = true, updated = now() WHERE id = $1", { chat_id })
    return true
end

--- Stops a running turn: the chat is idle, a waiting card is stopped, and the container is killed so the read ends.
function Chat.cancel(chat_id)
    sql.exec("UPDATE chats SET working = false, running = false, updated = now() WHERE id = $1", { chat_id })
    sql.exec([[UPDATE items SET doc = jsonb_set(doc, '{chosen}', '"stopped"')
        WHERE chat_id = $1 AND doc->>'kind' = 'permission' AND doc->>'chosen' IS NULL]], { chat_id })
    for _, name in Chat.containers(chat_id) do
        pcall(function()
            local docker = bollard.connect(Chat.DOCKER)
            if docker then docker:kill_container(name) end
        end)
    end
end

--- Removes the chat's container; its rows are removed by the caller.
function Chat.forget(chat_id)
    for _, name in Chat.containers(chat_id) do
        pcall(function()
            local docker = bollard.connect(Chat.DOCKER)
            if docker then docker:remove_container(name, { force = true }) end
        end)
    end
    sql.exec("DELETE FROM chat_sessions WHERE chat_id = $1", { chat_id })
end

--- Every container a chat may have: its own and each group member's.
function Chat.containers(chat_id)
    local names = { container_name(chat_id) }
    local rows = sql.query("SELECT members FROM chats WHERE id = $1", { chat_id })
    if rows:len() > 0 then
        for _, member in rows:get(1):get("members"):to_table() do table.insert(names, container_name(chat_id, member)) end
    end
    return names
end

return Chat
