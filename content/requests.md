# Requests

| | |
|---|---|
| `request.param("id")` | a part of the path that the route names |
| `request.query("page", "1")` | a value after the `?`, or the second one |
| `request.header("accept", "")` | a header, by its name in lower case |
| `request.cookie("theme", "light")` | a cookie |
| `request.session("user", "")` | a value in the [session](/docs/sessions) |
| `let user: User = request.read_json();` | the JSON in the body as a `User` |
| `let form: SignUp = request.read_form();` | the form in the body as a `SignUp` |
| `let search: Search = request.read_query();` | everything after the `?` as a `Search` |
| `request.read_text()` | an `Outcome` with the body as text |
| `request.method`, `path`, `body`, `peer` | as they came |

A body that doesn't fit the type becomes a 422 without any code of yours:

```xenith
struct NewUser {
    name: string,
    age: i32,
    tags: list<string> = []
}

function create(request: Request) -> Response {
    let user: NewUser = request.read_json();

    return json(user).with_status(201);
}
```

Without an age the client gets `{"error": "age is missing"}`, and with the wrong kind of
value `{"error": "tags[0]: expected a string, found a number"}`. Fields with a default and
those of type `Option` may be missing.
