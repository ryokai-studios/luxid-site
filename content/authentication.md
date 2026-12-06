# Add accounts to a fresh app

From the generated app directory, run `luxid gen auth`. It creates editable files under `src/models/`, `src/controllers/`, and `src/tests/` and a migration in the configured migration directory. The migration creates the users, credentials, and bearer-token tables. The bundled issues example already owns those tables.

The generator mounts the auth controller at `/` in `src/application.lua`:

```lua
app:mount("/", require("src.controllers.auth").route())
```

With the default SQLite configuration, apply the migration, create an account, and start the app:

```sh
luxid migrate
luxid user create sam@example.test "Sam"
luxid test
luxid dev
```

To use PostgreSQL instead, set `LUXID_DATABASE=postgres` in `.env` and configure `PGDATABASE`, `PGHOST`, `PGPORT`, and `PGUSER`. Set `PGPASSWORD` only if your server requires it.

For MySQL, set `LUXID_DATABASE=mysql` in `.env` and configure `MYSQLDATABASE`, `MYSQLHOST`, `MYSQLPORT`, and `MYSQLUSER`. Set `MYSQLPASSWORD` when required. OpenResty provides the nonblocking request driver. Install `luasql-mysql` for command-line migrations and `luxid test`:

```sh
luarocks install luasql-mysql
```

The MySQL user needs permission to create and drop databases if you use `luxid test`, which makes a disposable database for the suite. MySQL schema changes may commit individually because MySQL implicitly commits many DDL statements.

Password sign-in uses libsodium. The account commands prompt with terminal echo disabled and also accept a single password line on stdin. Use `luxid user reset-password sam@example.test` for a trusted operator reset. Duplicate email addresses fail atomically, including when the email differs only in case.

| Endpoint | Behavior |
| --- | --- |
| `POST /tokens` | Send `email` and `password` for a bearer token and its Unix expiry time. |
| `GET /me` | Returns the authenticated user’s ID and name. |
| `PATCH /me/password` | Send a bearer token, `current_password`, and the new `password`. Success returns 204 and revokes all of the user’s tokens. |
| `DELETE /tokens/current` | Revokes the bearer token used for the request. |

## Authorize actions on a record

Create `src/policies/todos.lua` to add rules for the model in `src/models/todos.lua`. Luxid pairs the files by name at startup.

```lua
return {
    edit = function(user, todo)
        return user.id == todo.user_id
    end,
}
```

Call `context:authorize("edit", todo)` in the controller before updating the record. Luxid passes the authenticated user and record to the rule. A missing user, policy, or rule returns `403 Forbidden`, as does any rule result other than `true`. An explicit `app:policy(model, rules)` registration takes precedence over the matching file.
