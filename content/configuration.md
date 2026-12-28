# Options

`listen(address, { ... })` takes:

| Option | Default | |
|---|---|---|
| `workers` | 1 | processes that share the work, the limits and the rooms, for more processor cores |
| `certificate`, `key` | none | PEM files, for HTTPS |
| `body_limit` | 1048576 | the largest body, in bytes |
| `idle_ms` | 30000 | how long a client may be silent |
| `request_ms` | 60000 | how long a request may take to arrive |
| `stop_ms` | 10000 | how long requests may take when the server stops |

Open databases after `listen`, so that each worker has its own connection.

## Stopping

When someone presses Ctrl-C, or the system asks the program to stop (`SIGTERM`), the server
takes no new requests, finishes those that it has, says goodbye to WebSockets, and `serve`
returns. What comes after it in `main` can then clean up. Requests have `stop_ms` for this, and
asking a second time ends the program at once.

## Limits

- Requests are in memory as a whole, also uploads.
- There is no HTTP/2. Put a proxy in front if you need it.
- Each try to sign in takes 32 MB for a moment, so put a `limit` on it.
