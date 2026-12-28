# Test your site

A router can answer a request without a server or a port:

```xenith
let answer = site.handle(test_request("GET", "/users/1", ""));
```

The last value is the body. What comes back is the same `Response` that a client would get, after all middleware.

## A test program

Keep tests in a project of their own, in the folder `tests` of the first one. Its `xenith.toml` names your project, and `"my_site/site"` is then the file `src/site.xen` of it:

```toml tests/xenith.toml
[package]
name = "my_tests"
version = "0.1.0"
edition = "2028"

[dependencies]
luxid = { path = "~/luxid" }
my_site = { path = ".." }
```

```xenith tests/src/main.xen
grab { test_request, body_text } from "luxid";
grab { site } from "my_site/site";

function check(what: string, found: string, expected: string) -> null {
    if (found != expected) panic("{what}: found {found}, expected {expected}");
}

function main() -> i32 {
    let answer = site().handle(test_request("GET", "/", ""));
    check("the status", "{answer.status}", "200");
    check("the text", body_text(answer), "Hello from Luxid");

    echo("all tests passed");
    return 0;
}
```

This needs a function `site` in `src/site.xen` that makes the router:

```xenith src/site.xen
grab { router, get, text, Request, Response, Router } from "luxid";

function home(request: Request) -> Response {
    return text("Hello from Luxid");
}

export function site() -> Router {
    return router().add(get("/", home));
}
```

Run them with `xenith run` in `tests`. A `panic` ends the program with the status 1, so a script or a CI service notices it.

## Headers, sessions and a database

- `test_request(...).with_header("Cookie", cookie)` adds a header.
- `answer.headers` is a list of names and values. A session is in the one called `Set-Cookie`.
- `open(":memory:")` is a database that is gone after the test.

Step 6 of the [Todo tutorial](/docs/project-todo#6-test-it) uses all three to check that nobody can read the todos of someone else.
