# Files

```xenith
.nest("/assets", files("public", {}))
```

This answers `/assets/site.css` with `public/site.css`. Browsers keep files, and ask each time
whether they changed. With `{ max_age: 3600 }` they don't ask for an hour. `file("page.html")` is one file as a response.

- Nothing outside the folder can be asked for, and neither can names that start with a dot.
  Links in the folder are followed.
- A folder isn't listed, and has no `index.html` by itself.
- Large files are read and sent in pieces. Browsers can ask for a part of a file, as when
  someone jumps in a video.
