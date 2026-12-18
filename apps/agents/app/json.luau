-- A small JSON encoder, for the documents the app stores: nil, booleans, numbers, strings, arrays and objects.
local Json = {}

local escapes = {
    ['"'] = '\\"', ["\\"] = "\\\\", ["\n"] = "\\n", ["\r"] = "\\r", ["\t"] = "\\t", ["\b"] = "\\b", ["\f"] = "\\f",
}

local function quote(text)
    local escaped = text:gsub('[%c"\\]', function(char)
        return escapes[char] or string.format("\\u%04x", char:byte())
    end)
    return '"' .. escaped .. '"'
end

function Json.encode(value)
    local kind = type(value)
    if value == nil then return "null" end
    if kind == "boolean" then return value and "true" or "false" end
    if kind == "number" then
        if value ~= value or value == math.huge or value == -math.huge then return "null" end
        return string.format("%.14g", value)
    end
    if kind == "string" then return quote(value) end
    if kind ~= "table" then return "null" end
    if value[1] ~= nil or next(value) == nil then
        local parts = {}
        for index, item in value do parts[index] = Json.encode(item) end
        return "[" .. table.concat(parts, ",") .. "]"
    end
    local parts = {}
    for key, item in value do
        if item ~= nil then table.insert(parts, quote(tostring(key)) .. ":" .. Json.encode(item)) end
    end
    return "{" .. table.concat(parts, ",") .. "}"
end

return Json
