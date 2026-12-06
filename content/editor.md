# Neovim Editor Setup

This guide shows Neovim users how to configure LuaLS for Luxid and install the save-time annotation helper. The setup enables completion for Luxid APIs and automatically adds the context type comment to matching functions.

## Neovim setup

Your Neovim setup needs LuaLS, the Tree-sitter Lua parser, and the Luxid annotation helper. The helper uses Neovim's Tree-sitter query API, so use a Neovim release that provides `vim.treesitter.query.parse` (Neovim 0.10 or newer).

Put the following module at `lua/luxid/annotations.lua` in your Neovim config:

```lua
local M = {}
local annotation = "---@param context Luxid.Context"
local query

local function has_annotation(root, lines, node)
    local row, col = node:start()
    if lines[row + 1]:sub(1, col):find("%S") then return false end
    for line = row, 1, -1 do
        local text = lines[line]
        local indent = text:match("^(%s*)%-%-")
        if not indent then break end
        if text:match("^%s*%-%-%-@param%s+context[?]?%s+%S") then
            local comment = root:named_descendant_for_range(line - 1, #indent, line - 1, #indent + 1)
            if comment and comment:type() == "comment" then return true end
        end
    end
    return false
end

function M.annotate(bufnr)
    if vim.bo[bufnr].filetype ~= "lua" or not vim.bo[bufnr].modifiable or vim.bo[bufnr].buftype ~= "" then return end

    local root_dir = vim.fs.root(bufnr, { ".luarc.json", ".luarc.jsonc", ".emmyrc.json", ".luxid", ".git" })
        or vim.fs.dirname(vim.api.nvim_buf_get_name(bufnr))
    local file = vim.api.nvim_buf_get_name(bufnr)
    local bundled = root_dir and root_dir .. "/.luxid/current/src"
    local framework = bundled and (vim.uv.fs_stat(bundled .. "/luxid/VERSION") or vim.uv.fs_stat(bundled .. "/engine/VERSION"))
    local source = root_dir and root_dir .. "/src"
    framework = framework or (source and (vim.uv.fs_stat(source .. "/luxid/VERSION") or vim.uv.fs_stat(source .. "/engine/VERSION")))
    if not root_dir or not framework or file:find(root_dir .. "/%.luxid/", 1) then return end

    local parser = vim.treesitter.get_parser(bufnr, "lua", { error = false })
    if not parser then return end
    local tree = parser:parse()[1]
    if not tree then return end
    query = query or vim.treesitter.query.parse("lua", [[
        ((function_declaration parameters: (parameters name: (identifier) @parameter)) @declaration
            (#eq? @parameter "context"))
        ((function_definition parameters: (parameters name: (identifier) @parameter)) @declaration
            (#eq? @parameter "context"))
    ]])

    local root = tree:root()
    local lines = vim.api.nvim_buf_get_lines(bufnr, 0, -1, false)
    local edits = {}
    for id, node in query:iter_captures(root, bufnr) do
        if query.captures[id] == "declaration" and not has_annotation(root, lines, node) then
            local row, col = node:start()
            edits[#edits + 1] = { row = row, col = col }
        end
    end

    table.sort(edits, function(a, b) return a.row > b.row or (a.row == b.row and a.col > b.col) end)
    for _, edit in ipairs(edits) do
        local prefix = vim.api.nvim_buf_get_lines(bufnr, edit.row, edit.row + 1, true)[1]:sub(1, edit.col)
        local indent = prefix:match("^%s*")
        if prefix == indent then
            vim.api.nvim_buf_set_lines(bufnr, edit.row, edit.row, false, { indent .. annotation })
        end
    end
end

function M.setup()
    local group = vim.api.nvim_create_augroup("LuxidContextAnnotations", { clear = true })
    vim.api.nvim_create_autocmd("BufWritePre", {
        group = group,
        pattern = "*.lua",
        callback = function(args) M.annotate(args.buf) end,
    })
end

return M
```

Load it from your `init.lua` after your Tree-sitter setup:

```lua
require("luxid.annotations").setup()
```

On save, the helper only acts on Lua buffers inside a Luxid app or framework checkout. It checks for the bundled `.luxid/current/src` or framework `src` marker, and skips files inside the framework bundle. It adds the annotation above functions whose parameter is named `context`, and leaves existing `---@param context ...` annotations alone. If your config already has a Luxid helper, use it rather than adding a second copy.

For a simpler setup, add the annotation yourself above each function that takes Luxid's context:

```lua
---@param context Luxid.Context
function Todos.index(context)
    local records = Todo:order_by("id"):all()
    return context:json_array(records)
end
```

## Why annotate `context`?

Lua does not declare parameter types in function syntax. At runtime, Luxid passes a context table to handlers, but LuaLS cannot reliably infer the Luxid-specific shape of that table from the route registration. The EmmyLua comment `---@param context Luxid.Context` tells LuaLS which type the parameter has, linking it to Luxid's type definition. That enables completion and diagnostics for members such as `context.params`, `context.user`, `context:validate()`, and `context:json()`.

The annotation is a comment: Lua ignores it at runtime. It does not change how Luxid calls the function or validate incoming values. It only gives the editor's language server the information it needs. The Neovim helper automates the comment for conventionally named `context` parameters; other editors can use the same annotation manually.

Use `---@param schema Luxid.Schema` on a migration's `up` and `down` functions. LuaLS infers the column-builder type in callbacks passed to `schema:create_table()` and `schema:add_column()`.

## Model-specific fields

Luxid provides shared model, query, record, factory, and pagination types. Declare an app's additional fields when you want LuaLS to suggest them on returned records:

```lua
local Model = require("luxid.database.orm.model")
local field = Model.field

---@class TodoRecord: Luxid.Record
---@field title string
---@field completed boolean

---@type Luxid.Model<TodoRecord>
local Todo = Model.define("Todo", {
    id = field.integer(),
    title = field.string(),
    completed = field.boolean(),
})

return Todo
```

A field declaration describes the Lua value you expect to receive. Use an optional field for nullable columns and for fields that may be omitted by a projection. SQL query results, arbitrary JSON payloads, and model-specific relationship names need types from your app.
