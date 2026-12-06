# Fake mail, jobs, and storage

Wrap an in-process request in `Test.with_fakes` to capture its side effects. For example, if `POST /orders` sends a confirmation, queues a receipt, and saves a file:

```lua
local Test = require("luxid.testing.test")
local client = Test.client()

Test.with_fakes(function(fakes)
    local response = client:post("/orders", { email = "buyer@example.test" })
    assert(response.status == 201)
    assert(fakes.mail.sent[1].to[1] == "buyer@example.test")
    assert(fakes.jobs.pushed[1].name == "send_receipt")
    assert(fakes.storage:disk():get("orders/confirmation.txt") ~= nil)
end)
```

Pass `{ mail = true }` before the callback to fake only mail. Mail captures contain a recipient list, subject, and message bodies. Job captures contain the name, payload, queue, attempts, and delay. The storage fake supports reads, writes, and deletes in memory. Pass a custom local disk to `fakes.storage:disk(disk)` to inspect its files. Fakes apply to the current coroutine for the duration of the callback and are restored even if it raises.

Unexpected request failures return HTTP 500. In development (the default), the JSON response keeps `error: "Internal server error"` and adds a plain-language `message`, the original `detail`, a likely next step in `hint`, and a `traceback`. Luxid also logs the method, path, and traceback to the OpenResty error log or standard error. Known database errors include guidance about migrations, credentials, and connectivity. Set `LUXID_ENV=production` to return only the generic error and keep internal details private. Validation and authorization failures keep their own status and response body.
