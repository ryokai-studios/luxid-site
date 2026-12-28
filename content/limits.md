# Limits on requests

```xenith
post("/sign-in", sign_in).with(limit({ requests: 5, seconds: 60 }))
```

Each address can ask five times at once, and after that once every 12 seconds. More get a 429
with `Retry-After`.

- Behind a proxy such as nginx, every request comes from the proxy. Say how many you have with
  `proxies: 1`, and the address comes from `X-Forwarded-For`. Without a proxy leave it out,
  because anyone can send that header.
- `limit_by(options, fn(request: Request) -> string => ...)` counts by something else, such as
  the user. An empty text has no limit.
- All workers count together, also after one of them has crashed. Counting starts again when the
  program does, and each computer counts by itself.
- Make limits where you make the routes, and not in a handler, so that each worker has the same.
