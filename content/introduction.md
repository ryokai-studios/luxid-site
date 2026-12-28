# Start here

Luxid is a web framework for [Xenith](https://github.com/jhayonline/xenith), a strictly typed language that compiles to native code. You write functions that take a request and return a response. Luxid does the rest: it reads HTTP, finds the right function, and sends the answer. It works for JSON APIs and for whole sites.

You can follow the first lessons with a terminal and a text editor. The database is SQLite, a single file that your program creates.

## Choose your first step

1. [Install Luxid](/docs/installation). Set up Xenith and get a copy of the framework.
2. [Make your first request](/docs/first-app). Write a small server and see a real response in your terminal.
3. [Build a Todo API](/docs/project-todo). Work through accounts, a database, validation, ownership, and tests.

## Three ideas to know

| Idea | What it is |
| --- | --- |
| Handler | A function from a `Request` to a `Response`. Every page and every API call is one. |
| Controller | A file with a `routes` function, which returns the routes of one part of your site. |
| Middleware | A handler that runs around others, for example to check who is signed in. |

## Follow a request through the files

This is how the files of the [Todo tutorial](/docs/project-todo) work together when someone asks for `GET /todos`:

| Open this file | What happens there |
| --- | --- |
| `src/main.xen` | The server starts and opens the database |
| `src/site.xen` | `/todos` is given to the todos controller |
| `src/controllers/todos.xen` | A route picks the handler, which reads the database and answers with JSON |
| `tests/src/main.xen` | The same requests are made without a server, to check the answers |

Nothing is registered behind your back. Every step is a function call that you can read.

## The compiler helps

The shape of the data you accept is a `struct`. When a client sends JSON that doesn't fit, it gets an answer that says what is wrong, without any code of yours. Mistakes in your own code, such as a wrong type or a misspelled function, are found before the program runs.

Luxid was a framework in Lua until December 2026. The code of its last version is in the [0.1.0 Preview 2 release](https://github.com/ryokai-studios/luxid/releases/tag/v0.1.0-preview.2).
