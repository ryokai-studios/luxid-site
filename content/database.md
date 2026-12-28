# Store data in SQLite

Luxid has no database layer of its own. Xenith's standard module `std::db` works with SQLite, a database in one file, and you write the SQL. The [Todo tutorial](/docs/project-todo) uses it for a whole API.

## Open it

```xenith
grab { open, execute } from "std::db";

let server = listen("127.0.0.1:8080", {});
let database = open("notes.db");
execute(database, "create table if not exists notes (id integer primary key, title text not null)");
```

`open` makes the file if there is none. Open it after `listen`, so that each [worker](/docs/configuration) has its own connection. Give the connection to the `routes` function of each controller that needs it.

## Write

```xenith
function add_note(database: i64, title: string) -> i64 {
    let query = prepare(database, "insert into notes (title) values (?) returning id");
    bind_string(query, 1, title);
    step(query);
    let id = column_i64(query, 0);
    finalize(query);

    return id;
}
```

Put a `?` where a value goes and fill it in with a `bind_` function. **Never put a value from a request into the text of the SQL**, because then a client could write SQL of its own.

## Read

```xenith
function all_notes(database: i64) -> list<Note> {
    let query = prepare(database, "select id, title from notes order by id");
    let mut notes: list<Note> = [];

    while (step(query)) {
        notes = append(notes, Note {
            id: column_i64(query, 0),
            title: column_string(query, 1)
        });
    }
    finalize(query);

    return notes;
}
```

| Function | |
| --- | --- |
| `prepare(database, sql)` | gets a query ready |
| `bind_i64`, `bind_string`, `bind_bool`, `bind_float`, `bind_null` | fill in a `?`, counted from **1** |
| `step(query)` | goes to the next row, and is false when there are no more |
| `column_i64`, `column_string`, `column_float`, `column_is_null` | read a column of the row, counted from **0** |
| `reset(query)` | lets you run it again |
| `finalize(query)` | ends it; do this for every query |

A bool is stored as 0 or 1, so read it with `column_i64(query, 2) == 1`.

## Change the tables later

`create table if not exists` leaves a table alone that is there already, so it doesn't add new columns. Add them with a statement of its own, and make a copy of the file first:

```sh
cp notes.db notes-backup.db
sqlite3 notes.db "alter table notes add column color text not null default ''"
```

## When something goes wrong

An error in the database stops the handler, and Luxid answers 500. The message goes to the log and not to the client. To allow something that may be there already, let SQL do it with `on conflict do nothing`.
