# The `xenith` command

Luxid has no command of its own. You make, check and run a project with `xenith`:

| Command | What it does |
| --- | --- |
| `xenith new <name>` | Creates a project folder with `xenith.toml` and `src/main.xen` |
| `xenith check` | Checks the project for errors without building it |
| `xenith build` | Builds the program |
| `xenith run [args...]` | Builds and runs it |
| `xenith doctor` | Checks that this computer can build programs |
| `xenith --version` | Prints the version |

`check`, `build` and `run` work in the project that you are in, also from a folder inside it.

## While you develop

The program doesn't restart by itself when a file changes. Press Ctrl-C and use `xenith run` again. `xenith check` is the quickest way to see whether the code is right.

## Take it to a server

`xenith build` writes one program to `target/host/debug/<folder>`, and prints where. It is for the kind of computer that you build it on, so build on the same system as your server has. The files that it reads, such as a `public` folder, have to be in the folder where you start it.

On the server, stop it with `SIGTERM`, as systemd and Docker do. It [finishes the requests](/docs/configuration#stopping) it has. For HTTPS, give it a `certificate` and a `key`, or put a proxy such as nginx in front.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success |
| 1 | The program has compile errors |
| 2 | A usage or project error, such as an unknown command or no `xenith.toml` |
| 3 | A problem with the tools, such as no C compiler |

After `xenith run` has started your program, the code is that of the program.
