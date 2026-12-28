# Sessions and cookies

A session remembers who is there. Put its middleware around the site, with a secret of at least
32 characters that isn't in your code:

```xenith
let secret = variable("SESSION_SECRET")[0];    # `get` of `std::env`

let site = router()
    .add(get("/", home))
    .layer(sessions(secret, {}));
```

Handlers read it from the request, and change it on the response:

```xenith
redirect("/").with_session("user", "7")
request.session("user", "")
redirect("/").without_session()
```

- Everything is in a signed cookie. It works with several `workers` and after a restart, and
  nobody can change it. **Visitors can read their own**, so don't put secrets there.
- It holds about 2 KB. More than fits in a cookie is an error.
- It lasts 14 days, or `max_age` seconds, and starts again when it is used in its second half.
- `without_session` ends it in that browser. A copy that someone took works until it is too
  old. Only a new secret ends all sessions.
- Other options are `name`, the name of the cookie, and `secure`.

[`examples/accounts`](https://github.com/ryokai-studios/luxid/tree/main/examples/accounts) has a whole site with accounts, and passwords from
`std::crypto`. Start it with `SESSION_SECRET=$(openssl rand -hex 32) xenith run`.

## Cookies

```xenith
return html(page)
    .with_cookie("theme", "dark", { max_age: 31536000 })
    .without_cookie("banner");
```

| Option | Default | |
|---|---|---|
| `max_age` | 0 | seconds to keep it; 0 is until the browser closes |
| `path` | `"/"` | the part of the site that gets it |
| `secure` | `true` | only sent over HTTPS |
| `http_only` | `true` | scripts on the page can't read it |
| `same_site` | `SameSite::Lax` | `Strict`, `Lax` or `None`: whether requests from other sites have it |

Chrome takes `secure` cookies from `localhost` and `127.0.0.1` without HTTPS. Safari doesn't, so
use `secure: false` there while you develop. A cookie with another `path` needs
`forget_cookie(name, options)` with the same options, instead of `without_cookie`.
