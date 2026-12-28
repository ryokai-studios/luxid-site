# Troubleshooting

## The project doesn't build

| Message | What to do |
| --- | --- |
| `cannot find imported module luxid` | Add `luxid` below `[dependencies]` in `xenith.toml`. Tests are a project of their own and need it too. |
| `dependency luxid points to …, which is not a Xenith package` | The path is wrong. It has to be the folder that has Luxid's `xenith.toml` in it. |
| `invalid package name` | Use lowercase letters, digits and underscores. |
| `no C compiler found` | Run `xenith doctor`, which says what to install. |

## The server doesn't start

| Message | What to do |
| --- | --- |
| `unable to bind TCP listener` | Another program uses the port, perhaps your server in another terminal. `lsof -i :8080` shows which one. |
| `the secret for sessions needs at least 32 characters` | Set `SESSION_SECRET` in the same terminal: `export SESSION_SECRET=$(openssl rand -hex 32)`. |

## A request gets an unexpected answer

| Status | Why |
| --- | --- |
| 401 or 403 | From your own code or middleware. |
| 404 | No route fits. Compare the path with the `nest` that the route is in. |
| 413 | The body is larger than `body_limit` in the [options](/docs/configuration). |
| 415 | The body isn't of the kind the handler reads, such as JSON for `read_form`. |
| 422 | The body doesn't fit the struct. The answer says which field, and why. |
| 429 | A [limit](/docs/limits). `Retry-After` says how many seconds to wait. |
| 500 | An error in the handler. The message is in the terminal of the server. |

## Nobody stays signed in

- Cookies are `Secure`. Browsers send them over HTTPS only, and Chrome also to `localhost`. For Safari on your own computer, use `sessions(secret, { secure: false })`, and only there.
- A new `SESSION_SECRET` ends all sessions. Keep the same one between restarts.
- `the site has no sessions` in the log means that `.layer(sessions(secret, {}))` is missing.

## A page can't call the API

If the browser's console speaks of CORS, the page is on another address than the API. [Calls from other sites](/docs/cors) shows how to allow it.

## Ask for help

Open an issue at [github.com/ryokai-studios/luxid](https://github.com/ryokai-studios/luxid/issues) with the message, the output of `xenith --version`, and a small program that shows the problem.
