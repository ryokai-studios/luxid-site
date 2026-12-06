# Make your first request

Once `luxid --version` works, open a terminal where you keep projects. This exercise uses a separate app called `first-api` so you can start the longer Todo tutorial in a fresh directory.

## Create the app

```sh
luxid new first-api
cd first-api
luxid doctor
```

Run the remaining app commands from this directory. Doctor checks your runtime and database configuration. A message about a missing SQLite file is expected before the first database operation.

## Add one endpoint

```sh
luxid gen controller todos
luxid routes
```

Look for `GET /todos`. Open `src/controllers/todos.lua` and find the `index` action. Its query asks for up to 50 records ordered by ID. The generator also wrote a model, a test, and a migration, and registered the controller in `src/application.lua`.

## Create the table and run the app

```sh
luxid migrate
luxid test
luxid dev
```

The first command applies the migration to your development database. The second runs the generated test using a disposable database. Leave the server running and open another terminal.

```sh
curl -i http://127.0.0.1:8080/todos
```

Look for HTTP **200** and the JSON body `[]`. The brackets mean your route returned a list with zero records. If you get a 404, compare the URL with the output of `luxid routes`. If the port is busy, start with `luxid dev --port 8081` and change the port in the request too.

## Change what the client sees

In `src/controllers/todos.lua`, temporarily replace the body of `controller.index(context)` with this line:

```lua
return context:json({ message = "Hello from Luxid" })
```

Save and repeat the curl request after the server reloads. You should see `{"message":"Hello from Luxid"}`. Restore the original body before running the generated test again. Press Ctrl-C in the server terminal when you finish.

Ready to store real data? [Build a Todo API](/docs/project-todo) adds fields, writes, and sign-in.
