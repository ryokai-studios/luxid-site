# Reuse request validation

Run `luxid gen request create_todo` and put the rules in `src/requests/create_todo.lua`:

```lua
local Validation = require("luxid.validation.validation")

return Validation.define({
    title = { type = "string", required = true, max = 200 },
})
```

In the controller, load the definition with `local CreateTodo = require("src.requests.create_todo")` and call `context:validate(CreateTodo)`. For a PATCH definition, pass `{ partial = true }` as the second argument to `Validation.define`. Missing fields are then optional and unknown fields are rejected. Small actions can keep passing inline rule tables to `context:validate`.
