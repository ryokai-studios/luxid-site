# Async handlers

A handler can be an `async function`. Calls without `await` run at the same time, so this page
takes as long as the slower of the two:

```xenith
async function dashboard(request: Request) -> Response {
    let user = load_user(7);
    let posts = load_posts(7);

    return json(Dashboard {
        user: await user,
        posts: await posts
    });
}
```

Every request has a task of its own, so an ordinary handler that waits doesn't hold up others
either. It can also start an `async` function without waiting for it, such as
`send_welcome(user);`. The client gets the answer first, and an error goes to the log.
