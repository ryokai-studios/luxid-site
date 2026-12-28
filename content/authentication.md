# Accounts and passwords

Luxid has the parts for accounts: signed [sessions](/docs/sessions), limits, and middleware. Passwords come from Xenith's `std::crypto`. You put them together, so you can see everything that happens. The [Todo tutorial](/docs/project-todo) does it for a JSON API, and [`examples/accounts`](https://github.com/ryokai-studios/luxid/tree/main/examples/accounts) for a site with forms.

## Store a hash, not the password

```xenith
grab { hash_password, check_password } from "std::crypto";

let hash = hash_password(form.password);
let right = check_password(form.password, hash);
```

Store the hash in the database. It is slow to calculate on purpose, and takes 32 MB of memory for a moment, so that guessing is expensive.

When there is no account with that email, still call `check_password` with an empty hash. It takes as long and is never right, so nobody can find out which emails have an account by measuring the time.

## Sign in

```xenith
function welcome(id: i64) -> Response {
    return redirect("/")
        .without_session()
        .with_session("user", "{id}");
}
```

`without_session` first ends the session that was there. Put a limit on the route, because of the guessing:

```xenith
post("/sign-in", sign_in).with(limit({ requests: 5, seconds: 60 }))
```

## Let only some in

```xenith
function signed_in(request: Request) -> Response {
    let user = request.session("user", "");
    if (user == "") return fail(401, "sign in first");

    return request.with_value("user", user).next();
}
```

Put it around a whole controller with `.nest("/todos", todos(database).all_with(signed_in))`. The handlers read `request.value("user")`.

## Check who owns something

Being signed in isn't enough to read a record. Ask for the record and its owner in the same query:

```sql
select id, title from todos where id = ? and account_id = ?
```

Someone else then gets the same 404 as for a record that doesn't exist. Take the account from the session, never from the body or the path.
