# Middleware

A middleware has the same type as a handler. It calls `request.next()` to go on, or answers
itself:

```xenith
function signed_in(request: Request) -> Response {
    let token = request.header("authorization", "");
    if (token != "secret") return fail(401, "sign in first");

    return request.with_value("user", "ama").next();
}
```

Handlers after it read `request.value("user")`. There are three places for a middleware:

```xenith
delete("/:id", remove).with(admin)                    # one route
.nest("/admin", admin_routes().all_with(signed_in))   # every route of a controller
.layer(logger)                                        # the whole site
```

Those around the whole site also see requests that no route matches.

An error in a handler becomes a 500, which middleware sees like any other response. Its
message goes to the log, not to the client.

## Compression

`.layer(compress)` sends text, such as pages, styles and JSON, as gzip to clients that can read
it. Pictures, small answers and answers in pieces stay as they are, and so do large files.

Don't use it for pages that have both a secret and something that the visitor of another site
could choose: the size can give the secret away.
