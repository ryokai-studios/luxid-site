# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The main users are developers learning to build a JSON API with Luxid. Many are new to Lua, and some are new to backend work. They arrive needing a path from an empty directory to a working, authenticated API, and the tutorials explain each Lua construct before using it.

The second audience is backend developers who already know a framework such as Rails, Laravel or Express. They come to judge whether Luxid fits and then need the reference chapters (routing, models, migrations, CLI) quickly. When the two audiences conflict, learners come first, but reference material must stay fast to find.

## Product Purpose

luxid-site is the documentation and marketing site for Luxid, a backend framework for writing JSON APIs in Lua. It explains what Luxid is, gets people installed, and teaches them through a first request, a beginner Todo API tutorial and an advanced Ecommerce API tutorial. Reference chapters cover each framework area.

Success means a reader can go from installation to a working API with sign-in, validation, ownership checks and request tests, and can then find what a framework call does without guessing.

## Positioning

Luxid offers two things together, with equal weight:

- **Connected pieces in Lua.** It runs on OpenResty and LuaJIT, and authentication, migrations, validation, policies, request tests, caching, storage, mail and jobs come already connected.
- **Code a learner can trace.** A request can be followed from the mount in `src/application.lua` to a controller, a model and a JSON response. Schema changes are explicit migrations that can be reviewed before they are applied.

## Operating Context

- Readers work with a terminal, a text editor and a local SQLite database that Luxid creates. Lessons alternate between reading, running `luxid` commands and sending `curl` requests to `127.0.0.1:8080`.
- Tutorials link to reference apps on GitHub (`jhayonline/e-commerce-api`) with named checkpoint commits.
- The site is a Vite + React static build. Guides are Markdown files in `content/`, and their order and sidebar labels are set in `src/guides.ts`. Shared guides are synced from the sibling `../luxid` framework checkout with `npm run docs:sync`, so framework docs are edited at the source first.
- The site runs on port 5173 so example APIs can use port 8080.

## Capabilities and Constraints

- Pages: homepage, About, docs reader with sidebar groups, chapter search, a Markdown download for each chapter, and light/dark themes.
- Code samples are Lua and shell, highlighted with highlight.js.
- Luxid supports SQLite (the default), PostgreSQL and MySQL. Docs must stay accurate for all three where they claim support.
- Undecided: whether the site should describe Luxid as production-ready. Don't assert it until this is decided.

## Brand Commitments

- Name: Luxid.
- Mark: the lion, `public/lion5.svg` in light mode and `public/lion7.svg` in dark mode, used in the header and as the favicon. Keep it.
- Maker: the site credits Ryokai Studios in the footer.
- Voice in the current docs: second person, plain and instructional. Docs say "we" while building and explain each step before relying on it.

## Evidence on Hand

- Two complete tutorials with reference repositories and checkpoint commits: `content/project-todo.md` and `content/project-ecommerce.md`.
- Framework source in the sibling `../luxid` checkout (`https://github.com/jhayonline/luxid`).
- No testimonials, adoption figures, benchmarks or customer logos exist. Future work must not invent them.

## Product Principles

1. Teach before relying: introduce each Lua construct or framework call before a step depends on it.
2. Keep the request path traceable, so a reader can always say which file handles what.
3. Learners first, with reference still within reach. Tutorials carry beginners, and reference chapters stay fast to scan.
4. Every claim is checkable against the framework source or a runnable example.
