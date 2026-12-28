# WebSockets

```xenith
function echo_back(request: Request) -> Response {
    return websocket(request, {}, fn(socket: Socket) -> null {
        while (socket.is_open()) {
            let answer = match socket.receive_text() {
                Some(text) => "you said " + text
                None => ""
            };

            # After the end, this does nothing.
            socket.send(answer);
        }
    });
}
```

- `receive_text()` waits for the next text, and gives `None` when the client is gone.
  `receive()` also takes bytes: it gives a `Message`, which is `Text` or `Binary`.
- `send` and `send_bytes` don't wait for the client, and any task can use them. A client that
  leaves more than 8 MB waiting is given up.
- The connection ends when the function returns, or with `close()`.
- Pages of other sites can't connect, unless you name them: `{ origins:
  ["https://app.example.com"] }`. A message may have 1 MB, or `message_limit`.
- Clients that are silent for `idle_ms` are asked whether they are still there.

## Rooms

A room sends to everyone in it, whichever worker they are connected to:

```xenith
function chat(room: Room, socket: Socket) -> null {
    room.join(socket);

    while (true) {
        let message = match socket.receive_text() {
            Some(text) => text
            None => ""
        };
        if (!socket.is_open()) return;

        room.send(message);
    }
}
```

- `room("chat")` makes one, after `listen`. The same name is the same room, in every worker.
- For rooms that come and go, such as one for each document, make `let all = rooms();` once,
  and then use `all.room_for(id)`.
- Everyone gets the messages in the same order, also those who send them.
- A socket leaves when it closes, or with `room.leave(socket)`.
- A room doesn't keep messages, and reaches the workers on one computer. A message can have
  almost 4 MB.

[`examples/live`](https://github.com/ryokai-studios/luxid/tree/main/examples/live) is a chat with two workers.
