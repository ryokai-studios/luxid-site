# Answers in pieces

`stream` sends each piece when it is written, so the client doesn't wait for all of it:

```xenith
function clock(request: Request) -> Response {
    return stream("text/event-stream", fn(out: Stream) -> null {
        while (out.is_open()) {
            out.write("data: {unix_seconds()}\n\n");
            sleep_millis(1000i64);
        }
    });
}
```

This one is for `new EventSource("/clock")` in a page.

- `is_open()` is false when the client has left or the server is stopping. Work without an end
  should ask it each time.
- `write_bytes` sends `bytes`. If you know the size, `sized_stream(kind, length, work)` lets
  browsers show progress.
- An error in the work cuts the answer off, so the client can tell that it isn't whole.
