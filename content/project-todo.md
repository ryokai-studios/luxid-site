# Build a Todo API with Luxid

We will build a small JSON API one piece at a time, with accounts, a database, and tests. You do not need to know Xenith yet: each new piece is explained when we use it. Each step ends with a program that runs.

## What you will build

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /accounts | Make an account |
| POST | /accounts/sign-in | Sign in |
| POST | /accounts/sign-out | Sign out |
| GET | /todos | List your todos |
| POST | /todos | Create a todo |
| GET | /todos/:id | Read one todo |
| PATCH | /todos/:id | Change its title, or mark it as done |
| DELETE | /todos/:id | Delete it |

Every todo belongs to an account. Nobody can read, change, or delete the todos of someone else.

## 1. Create the project

[Install Luxid](/docs/installation) first. Then:

```sh
xenith new todo_api
cd todo_api
mkdir src/controllers
```

Add Luxid to `xenith.toml`:

```toml xenith.toml
[package]
name = "todo_api"
version = "0.1.0"
edition = "2028"

[dependencies]
luxid = { path = "~/luxid" }
```

## 2. Let people make an account

A controller is a file with a `routes` function. Create `src/controllers/accounts.xen`:

```xenith src/controllers/accounts.xen
grab { post, json, empty, fail, limit, Route, Request, Response } from "luxid";
grab { hash_password, check_password } from "std::crypto";
grab { prepare, bind_string, step, column_i64, column_string, finalize } from "std::db";

struct Credentials {
    email: string,
    password: string
}

struct Account {
    id: i64,
    email: string
}

export function routes(database: i64) -> list<Route> {
    return [
        post("/", fn(request: Request) -> Response => sign_up(database, request)),
        post("/sign-in", fn(request: Request) -> Response => sign_in(database, request)).with(limit({ requests: 5, seconds: 60 })),
        post("/sign-out", fn(request: Request) -> Response => empty(204).without_session())
    ];
}

function sign_up(database: i64, request: Request) -> Response {
    let input = request.read_json<Credentials>();
    if (input.email == "") return fail(422, "the email is empty");
    if (len(input.password) < 12) return fail(422, "the password needs 12 characters");

    let hash = hash_password(input.password);

    # Nothing comes back if this email has an account.
    let query = prepare(database, "insert into accounts (email, password) values (?, ?) on conflict do nothing returning id");
    bind_string(query, 1, input.email);
    bind_string(query, 2, hash);
    let id = step(query) ? column_i64(query, 0) : 0i64;
    finalize(query);

    if (id == 0) return fail(422, "this email has an account");

    return welcome(id, input.email).with_status(201);
}

function sign_in(database: i64, request: Request) -> Response {
    let input = request.read_json<Credentials>();

    let query = prepare(database, "select id, password from accounts where email = ?");
    bind_string(query, 1, input.email);
    let found = step(query);
    let id = found ? column_i64(query, 0) : 0i64;
    let hash = found ? column_string(query, 1) : "";
    finalize(query);

    # Without an account this takes as long, and nothing fits.
    if (!check_password(input.password, hash)) return fail(401, "wrong email or password");

    return welcome(id, input.email);
}

# Starts a new session, so that nothing of an earlier one stays in it.
function welcome(id: i64, email: string) -> Response {
    let account = Account {
        id: id,
        email: email
    };

    return json(account).without_session().with_session("account", "{id}");
}
```

There is a lot here, so take it in parts:

- A `struct` is a value with named fields. `read_json<Credentials>()` makes one from the body. If the email is missing, the client gets a 422 that says so, and the rest of the handler doesn't run.
- `routes` needs the database, so it is a parameter. `fn(request: Request) -> Response => ...` is a small function that passes it on to the handler.
- The `?` in the SQL are filled in by `bind_string`, counted from 1. Never put what a client sent into the text of the SQL.
- `step` runs the query and says whether there is a row. The columns are counted from 0. `finalize` ends the query.
- The database gets `hash_password(...)`, and never the password itself.
- `with_session` remembers the account in a signed cookie. The client can read it, but can't change it.
- `limit` allows five tries to sign in, and then one every 12 seconds.

## 3. Put the site together

Create `src/site.xen`. It has the tables and says where each controller is:

```xenith src/site.xen
grab { router, logger, sessions, Router } from "luxid";
grab { routes as accounts } from "controllers/accounts";
grab { execute } from "std::db";

export function make_tables(database: i64) -> null {
    execute(database, "create table if not exists accounts (id integer primary key, email text not null unique, password text not null)");
    execute(database, "create table if not exists todos (id integer primary key, account_id integer not null, title text not null, done integer not null default 0)");
}

export function site(database: i64, secret: string) -> Router {
    return router()
        .nest("/accounts", accounts(database))
        .layer(sessions(secret, {}))
        .layer(logger);
}
```

`export` lets other files use a function. `nest` puts all routes of a controller below `/accounts`.

Now replace `src/main.xen`, which starts it:

```xenith src/main.xen
grab { listen } from "luxid";
grab { site, make_tables } from "site";
grab { open } from "std::db";
grab { get as variable } from "std::env";

function main() -> i32 {
    let secret = variable("SESSION_SECRET")[0];
    let server = listen("127.0.0.1:8080", {});
    let database = open("todos.db");
    make_tables(database);

    server.serve(site(database, secret));
    return 0;
}
```

The secret signs the cookies. It comes from the environment, so that it isn't in your code. Make one and start the server:

```sh
export SESSION_SECRET=$(openssl rand -hex 32)
xenith run
```

In a second terminal, make an account. `-c` saves the cookie in a file:

```sh
curl -i -c cookies.txt http://127.0.0.1:8080/accounts \
  -d '{"email": "ama@example.com", "password": "a long password"}'
```

You get a **201** and `{"id":1,"email":"ama@example.com"}`.

**Try it:** Send a password with four characters, and then a body without an email. Which of the two answers did you write yourself?

<details>
<summary>Answer</summary>

`the password needs 12 characters` is from your handler. `email is missing` is from `read_json`, because the body doesn't fit `Credentials`.

</details>

## 4. List and create todos

Create `src/controllers/todos.xen`:

```xenith src/controllers/todos.xen
grab { get, post, patch, delete, json, empty, fail, Route, Request, Response } from "luxid";
grab { prepare, bind_i64, bind_string, bind_bool, step, column_i64, column_string, finalize } from "std::db";
grab { parse_i64 } from "std::text";

struct Todo {
    id: i64,
    title: string,
    done: bool
}

struct NewTodo {
    title: string
}

export function routes(database: i64) -> list<Route> {
    return [
        get("/", fn(request: Request) -> Response => index(database, request)),
        post("/", fn(request: Request) -> Response => create(database, request))
    ];
}

# A middleware for those who have signed in.
export function signed_in(request: Request) -> Response {
    let account = request.session("account", "");
    if (account == "") return fail(401, "sign in first");

    return request.with_value("account", account).next();
}

function number(value: string) -> i64 {
    return match parse_i64(value) {
        Some(found) => found
        None => 0i64
    };
}

# The todo in the row that a query is at.
function read_todo(query: i64) -> Todo {
    return Todo {
        id: column_i64(query, 0),
        title: column_string(query, 1),
        done: column_i64(query, 2) == 1
    };
}

function index(database: i64, request: Request) -> Response {
    let query = prepare(database, "select id, title, done from todos where account_id = ? order by id");
    bind_i64(query, 1, number(request.value("account")));

    let mut todos: list<Todo> = [];
    while (step(query)) todos = append(todos, read_todo(query));
    finalize(query);

    return json(todos);
}

function create(database: i64, request: Request) -> Response {
    let input = request.read_json<NewTodo>();
    if (input.title == "") return fail(422, "a todo needs a title");

    let query = prepare(database, "insert into todos (account_id, title) values (?, ?) returning id, title, done");
    bind_i64(query, 1, number(request.value("account")));
    bind_string(query, 2, input.title);
    step(query);
    let todo = read_todo(query);
    finalize(query);

    return json(todo).with_status(201);
}
```

- `signed_in` is a middleware. It either answers 401 itself, or puts the account in the request and goes on with `next()`.
- Texts in a session and in a path are strings. `parse_i64` makes a number of one. It gives an `Option`, which is `Some(number)` or `None`, and `match` handles both.
- `let mut` is a variable that can change. `while (step(query))` goes on for as long as there are rows.
- The first two lines already name what the next step needs.

**Pause and predict:** What would happen if a client sent `{"title": "Buy milk", "account_id": 2}`?

<details>
<summary>Answer</summary>

The todo belongs to the account that is signed in. `NewTodo` has only a title, and the account comes from the session, never from the body.

</details>

Now give the controller a place. Replace `src/site.xen`:

```xenith src/site.xen
grab { router, logger, sessions, Router } from "luxid";
grab { routes as accounts } from "controllers/accounts";
grab { routes as todos, signed_in } from "controllers/todos";
grab { execute } from "std::db";

export function make_tables(database: i64) -> null {
    execute(database, "create table if not exists accounts (id integer primary key, email text not null unique, password text not null)");
    execute(database, "create table if not exists todos (id integer primary key, account_id integer not null, title text not null, done integer not null default 0)");
}

export function site(database: i64, secret: string) -> Router {
    return router()
        .nest("/accounts", accounts(database))
        .nest("/todos", todos(database).all_with(signed_in))
        .layer(sessions(secret, {}))
        .layer(logger);
}
```

`all_with(signed_in)` puts the middleware around every route of the controller. Stop the server with Ctrl-C, start it again with `xenith run`, and send the cookie along with `-b`:

```sh
curl -b cookies.txt http://127.0.0.1:8080/todos -d '{"title": "Buy milk"}'
curl -b cookies.txt http://127.0.0.1:8080/todos
curl http://127.0.0.1:8080/todos
```

The first makes a todo, the second lists it, and the third has no cookie and gets `{"error":"sign in first"}`.

## 5. Read, change and delete one todo

In `src/controllers/todos.xen`, replace the `routes` function:

```xenith src/controllers/todos.xen replace:routes
export function routes(database: i64) -> list<Route> {
    return [
        get("/", fn(request: Request) -> Response => index(database, request)),
        post("/", fn(request: Request) -> Response => create(database, request)),
        get("/:id", fn(request: Request) -> Response => show(database, request)),
        patch("/:id", fn(request: Request) -> Response => change(database, request)),
        delete("/:id", fn(request: Request) -> Response => remove(database, request))
    ];
}
```

Then add this at the end of the file:

```xenith src/controllers/todos.xen add
struct Change {
    title: Option<string>,
    done: Option<bool>
}

# The todo that the path names, if it belongs to who is asking.
function find_todo(database: i64, request: Request) -> Option<Todo> {
    let query = prepare(database, "select id, title, done from todos where id = ? and account_id = ?");
    bind_i64(query, 1, number(request.param("id")));
    bind_i64(query, 2, number(request.value("account")));

    if (!step(query)) {
        finalize(query);
        return None;
    }

    let todo = read_todo(query);
    finalize(query);

    return Some(todo);
}

function missing() -> Response {
    return fail(404, "there is no such todo");
}

function show(database: i64, request: Request) -> Response {
    return match find_todo(database, request) {
        Some(todo) => json<Todo>(todo)
        None => missing()
    };
}

function change(database: i64, request: Request) -> Response {
    let input = request.read_json<Change>();

    return match find_todo(database, request) {
        Some(todo) => save(database, todo, input)
        None => missing()
    };
}

# What the client left out stays as it was.
function save(database: i64, todo: Todo, input: Change) -> Response {
    let title = match input.title {
        Some(new_title) => new_title
        None => todo.title
    };
    let done = match input.done {
        Some(new_done) => new_done
        None => todo.done
    };
    if (title == "") return fail(422, "a todo needs a title");

    let query = prepare(database, "update todos set title = ?, done = ? where id = ? returning id, title, done");
    bind_string(query, 1, title);
    bind_bool(query, 2, done);
    bind_i64(query, 3, todo.id);
    step(query);
    let saved = read_todo(query);
    finalize(query);

    return json(saved);
}

function remove(database: i64, request: Request) -> Response {
    let query = prepare(database, "delete from todos where id = ? and account_id = ?");
    bind_i64(query, 1, number(request.param("id")));
    bind_i64(query, 2, number(request.value("account")));
    step(query);
    finalize(query);

    return empty(204);
}
```

A field with the type `Option` may be missing in the JSON, so a client can send only what changes. In a `match`, `json` can't work out by itself what it gets, so `json<Todo>` says it.

Start the server again and try it:

```sh
curl -b cookies.txt -X PATCH http://127.0.0.1:8080/todos/1 -d '{"done": true}'
curl -i -b cookies.txt -X DELETE http://127.0.0.1:8080/todos/1
curl -i -b cookies.txt http://127.0.0.1:8080/todos/1
```

**Check your understanding:** Someone else asks for a todo of yours. Why is the answer 404 and not 403?

<details>
<summary>Answer</summary>

`find_todo` looks for the todo and its owner in one query, so a todo of someone else is the same as one that doesn't exist. A 403 would tell them that it does.

</details>

## 6. Test it

A site can answer a request without a server, so tests need no port. They are a small project of their own, inside the first one:

```sh
mkdir -p tests/src
```

Create `tests/xenith.toml`. It uses your project as a library:

```toml tests/xenith.toml
[package]
name = "todo_tests"
version = "0.1.0"
edition = "2028"

[dependencies]
luxid = { path = "~/luxid" }
todo_api = { path = ".." }
```

Create `tests/src/main.xen`:

```xenith tests/src/main.xen
grab { test_request, body_text, Response, Router } from "luxid";
grab { site, make_tables } from "todo_api/site";
grab { open } from "std::db";
grab { split } from "std::text";

function check(what: string, found: string, expected: string) -> null {
    if (found != expected) panic("{what}: found {found}, expected {expected}");
}

# The status and the body of an answer in one text.
function show(response: Response) -> string {
    return "{response.status} {body_text(response)}";
}

# Makes an account, and gives the cookie that a browser would send back.
function sign_up(app: Router, email: string) -> string {
    let body = "{{\"email\": \"{email}\", \"password\": \"a long password\"}}";
    let response = app.handle(test_request("POST", "/accounts", body));
    check("an account", "{response.status}", "201");

    for (header in response.headers) {
        if (header[0] == "Set-Cookie") return split(header[1], ";")[0];
    }

    return "";
}

function ask(app: Router, cookie: string, method: string, path: string, body: string) -> string {
    return show(app.handle(test_request(method, path, body).with_header("Cookie", cookie)));
}

function main() -> i32 {
    let database = open(":memory:");
    make_tables(database);
    let app = site(database, "a secret that is only for the tests");

    let ama = sign_up(app, "ama@example.com");
    let kofi = sign_up(app, "kofi@example.com");

    check("a visitor", ask(app, "", "GET", "/todos", ""), "401 {{\"error\":\"sign in first\"}}");
    check("a new todo", ask(app, ama, "POST", "/todos", "{{\"title\": \"Buy milk\"}}"), "201 {{\"id\":1,\"title\":\"Buy milk\",\"done\":false}}");
    check("one that is done", ask(app, ama, "PATCH", "/todos/1", "{{\"done\": true}}"), "200 {{\"id\":1,\"title\":\"Buy milk\",\"done\":true}}");

    check("a list of someone else", ask(app, kofi, "GET", "/todos", ""), "200 []");
    check("a todo of someone else", ask(app, kofi, "GET", "/todos/1", ""), "404 {{\"error\":\"there is no such todo\"}}");
    ask(app, kofi, "DELETE", "/todos/1", "");
    check("it is still there", ask(app, ama, "GET", "/todos/1", ""), "200 {{\"id\":1,\"title\":\"Buy milk\",\"done\":true}}");

    echo("all tests passed");
    return 0;
}
```

- `:memory:` is a database that is gone when the program ends, so every run starts empty.
- `{name}` in a string puts a value in. For a brace of its own, write it twice: `{{`.

Run them:

```sh
cd tests
xenith run
```

You see `all tests passed`. To check that the tests notice a mistake, remove `and account_id = ?` and its `bind_i64` line from `find_todo`, and run them again.

## Where to go next

- [Forms and uploads](/docs/forms), for a site with pages of its own.
- [Calls from other sites](/docs/cors), so that a page on another address can use your API.
- [WebSockets](/docs/websockets), to show changes as they happen.
- [Options](/docs/configuration), for HTTPS and more processor cores.
