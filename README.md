# Luxid site

Run `npm ci` and `npm run dev`, then open the address Vite prints. The site uses port 5173 so the example API can use port 8080. Run `npm run build` for the static site in `dist/` and `npm run preview` to inspect that build.

## Edit a guide

The reader loads Markdown from `content/`. Write examples in fenced code blocks. The chapter order and sidebar labels live in `src/guides.ts`. Search reads the same Markdown as the chapter pages.

The chapters about the framework, such as routes, sessions, and WebSockets, are sections of the README in the Luxid checkout. Edit them there first. The mapping is in `scripts/sync-docs.mjs`. Edit all other chapters, the tutorial, and the homepage example directly in `content/`.

A code block can name its file, as in ` ```xenith src/main.xen `. The site shows the name above the code. Build and run the programs of a guide before you publish it.

```sh
npm run docs:sync
npm run docs:check
npm run build
```

The sync commands read the sibling `../luxid` checkout by default. Set `LUXID_SOURCE` to use another checkout. Include the refreshed Markdown files with the site so production builds can run independently.
