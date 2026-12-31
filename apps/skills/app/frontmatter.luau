--[[
Reads the front matter of a SKILL.md: the part of YAML that skills use. The host has no YAML module.

It only reads. The text of a skill is stored as it was written, so comments, order and unknown fields stay.
What it reads is in README.md. Anything else is a problem that names the line, never a guess: status 501 for YAML that
is not supported here, and 400 for what is no YAML. The backend refuses to save a SKILL.md that has one.

A node is { value, text } for one value (both the same for text, and `value` nil for null), { list } or { fields }.
]]
local json = require("@neocloud/json")

local DEEPEST = 8

local function unsupported(message)
	error({ status = 501, message = message })
end

local function malformed(message)
	error({ status = 400, message = message })
end

local function trim(text)
	return (text:match("^%s*(.-)%s*$"))
end

-- ---- values on one line ----

local function plain(text)
	local first = text:sub(1, 1)
	if first == "&" or first == "*" or first == "!" then
		unsupported("YAML anchors, aliases and tags (&, * and !) aren’t supported. Write the value out, or put it in double quotes.")
	elseif first == "{" or first == "[" then
		unsupported("Fields in braces and lists in lists aren’t supported. Put each field on a line of its own.")
	elseif first:match("[%%@`,%]}|>#\"']") or text:match("^[%-%?]%s") or text == "-" or text == "?" then
		malformed("Put this value in double quotes, because it starts with a sign that YAML reserves.")
	elseif text:find(":%s") or text:sub(-1) == ":" then
		malformed("Put this value in double quotes, because YAML reads its colon as another field.")
	end
	if text == "" or text == "~" or text == "null" or text == "Null" or text == "NULL" then
		return { text = "" }
	elseif text == "true" or text == "True" or text == "TRUE" then
		return { value = true, text = text }
	elseif text == "false" or text == "False" or text == "FALSE" then
		return { value = false, text = text }
	end
	-- Only a number that reads the same afterwards is one: 1.10 or 007 would lose a digit.
	local number = if text:match("^%-?%d[%d%.]*$") then tonumber(text) else nil
	if number and tostring(number) == text then
		return { value = number, text = text }
	end
	return { value = text, text = text }
end

-- The text whose opening quote is at `from`, and the place behind its closing one.
local function quoted(source, from)
	local quote = source:sub(from, from)
	local at = from + 1
	while at <= #source do
		local sign = source:sub(at, at)
		if quote == '"' and sign == "\\" then
			at += 2
		elseif sign ~= quote then
			at += 1
		elseif quote == "'" and source:sub(at + 1, at + 1) == "'" then
			at += 2
		else
			local text
			if quote == "'" then
				text = (source:sub(from + 1, at - 1):gsub("''", "'"))
			else
				local ok, decoded = pcall(json.decode, source:sub(from, at))
				if not ok or type(decoded) ~= "string" then
					unsupported("Text in double quotes can only have the escapes of JSON, such as \\n, \\\" and \\\\.")
				end
				text = decoded
			end
			return { value = text, text = text }, at + 1
		end
	end
	return unsupported("Text in quotes has to end on the line it starts on. Use | for text over several lines.")
end

-- Behind a closing quote or bracket there can only be a comment.
local function check_end(source, from)
	local rest = source:sub(from)
	if not rest:match("^%s*$") and not rest:match("^%s+#") then
		malformed("There is text behind the closing quote or bracket. Put the whole value in double quotes.")
	end
end

local OPEN_LIST = "A list in brackets has to end on the line it starts on. Otherwise give each item a line that starts with “- ”."

local function flow_list(source)
	local items = {}
	local at = 2
	while true do
		at = source:find("%S", at)
		if not at then
			unsupported(OPEN_LIST)
		end
		local sign = source:sub(at, at)
		if sign == "]" then
			check_end(source, at + 1)
			return { list = items }
		end
		local item
		if sign == '"' or sign == "'" then
			item, at = quoted(source, at)
		else
			local stop = source:find("[,%]]", at)
			if not stop then
				unsupported(OPEN_LIST)
			end
			local text = trim(source:sub(at, stop - 1))
			if text == "" then
				malformed("An item of this list is empty.")
			end
			item = plain(text)
			if text:find("[%[{}]") or text:find("%s#") then
				malformed("Put the items of this list that have brackets, braces or # in double quotes.")
			end
			at = stop
		end
		table.insert(items, item)
		at = source:find("%S", at)
		if not at then
			unsupported(OPEN_LIST)
		end
		local after = source:sub(at, at)
		if after == "," then
			at += 1
		elseif after ~= "]" then
			malformed("Put a comma between the items of this list.")
		end
	end
end

local function without_comment(source)
	local comment = source:find("%s#")
	return trim(if comment then source:sub(1, comment - 1) else source)
end

-- `source` starts with the space behind the `:` or `-`, so that a comment there is one.
local function inline(source)
	local at = source:find("%S")
	local sign = source:sub(at, at)
	if sign == '"' or sign == "'" then
		local node, after = quoted(source, at)
		check_end(source, after)
		return node
	elseif sign == "[" then
		return flow_list(trim(source))
	end
	return plain(without_comment(source))
end

-- ---- values over several lines ----

-- The next line that is neither blank nor a comment, with how far it is indented.
local function peek(state)
	while true do
		local line = state.lines[state.at]
		if not line then
			return nil, -1
		end
		if line:find("^%s*[^%s#]") then
			local margin = #line:match("^ *")
			if line:sub(margin + 1, margin + 1) == "\t" then
				malformed("Indent with spaces, not with tabs.")
			end
			return line, margin
		end
		state.at += 1
	end
end

-- The text under `|`, which keeps its lines, or `>`, which joins them.
local function block_text(state, parent, style, chomp)
	local pieces = {}
	local margin = nil
	while state.at <= #state.lines do
		local line = state.lines[state.at]
		local spaces = #line:match("^ *")
		if spaces < #line then
			if not margin then
				if spaces <= parent then
					break
				end
				margin = spaces
			elseif spaces < margin then
				if spaces > parent then
					malformed("This line is indented less than the text above it.")
				end
				break
			end
		end
		local piece = if margin then line:sub(margin + 1) else ""
		if style == ">" and piece:match("^%s") then
			unsupported("Every line under > has to start at the same column. Use | to keep the spaces.")
		end
		table.insert(pieces, piece)
		state.at += 1
	end

	local last = #pieces
	while last > 0 and pieces[last] == "" do
		last -= 1
	end
	local text
	if style == "|" then
		text = table.concat(pieces, "\n", 1, last)
	else
		local parts, blank = {}, 0
		for place = 1, last do
			if pieces[place] == "" then
				blank += 1
			else
				if blank > 0 then
					table.insert(parts, string.rep("\n", blank))
				elseif place > 1 then
					table.insert(parts, " ")
				end
				table.insert(parts, pieces[place])
				blank = 0
			end
		end
		text = table.concat(parts)
	end
	if last > 0 and chomp ~= "-" then
		text ..= "\n"
	end
	if chomp == "+" then
		text ..= string.rep("\n", #pieces - last)
	end
	return { value = text, text = text }
end

local function block_list(state, indent)
	local items = {}
	while true do
		local line, margin = peek(state)
		if not line or margin < indent then
			return { list = items }
		elseif margin > indent then
			unsupported("This line is indented further than the item above it. Items of a list have to be on one line.")
		end
		local rest = if trim(line) == "-" then "" else line:match("^ *%-(%s.*)$")
		if not rest then
			return { list = items }
		end
		local text = without_comment(rest)
		local first = text:sub(1, 1)
		if first == "" then
			unsupported("An item of this list is empty.")
		elseif first == "|" or first == ">" or first == "[" or text:match("^%-%s") or text == "-"
			or (first ~= '"' and first ~= "'" and first ~= "{" and (text:find(":%s") or text:sub(-1) == ":")) then
			unsupported("Items of a list have to be text on one line, without fields or lists in them. Put text with a colon in double quotes.")
		end
		table.insert(items, inline(rest))
		state.at += 1
	end
end

local function block_fields(state, indent, depth)
	if depth > DEEPEST then
		unsupported("Fields can be in each other " .. DEEPEST .. " times at most.")
	end
	local fields, seen = {}, {}
	while true do
		local line, margin = peek(state)
		if not line or margin < indent then
			return { fields = fields }
		elseif margin > indent then
			unsupported("This line is indented further than the field above it. Use | for text over several lines.")
		end
		local content = trim(line)
		local key, rest = content:match("^(.-):(%s.*)$")
		if not key then
			key, rest = content:match("^(.-):$"), ""
		end
		if not key then
			malformed("Write each field as “name: value”.")
		end
		key = trim(key)
		if key == "" or key == "<<" or key:match("^[%[%]{}&*!|>%%@`#,\"']") or key:match("^[%-%?]%s") or key:find("%s#") then
			unsupported("The name of a field has to be plain text, without quotes or signs in front.")
		elseif seen[key] then
			malformed("The field “" .. key .. "” is there twice.")
		end
		seen[key] = true

		local start = state.at
		local node
		local style, chomp = rest:match("^%s+([|>])([%+%-]?)%s*$")
		if not style then
			style, chomp = rest:match("^%s+([|>])([%+%-]?)%s+#")
		end
		if style then
			state.at += 1
			node = block_text(state, indent, style, chomp)
		elseif rest:match("^%s+[|>]") then
			unsupported("For text over several lines, put only |, |-, |+, >, >- or >+ behind the colon.")
		elseif rest:match("^%s*$") or rest:match("^%s+#") then
			state.at += 1
			local below, place = peek(state)
			if below and place >= indent and (below:match("^ *%-%s") or below:match("^ *%-$")) then
				node = block_list(state, place)
			elseif below and place > indent then
				node = block_fields(state, place, depth + 1)
			else
				node = { text = "" }
			end
		else
			node = inline(rest)
			state.at += 1
		end

		if depth == 1 then
			local is_text = key == "description" or key == "version"
			if (is_text and not node.text) or (key == "tags" and node.fields) then
				state.at = start
				malformed(if is_text then "The " .. key .. " has to be text." else "Tags have to be a list, or one line with commas.")
			end
		end
		table.insert(fields, { key = key, node = node })
	end
end

local function to_json(node)
	if node.fields then
		local object = json.object()
		for _, field in node.fields do
			object:set(field.key, to_json(field.node))
		end
		return object
	elseif node.list then
		local array = json.array()
		for _, item in node.list do
			array:push(to_json(item))
		end
		return array
	end
	return node.value
end

-- ---- the file ----

-- The lines between two `---` at the top, and the text behind them. As `withoutFrontMatter` in src/model.ts, so that the
-- app hides exactly what is read here. nil without them. The closing one starts its line: an indented `---` is a line of a
-- text under `|` or `>`.
local function split(text)
	local first, from = text:match("^([^\n]*)\n()")
	if not first or trim(first) ~= "---" then
		return nil
	end
	local lines = {}
	while from <= #text do
		local stop = text:find("\n", from, true) or #text + 1
		local line = text:sub(from, stop - 1):gsub("\r$", "")
		from = stop + 1
		if line:match("^%-%-%-[ \t]*$") then
			return lines, text:sub(from)
		end
		table.insert(lines, line)
	end
	return nil
end

local frontmatter = {}

--[[
Always gives `present`, `markdown`, `description`, `version`, `tags` (texts as written) and `fields` (a JSON object with
all the others). With front matter that cannot be read, `problem` is { status, message } and the fields are empty.
]]
function frontmatter.read(text)
	local result = {
		present = false, markdown = text, description = "", version = "", tags = {}, fields = json.object(), problem = nil,
	}
	local lines, markdown = split(text)
	if not lines then
		return result
	end
	result.present = true
	result.markdown = (markdown:gsub("^%s*\n", ""))

	local state = { lines = lines, at = 1 }
	local ok, root = pcall(block_fields, state, 0, 1)
	if not ok then
		if type(root) ~= "table" then
			error(root, 0)
		end
		result.problem = {
			status = root.status,
			message = "The front matter can’t be read at line " .. (state.at + 1) .. " of SKILL.md. " .. root.message,
		}
		return result
	end

	for _, field in root.fields do
		local key, node = field.key, field.node
		if key == "description" or key == "version" then
			result[key] = node.text
		elseif key ~= "tags" then
			result.fields:set(key, to_json(node))
		elseif node.list then
			for _, item in node.list do
				table.insert(result.tags, item.text)
			end
		else
			for tag in node.text:gmatch("[^,]+") do
				table.insert(result.tags, tag)
			end
		end
	end
	return result
end

return frontmatter
