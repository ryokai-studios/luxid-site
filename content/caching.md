# Cache values

Require `luxid.cache.cache` where it is needed. The API is `get`, `put`, `remember`, `delete`, and `clear`:

```lua
local cache = require("luxid.cache.cache")

local issue = cache.remember("issues:42", 60, function()
    local record = Issue:find(42)
    if not record then return nil end
    return { id = record.id, title = record.title, status = record.status }
end)

cache.put("app:banner", { text = "Maintenance at 22:00" }, 300)
local banner = cache.get("app:banner")
cache.delete("issues:42")
```

Expiration is in seconds and must be positive; omit it for a value without a time limit. `get` returns `nil` on a miss. `remember` calls its function only on a miss and stores a non-`nil` result. Use JSON-compatible values when running under OpenResty; the shared backend serializes through `cjson.safe`, so cached model records return as plain data without model methods or relationship metatables. The local memory backend keeps Lua values directly.

Under OpenResty, Luxid uses the `luxid_cache` shared dictionary, which is shared by workers on that server and has a 16 MB limit. Outside OpenResty, such as in the REPL, Luxid uses a process-local memory cache capped at 1,000 keys. Set `LUXID_CACHE_DRIVER=memory` to force process-local storage or `LUXID_CACHE_DRIVER=shared` to require the OpenResty shared dictionary. The shared dictionary is local to one server instance; separate machines do not share entries. `clear()` clears the selected backend. Concurrent misses may run the `remember` function more than once.
