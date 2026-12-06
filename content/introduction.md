# Start here

Luxid lets you write a JSON API in Lua. A client sends an HTTP request, such as `GET /todos`, and your Lua code decides which data to send back. You can follow the first lesson with a terminal, a text editor, and a local SQLite database that Luxid creates for you.

## Choose your first step

1. [Install Luxid](/docs/installation). Set up the runtime and check that the CLI prints its version.
2. [Make your first request](/docs/first-app). Generate a controller, apply a migration, and see a real response in your terminal.
3. [Build a Todo API](/docs/project-todo). Start a fresh project and work through sign-in, validation, ownership, and request tests.

## Follow a request through the files

When you request `GET /todos`, the mount in `src/application.lua` points Luxid to the todos controller. Its `route()` function chooses the action for that HTTP method and path. The action receives a `context` containing the request, asks a model for records, and uses the context to return JSON.

| Open this file | When you want to… |
| --- | --- |
| `src/controllers/todos.lua` | Choose a route, handle a request, or change the response |
| `src/models/todos.lua` | Describe the fields on a Todo record |
| `src/migrations/` | Create a table or change its columns |
| `src/tests/todos.lua` | Check what a client receives |

A model describes the data your Lua code works with. A migration changes the database that stores it. Luxid keeps those decisions explicit so you can review a schema change before applying it.
