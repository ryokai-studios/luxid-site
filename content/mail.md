# Send email

Require `luxid.mail.mail` and call `send` with a recipient, subject, and a plain-text body, an HTML body, or both:

```lua
local mail = require("luxid.mail.mail")

local sent, err = mail.send({
    to = "member@example.test",
    subject = "Your account is ready",
    text = "Your account has been created.",
    html = "<p>Your account has been created.</p>",
})

if not sent then
    ngx.log(ngx.ERR, "email delivery failed: ", err)
    return context:json({ error = "Email could not be sent" }, 503)
end
return context:no_content()
```

Configure `MAIL_HOST`, optional `MAIL_PORT` (default `587`), `MAIL_FROM`, and optional `MAIL_USERNAME`/`MAIL_PASSWORD` in `.env`. `MAIL_TLS` defaults to `starttls`; use `implicit` for TLS-on-connect servers, commonly port `465`. `MAIL_TLS=none` is available for a trusted local SMTP relay and cannot be combined with authentication. Set `MAIL_TIMEOUT` in milliseconds (default `10000`). OpenResty needs a DNS resolver to connect to SMTP hostnames; configure `LUA_DNS_RESOLVER` with one or more resolver IP addresses reachable from the machine running Luxid, or use an IP address for `MAIL_HOST`. TLS certificate verification is enabled; set `LUA_SSL_TRUSTED_CERTIFICATE` to a readable CA bundle path if the system trust certificates are not available to OpenResty.

For example, local configuration might contain:

```dotenv
MAIL_HOST=smtp.example.test
MAIL_PORT=587
MAIL_TLS=starttls
MAIL_USERNAME=app-user
MAIL_PASSWORD=replace-with-a-secret
MAIL_FROM=notifications@example.test
LUA_SSL_TRUSTED_CERTIFICATE=/path/to/ca-bundle.pem
LUA_DNS_RESOLVER=1.1.1.1
```

The same `mail.send` works in a controller or in a standalone job worker. HTTP requests use OpenResty cosockets. Standalone workers need a system libcurl with SMTP and TLS support. In a worker, `MAIL_TIMEOUT` caps the entire send in milliseconds, and `LUA_SSL_TRUSTED_CERTIFICATE` can override libcurl's default CA trust.

To send email in the background, run `luxid gen job send_receipt` and add this handler in `src/jobs/send_receipt.lua`:

```lua
local Mail = require("luxid.mail.mail")

return function(payload)
    assert(Mail.send({
        to = payload.email,
        subject = "Your receipt",
        text = "Your order has been received.",
    }))
end
```

Apply the queue migration with `luxid migrate`. In the controller, queue the job with `Jobs.push("send_receipt", { email = order.email }, { queue = "mail" })`, then run `luxid jobs work --queue mail`. `Mail.send` returns `true` once the SMTP server accepts the message, or `nil, error` on failure. The handler raises that error so the worker retries the job.

After generating a controller, auth module, or migration, Luxid prints the files it created and the commands to run next. Controller and auth generators also print the URL prefix they mounted.

Rolling back the fifth issues migration drops sign-in credentials and preserves existing users and bearer tokens. Rolling back the fourth migration drops the listing index. Rolling back the author migration removes the author links and users table. Rolling back the initial migration drops the issues table and its rows.

The `Issue` model supports `create`, `find`, and record-level `update`. The example’s `issue:close()` updates its status. To clear a nullable field explicitly, pass `Model.NULL`. Wrap related writes in `Database.transaction(function() ... end)` to share one connection in the calling coroutine and roll back the group on failure.

`GET /issues` returns open issues ordered by descending integer ID, 20 per page:

```lua
local page = Issue:where("status", "open")
    :with("author")
    :paginate({ after = context.query.after, per_page = 20 })
```

The response contains `data` and `next_cursor`. Pass the returned cursor unchanged to `GET /issues?after=<cursor>`. The last page has a JSON `null` cursor, and an empty page is `{"data":[],"next_cursor":null}`. Malformed or repeated cursors return 400. Newer inserts appear on a fresh first page and do not shift the boundary of an ongoing traversal.

`paginate` applies its own order and limit, fetches one extra row to detect another page, and eager-loads only the returned records. The issues model declares `belongs_to("author", { model = "User", foreign_key = "author_id" })`. For a page with assigned authors, `:with("author")` fetches every distinct author in one additional query. Issues with no author return `nil` for the loaded relationship. Reading an unloaded relationship raises an error. The reverse `user:issues()` returns a lazy query scoped to that user’s ID. Load the related model modules at application startup so named relationships can resolve.

A scoped query can also fetch one record, check for a match, or count matches:

```lua
local open = user:issues():where("status", "open")
local newest = open:order_by("id", "desc"):first()
local has_open_issues = open:exists()
local open_count = open:count()
```

Each call preserves the original query and respects its limit. For an empty result, these methods return `nil`, `false`, and `0`, respectively. Use `order_by` to specify which record comes first. Only record-returning methods load relationships requested with `with`.

With OpenResty on your PATH and pgmoon on its Lua module path, run the development server from the application root:

```sh
./bin/luxid dev
```

Request `http://127.0.0.1:8080/issues/1` from another terminal. `luxid dev` checks Lua and OpenResty config files every half second and reloads the server when they change. The watcher skips `storage/`. Use `./bin/luxid dev --port 18081` to choose a different port.

Substitute the ID printed at creation in the issue detail URL. The controller returns 404 for a missing record. OpenResty workers reuse connections through a pool capped at ten per worker, with up to twenty waiting callers.
