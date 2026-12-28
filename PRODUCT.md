# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The main users are developers learning to build a JSON API or a site with Luxid. Nearly all are new to Xenith, and some are new to backend work. They arrive needing a path from an empty directory to a working, authenticated API, and the tutorial explains each piece of Xenith when it is used.

The second audience is backend developers who already know a framework such as Express, Axum or Laravel. They come to judge whether Luxid fits and then need the reference chapters (routes, sessions, limits, WebSockets, options) quickly. When the two audiences conflict, learners come first, but reference material must stay fast to find.

## Product Purpose

luxid-site is the documentation and marketing site for Luxid, a web framework for Xenith. It explains what Luxid is, gets people installed, and teaches them through a first request and a Todo API tutorial. Reference chapters cover each framework area.

Success means a reader can go from installation to a working API with sign-in, validation, ownership checks and request tests, and can then find what a framework call does without guessing.

## Positioning

Luxid offers two things together, with equal weight:

- **Checked before it runs.** Xenith is strictly typed and compiles to native code. The shape of a request is a struct, and what doesn't fit is refused with a clear answer. Sessions, cookies, uploads, limits, CORS, streaming and WebSockets are included.
- **Code a learner can trace.** A request can be followed from the router in `src/site.xen` to a controller, a handler and a response. Handlers and middleware are plain functions.

## Operating Context

- Readers work with a terminal, a text editor and a local SQLite database that their program creates. Lessons alternate between reading, running `xenith` commands and sending `curl` requests to `127.0.0.1:8080`.
- The site is a Vite + React static build. Guides are Markdown files in `content/`, and their order and sidebar labels are set in `src/guides.ts`. Reference chapters are synced from the README of the sibling `../luxid` checkout with `npm run docs:sync`, so they are edited there first.
- The site runs on port 5173 so example APIs can use port 8080.

## Capabilities and Constraints

- Pages: homepage, About, docs reader with sidebar groups, chapter search, a Markdown download for each chapter, and light/dark themes.
- Code samples are Xenith and shell, highlighted with highlight.js. The Xenith grammar is in `src/xenith.ts`.
- Data is stored in SQLite with Xenith's `std::db`. There is no ORM, no migrations and no HTML templating. Don't promise them.
- Undecided: whether the site should describe Luxid as production-ready. Don't assert it until this is decided.

## Brand Commitments

- Name: Luxid.
- Mark: the lion, `public/lion5.svg` in light mode and `public/lion7.svg` in dark mode, used in the header and as the favicon. Keep it.
- Maker: the site credits Ryokai Studios in the footer.
- Voice in the current docs: second person, plain and instructional. Docs say "we" while building and explain each step before relying on it.

## Evidence on Hand

- A complete tutorial, with tests: `content/project-todo.md`.
- Example projects in the framework's `examples` folder.
- Framework source in the sibling `../luxid` checkout (`https://github.com/ryokai-studios/luxid`).
- No testimonials, adoption figures, benchmarks or customer logos exist. Future work must not invent them.

## Product Principles

1. Teach before relying: explain each piece of Xenith and each framework call in the step that uses it.
2. Keep the request path traceable, so a reader can always say which file handles what.
3. Learners first, with reference still within reach. The tutorial carries beginners, and reference chapters stay fast to scan.
4. Every claim is checkable against the framework source or a runnable example.
