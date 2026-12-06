# Luxid site

Run `npm ci` and `npm run dev`, then open the address Vite prints. The site uses port 5173 so the example API can use port 8080. Run `npm run build` for the static site in `dist/` and `npm run preview` to inspect that build.

## Edit a guide

The reader loads Markdown from `content/`. Write examples in fenced code blocks. The chapter order and sidebar labels live in `src/guides.ts`. Search reads the same Markdown as the chapter pages.

Edit the introduction, first-request lesson, and homepage terminal example directly in `content/`. For the shared guides, edit the corresponding Markdown in the Luxid checkout first. The source mapping in `scripts/sync-docs.mjs` points to the framework guides or named README sections.

```sh
npm run docs:sync
npm run docs:check
npm run build
```

The sync commands read the sibling `../luxid` checkout by default. Set `LUXID_SOURCE` to use another checkout. Include the refreshed Markdown files with the site so production builds can run independently.
