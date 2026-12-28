```xenith
grab { router, get, listen, json } from "luxid";
grab { Request, Response } from "luxid";

struct Greeting {
    message: string
}

function hello(request: Request) -> Response {
    let name = request.param("name");

    return json(Greeting {
        message: "Hello, {name}!"
    });
}

function main() -> i32 {
    let server = listen("127.0.0.1:8080", {});
    let site = router()
        .add(get("/hello/:name", hello));

    server.serve(site);
    return 0;
}
```

In a second terminal

```sh
$ curl http://127.0.0.1:8080/hello/Ama
{"message":"Hello, Ama!"}
```
