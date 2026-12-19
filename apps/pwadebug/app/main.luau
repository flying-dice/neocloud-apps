-- PWA Debug: NeoCloud serves the built page (and the install variants under variants/) from public/ and hands every
-- other request to this handler, which keeps the shared log that every page and variant writes to.
local http = require("neocloud:http")
local sql = require("neocloud:sql")
local json = require("@neoc/json")

-- Show up on the desktop: the launcher owns the `registry` KV namespace and shares it with every app.
do
	local ok, problem = pcall(function()
		require("kv://apps/registry"):put("pwadebug", {
			title = "PWA Debug",
			url = "/apps/pwadebug/",
			icon = "ant",
			color = "#8e8e93",
			description = "The reference install configuration, with tools for debugging web apps.",
		})
	end)
	if not ok then
		print("not on the desktop: " .. tostring(problem))
	end
end

local KEEP = 5000 -- entries kept
local LIST = 500 -- entries a GET returns
local LIMIT = { lines = 100, text = 2000, name = 80, body = 200000 }
local headers = { ["cache-control"] = "no-store" }

local function reply(status, payload)
	return http.response(status, payload, headers)
end

local function failure(status, message)
	return reply(status, { error = message })
end

local ready = false
local function setup()
	if ready then
		return
	end
	sql.batch({
		{ sql = "SELECT pg_advisory_xact_lock(hashtext(current_schema()))" },
		{
			sql = [[CREATE TABLE IF NOT EXISTS log (
				id bigserial PRIMARY KEY,
				session text NOT NULL,
				page text NOT NULL,
				at bigint NOT NULL,
				text text NOT NULL
			)]],
		},
	})
	ready = true
end

-- Writes come only from the app's own pages: a cross-origin form can't send this header.
local function own_write(req)
	local site = req:header("sec-fetch-site")
	return req:header("x-pwadebug") == "log" and (not site or site == "same-origin")
end

local function clip(value, limit)
	if type(value) ~= "string" then
		return ""
	end
	return string.sub(value, 1, limit)
end

local function append(req)
	if req:length() > LIMIT.body then
		return failure(413, "The request is too large.")
	end
	local ok, body = pcall(req.json, req)
	if not ok or type(body) ~= "userdata" then
		return failure(400, "Use a JSON object.")
	end
	local session = clip(body:get("session"), LIMIT.name)
	local page = clip(body:get("page"), LIMIT.name)
	local lines = body:get("lines")
	if session == "" or page == "" or type(lines) ~= "userdata" then
		return failure(400, "Give a session, a page and lines.")
	end
	local count = 0
	for _, line in lines:to_table() do
		if count >= LIMIT.lines then
			break
		end
		local at = type(line) == "table" and tonumber(line.at) or nil
		local text = type(line) == "table" and clip(line.text, LIMIT.text) or ""
		if at and text ~= "" then
			sql.exec("INSERT INTO log (session, page, at, text) VALUES ($1, $2, $3, $4)", { session, page, math.floor(at), text })
			count = count + 1
		end
	end
	sql.exec("DELETE FROM log WHERE id <= (SELECT max(id) FROM log) - $1", { KEEP })
	return reply(200, { added = count })
end

local function list()
	local rows = sql.query(
		[[SELECT coalesce(json_agg(json_build_object('id', id, 'session', session, 'page', page, 'at', at, 'text', text)
			ORDER BY id DESC), '[]'::json) AS doc FROM (SELECT * FROM log ORDER BY id DESC LIMIT $1) recent]],
		{ LIST }
	)
	return reply(200, rows:get(1):get("doc"))
end

http.on_request(function(req)
	if req.method == "GET" and req.path == "/api/health" then
		return reply(200, { status = "ok" })
	end
	if req.path == "/api/log" then
		setup()
		if req.method == "GET" then
			return list()
		end
		if req.method == "POST" or req.method == "DELETE" then
			if not own_write(req) then
				return failure(403, "Write to the log from PWA Debug's own pages.")
			end
			if req.method == "DELETE" then
				sql.exec("TRUNCATE log")
				return reply(200, { cleared = true })
			end
			return append(req)
		end
		return failure(405, "Use GET, POST or DELETE.")
	end
	return failure(404, "There is no such operation.")
end)
