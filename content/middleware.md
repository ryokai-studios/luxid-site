# Allow a frontend on another origin

Set `cors` in the options passed to `App.new` in `src/application.lua`:

```lua
cors = {
    origins = { "http://localhost:5173", "https://app.example.com" },
    allow_headers = { "Content-Type", "Authorization" },
    expose_headers = { "Retry-After" },
    max_age = 600,
},
```

Use exact origins with a scheme and an optional port. Add `credentials = true` for credentialed requests from listed origins. Use `origins = { "*" }` for a public API without credentialed CORS. Luxid answers `OPTIONS` preflights automatically for matching routes and allows only the configured request headers. It sends `Vary: Origin` so caches can distinguish responses for different origins. Ordinary requests from other origins receive no CORS permission header. Keep auth and policies on protected routes. [CORS behavior in browsers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

## Rate limit a route

Create a limiter once and use it in a route's handler list:

```lua
local RateLimit = require("luxid.http.middleware.rate_limit")
local write_limit = RateLimit.new({
    name = "todo_writes",
    limit = 30,
    window = 60,
    key = function(context) return context.user.id end,
})

routes:post("/", auth.required, write_limit, Todos.create)
```

The window is measured in seconds and starts at the first request for each key. Omit `key` to count by client IP. Requests beyond the limit return `429 Too Many Requests` with `Retry-After` in seconds. Reuse one limiter across routes to share their quota. Give independent quotas different names. On OpenResty, workers in one server share counters through `luxid_rate_limits`. Add `lua_shared_dict luxid_rate_limits 2m;` to the `http` block if you use a custom Nginx config. Local in-process tests keep counters in memory.

## Bind route parameters to models

Use `Router.bind` in a route's handler list to resolve an ID to a record. Put authentication first on private routes.

```lua
routes:get("/:todo", auth.required, Router.bind("todo", Todo), function(context)
    local todo = context.models.todo
    context:authorize("view", todo)
    return context:json(todo)
end)
```

A missing or invalid ID returns `404`. In the action, `context.models.todo` holds the record and `context.params.todo` still holds the URL value. The binding runs where you place it in the handler list, so earlier middleware can reject the request before the database lookup.
