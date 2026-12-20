-- A minimal ustar writer: the files given, with the directories above them. Names stay within 100 bytes.
local Tar = {}

local function octal(value, width)
    return string.format("%0" .. (width - 1) .. "o", value) .. "\0"
end

local function header(path, size, kind)
    if #path > 100 then error("The path is too long to store: " .. path) end
    local block = table.concat({
        path .. string.rep("\0", 100 - #path),
        octal(kind == "5" and 493 or 420, 8), octal(0, 8), octal(0, 8),
        octal(size, 12), octal(0, 12),
        "        ", kind,
        string.rep("\0", 100),
        "ustar\0", "00",
        string.rep("\0", 32), string.rep("\0", 32), string.rep("\0", 8), string.rep("\0", 8),
        string.rep("\0", 155), string.rep("\0", 12),
    })
    local sum = 0
    for index = 1, #block do sum += block:byte(index) end
    return block:sub(1, 148) .. string.format("%06o", sum) .. "\0 " .. block:sub(157)
end

--- files: an array of { path = "dir/name", text = "..." }.
function Tar.build(files)
    local out, made = {}, {}
    for _, file in files do
        local directory = ""
        for part in file.path:gmatch("([^/]+)/") do
            directory ..= part .. "/"
            if not made[directory] then
                made[directory] = true
                table.insert(out, header(directory, 0, "5"))
            end
        end
        table.insert(out, header(file.path, #file.text, "0"))
        table.insert(out, file.text)
        local padding = (512 - #file.text % 512) % 512
        if padding > 0 then table.insert(out, string.rep("\0", padding)) end
    end
    table.insert(out, string.rep("\0", 1024))
    return table.concat(out)
end

return Tar
