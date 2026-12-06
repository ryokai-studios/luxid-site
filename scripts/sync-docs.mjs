import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const framework = resolve(process.env.LUXID_SOURCE || '../luxid')
const read = path => readFile(resolve(framework, path), 'utf8')
const guides = {
  installation: 'docs/INSTALL.md', 'project-todo': 'docs/TUTORIAL.md',
  cli: 'docs/LUXIDCOMMAND.md', repl: 'docs/REPL.md', troubleshooting: 'docs/ERRORS.md',
  editor: 'docs/LUALS.md', agents: 'docs/AGENT.md', routing: 'resources/agent/routing.md',
  models: 'resources/agent/models.md', testing: 'resources/agent/testing.md',
}
const sections = {
  configuration: ['Configure environment variables'],
  validation: ['Reuse request validation'],
  authentication: ['Add accounts to a fresh app', 'Authorize actions on a record'],
  middleware: ['Allow a frontend on another origin', 'Rate limit a route', 'Bind route parameters to models'],
  migrations: ['Typed fields, queries, and migrations', 'Factories and seeders'],
  caching: ['Cache values'], jobs: ['Queue background jobs', 'Schedule recurring jobs'],
  storage: ['Upload and store files'], mail: ['Send email'], fakes: ['Fake mail, jobs, and storage'],
}
const links = new Map(Object.entries(guides).map(([slug, path]) => [path.split('/').pop(), '/docs/' + slug]))
links.set('../README.md#factories-and-seeders', '/docs/migrations#factories-and-seeders')
const readme = await read('README.md')
const blocks = readme.split(/^(?=#{2,3} )/m)
const pages = new Map()
for (const [slug, path] of Object.entries(guides)) pages.set(slug, await read(path))
for (const [slug, headings] of Object.entries(sections)) {
  const parts = headings.map(heading => {
    const block = blocks.find(section => section.split('\n')[0].replace(/^#+ /, '') === heading)
    if (!block) throw new Error('Missing README section: ' + heading)
    return block.trim().replace(/^###? /, '## ')
  })
  pages.set(slug, '# ' + headings[0] + '\n\n' + parts.join('\n\n').replace(/^## [^\n]+\n\n/, '') + '\n')
}
for (const [slug, raw] of pages) {
  const markdown = raw.replace(/\]\(([^)]+)\)/g, (match, url) => links.has(url) ? '](' + links.get(url) + ')' : match)
  const filename = 'content/' + slug + '.md'
  if (process.argv.includes('--check')) {
    if (await readFile(filename, 'utf8') !== markdown) throw new Error(filename + ' differs. Run npm run docs:sync.')
  } else await writeFile(filename, markdown)
}
console.log(pages.size + ' framework guides ' + (process.argv.includes('--check') ? 'verified' : 'synced'))
