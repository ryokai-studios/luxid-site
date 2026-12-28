# Make your first request

Once `xenith doctor` is happy and you have [a copy of Luxid](/docs/installation), open a terminal where you keep projects.

## Create the project

```sh
xenith new first_api
cd first_api
```

This makes a `xenith.toml`, which describes the project, and `src/main.xen`, where the program starts. Names of projects use lowercase letters, digits and underscores.

Add Luxid at the end of `xenith.toml`, so that the file looks like this:

```toml xenith.toml
[package]
name = "first_api"
version = "0.1.0"
edition = "2028"

[dependencies]
luxid = { path = "~/luxid" }
```

## Write a handler

Replace everything in `src/main.xen`:

```xenith src/main.xen
grab { router, get, listen, logger, text, Request, Response } from "luxid";

function home(request: Request) -> Response {
    return text("Hello from Luxid");
}

function main() -> i32 {
    let server = listen("127.0.0.1:8080", {});
    let site = router()
        .add(get("/", home))
        .layer(logger);

    server.serve(site);
    return 0;
}
```

- `grab` brings names from a module into this file.
- `home` is a handler. It takes a `Request` and returns a `Response`.
- `listen` opens the port. The `{}` holds [options](/docs/configuration), and here there are none.
- `get("/", home)` is a route: `GET /` is answered by `home`.
- `layer(logger)` prints a line for every request.

## Run it

```sh
xenith run
```

Leave it running and open another terminal:

```sh
curl -i http://127.0.0.1:8080/
```

Look for the status **200** and the text `Hello from Luxid`. If another program uses the port, change `8080` in both places.

## Answer with JSON

Stop the server with Ctrl-C. Replace `src/main.xen` with this version, which has a second route:

```xenith src/main.xen
grab { router, get, listen, logger, text, json, Request, Response } from "luxid";

struct Greeting {
    message: string,
    language: string
}

function home(request: Request) -> Response {
    return text("Hello from Luxid");
}

function greet(request: Request) -> Response {
    let name = request.param("name");

    return json(Greeting {
        message: "Hello, {name}!",
        language: request.query("language", "en")
    });
}

function main() -> i32 {
    let server = listen("127.0.0.1:8080", {});
    let site = router()
        .add(get("/", home))
        .add(get("/hello/:name", greet))
        .layer(logger);

    server.serve(site);
    return 0;
}
```

Run `xenith run` again, and ask for the new route:

```sh
curl "http://127.0.0.1:8080/hello/Ama?language=tw"
```

You get `{"message":"Hello, Ama!","language":"tw"}`. The `:name` in the route became `request.param("name")`, the part after the `?` became `request.query`, and `json` turned the struct into text.

The compiler checks all of this. Try to remove the line with `language:` and run it again: it names the missing field, and no server starts.

Ready to store real data? [Build a Todo API](/docs/project-todo) adds a database, accounts, and tests.
