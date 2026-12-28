# Install Luxid

Luxid needs Xenith 0.8.10 or newer, on macOS or Linux. It has no installer of its own: a project names the folder that Luxid is in, and the compiler builds it into your program.

## Install Xenith

With [Homebrew](https://brew.sh):

```sh
brew install jhayonline/xenith/xenith
```

Or from source, with [Rust](https://rustup.rs):

```sh
git clone https://github.com/jhayonline/xenith.git
cargo install --path xenith
```

Xenith uses the C compiler of your system, SQLite, and OpenSSL. On macOS, run `xcode-select --install` and `brew install openssl`. On Debian or Ubuntu, install `build-essential`, `libsqlite3-dev`, `libssl-dev` and `libcrypt-dev`.

Then check your computer:

```sh
xenith --version
xenith doctor
```

`xenith doctor` builds and runs a small program. If something is missing, it says how to fix it.

## Get Luxid

```sh
git clone https://github.com/ryokai-studios/luxid.git ~/luxid
```

You can keep it in another folder. These guides use `~/luxid`.

## Use it in a project

Name the folder in the `xenith.toml` of your project:

```toml
[dependencies]
luxid = { path = "~/luxid" }
```

A path can start with `~/`, be absolute, or be relative to that `xenith.toml`. Now `grab { ... } from "luxid"` works in every file of the project. [Make your first request](/docs/first-app) does this step by step.

## Update

```sh
brew upgrade jhayonline/xenith/xenith
git -C ~/luxid pull
```

Your project uses the new version the next time you build it. To stay on one version, check out a commit of Luxid, or keep a copy of it inside your project.
