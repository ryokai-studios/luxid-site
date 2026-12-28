# Routes and controllers

A controller is a file with a `routes` function, which returns a list of its routes. It doesn't know where it is used; `nest`
decides that.

```xenith
grab { get, json, fail, Route, Request, Response } from "luxid";

struct User {
    id: string,
    name: string
}

export function routes() -> list<Route> {
    return [
        get("/", index),
        get("/:id", show)
    ];
}

function index(request: Request) -> Response {
    return json([User { id: "1", name: "Ama" }]);
}

function show(request: Request) -> Response {
    let id = request.param("id");
    if (id != "1") return fail(404, "there is no such user");

    return json(User { id: id, name: "Ama" });
}
```

- `get`, `post`, `put`, `patch` and `delete` make a route, and `route(method, ...)` one for
  any other method.
- `:id` matches one part of a path, and `*rest` at the end all that is left. `/users/me`
  comes before `/users/:id`, whichever was added first.
- `delete("/:id", remove).with(admin)` puts a middleware around one route.
- On the site, `add(route)` adds one route and `nest(prefix, routes)` those of a controller.
- A controller can have others below it: `[...] + under("/:id/comments", comments())`.
- What handlers need, such as a database, is a parameter of `routes`; see
  [`examples/notes`](https://github.com/ryokai-studios/luxid/tree/main/examples/notes).
