# Configure environment variables

Luxid creates `.env` from `.env.example` and reads it from the app root before loading the application.

Use one `KEY=value` per line, with one assignment per key. Blank lines and lines beginning with `#` are ignored. Values may be unquoted, single-quoted, or double-quoted; double quotes support `\\`, `\"`, `\n`, `\r`, and `\t`. In unquoted values, whitespace followed by `#` starts a comment. Luxid does not expand `$VARIABLE` references or execute shell syntax. Variables already exported in the shell take precedence over `.env` values. `.env` is ignored by Git; commit `.env.example` and keep credentials in `.env` or your deployment environment.

Use `LUXID_ENV=development` locally and set `LUXID_ENV=production` in deployment. Database settings use `LUXID_DATABASE` and `LUXID_SQLITE_PATH` for SQLite, `PGDATABASE`, `PGHOST`, `PGPORT`, `PGUSER`, and `PGPASSWORD` for PostgreSQL, or `MYSQLDATABASE`, `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, and `MYSQLPASSWORD` for MySQL. Set `LUXID_CACHE_DRIVER=memory` to use process-local caching or `shared` to require the OpenResty shared dictionary. Variables in `.env` are passed into OpenResty, including app-specific settings.

Run `luxid doctor` to check the local runtime and database configuration. Then run `luxid test`, `luxid migrate`, and `luxid dev`. Doctor leaves a missing SQLite database file untouched. After applying the migrations, `curl -i http://127.0.0.1:8080/projects` returns HTTP 200 and `[]`.
