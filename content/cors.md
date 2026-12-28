# Calls from other sites

A page on `https://app.example.com` can only use an API on another address if that allows it.
`cors` does:

```xenith
let site = router()
    .nest("/api", api())
    .layer(cors({ origins: ["https://app.example.com", "http://localhost:3000"] }))
    .layer(logger);
```

Make it the first `layer`, before any that asks for a sign-in. Browsers first send a question
without cookies or a token, and `cors` answers that. For the same reason it doesn't work with
`with` or `all_with`.

| Option | Default | |
|---|---|---|
| `origins` | | the sites that may, written like `https://example.com`, or `["*"]` for all |
| `credentials` | `false` | whether they may send cookies; not with `*` |
| `methods` | the usual ones | what they may do |
| `headers` | `Content-Type`, `Authorization` | the headers they may send |
| `exposed` | none | more headers of an answer that they may read |
| `max_age` | 600 | seconds for which browsers remember this |

- `credentials` also needs `fetch(address, { credentials: "include" })` on the page.
- Cookies are only sent within one site, as from `app.example.com` to `api.example.com`,
  because they are `SameSite=Lax`. From a site with another domain, use a token.
- This is a rule for browsers and doesn't protect an API. Other programs can call it anyway.
