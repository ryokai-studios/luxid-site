# Upload and store files

Use `context:upload("file")` in a controller that accepts `multipart/form-data`. It returns the bytes as `data`, the byte count as `size`, and the client-supplied `filename` and `content_type`. Choose storage keys on the server and treat those two metadata fields as untrusted.

```lua
local Storage = require("luxid.storage.storage")

function Attachments.store(context)
    local file = context:upload("file", { max_bytes = 2 * 1024 * 1024 })
    local key = "attachments/" .. context.user.id .. "/latest.bin"
    assert(Storage.disk():put(key, file.data))
    return context:json({ size = file.size }, 201)
end

function Attachments.show(context)
    local key = "attachments/" .. context.user.id .. "/latest.bin"
    local bytes, err = Storage.disk():get(key)
    if err == "not found" then
        return context:json({ error = "File not found" }, 404)
    end
    return context:download(assert(bytes, err), "attachment.bin")
end
```

Mount these actions behind auth middleware so `context.user` is set. Submit the file with `curl -F 'file=@report.bin'` and the route's normal bearer token. The bundled server accepts multipart requests up to 8 MiB including form overhead. JSON requests still have a 64 KiB limit. Uploads and downloads are buffered as Lua strings.

The local disk stores files privately under `storage/files/`. Set `LUXID_STORAGE_PATH` in `.env` to change the default root, or use `Storage.local_disk(path)` for a separate disk. `put(key, data)` replaces an existing key atomically. `get(key)` returns bytes, and `delete(key)` returns whether a file was removed. Read, write, and delete errors return `nil, error`. Files become accessible over HTTP only through a route you mount.
