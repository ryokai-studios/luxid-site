# Forms and uploads

`read_form` makes a struct from a form in the same way:

```xenith
struct SignUp {
    name: string,
    age: i32,
    email: Option<string>,
    newsletter: bool = false,
    topics: list<string> = []
}

function sign_up(request: Request) -> Response {
    let form: SignUp = request.read_form();

    return redirect("/welcome");
}
```

- What doesn't fit is a 422, such as `age: expected a whole number, found "abc"`.
- Browsers leave out a box that isn't ticked, so give a `bool` the default `false`.
- A `list` gets every value with its name, as from several boxes. An empty field is `None` for
  an `Option`.
- A body of another kind is a 415.

## Files in forms

With `<form method="post" enctype="multipart/form-data">`, a form can bring files:

```xenith
function add_photo(request: Request) -> Response {
    let form: NewPhoto = request.read_form();
    let photo = request.upload("photo");
    let name = photo.save_in("photos");

    return redirect("/photos/" + name);
}
```

- An `Upload` has a `name`, a `kind` such as `image/png`, and `data`. The name and the kind are
  what the client says, so don't trust them.
- `save_in` writes the file under a new name that nobody can guess, and gives you that name. It
  keeps an ending such as `.png`, but not one that browsers would run, such as `.html` or `.svg`.
- Without a file, `upload` answers 422. `uploads("photos")` gives all of them as a list, which
  may be empty.
- A request may have 1 MB. For more, raise `body_limit` in the [options](/docs/configuration). The whole
  request is in memory while you handle it.
