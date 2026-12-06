# Typed fields, queries, and migrations

Declare booleans with `field.boolean()` and integers with `field.integer()`. Request validation accepts JSON booleans and signed 32-bit integers directly, including `false` and `0`:

```lua
local input = context:validate({
    done = { type = "boolean", required = true },
    priority = { type = "integer", min = 0, max = 5, required = true },
})
return context:json(Task:create(input), 201)
```

Use `Task:select("id", "done"):where("done", false):all()` for a projection. Include `id` for pagination, updates, and deletion, and include the foreign key for an eager-loaded relationship. Calling `task:delete()` deletes by primary key and returns whether a row was removed.

For an existing table, add one column per call. Declare a foreign key on its column and use a named unique index for an existing table:

```lua
function migration.up(schema)
    schema:add_column("tasks", function(columns)
        columns:integer("owner_id"):nullable():references("users", "id")
    end)
    schema:add_column("tasks", function(columns)
        columns:boolean("done"):default(false)
    end)
    schema:create_index("tasks", { "owner_id", "title" }, { name = "tasks_owner_title", unique = true })
end

function migration.down(schema)
    schema:drop_index("tasks_owner_title")
    schema:drop_column("tasks", "done")
    schema:drop_column("tasks", "owner_id")
end
```

In a new table, use `columns:string("email"):unique()` for a unique column. Add `{ on_delete = "cascade" }` as the third argument to `references` when child rows should be deleted with their parent.

## Factories and seeders

Run `luxid gen factory todos` and define defaults in `src/factories/todos.lua`. Luxid finds the factory by the model's table name. Each call increments the sequence for that model within the current process.

```lua
return function(sequence)
    return { title = "Todo " .. sequence, completed = false }
end
```

In tests, use `Todo:factory():make({ completed = true })` to build a table of attributes, or `Todo:factory():create({ completed = true })` to insert a record through the model. Overrides replace the defaults for that call.

Run `luxid gen seeder demo` to create `src/seeders/demo.lua`. Return a function that prepares the data your app needs. For example, assuming the Todo model has a `title` and a `completed` field:

```lua
local Todo = require("src.models.todos")

return function()
    if not Todo:where("title", "Welcome"):exists() then
        Todo:factory():create({ title = "Welcome" })
    end
end
```

Run `luxid migrate` before `luxid seed demo`. Running `luxid seed` without a name invokes `src/seeders/database.lua`. Seeders write to the configured database each time you run them, so put any duplicate checks you need in the seed function.
