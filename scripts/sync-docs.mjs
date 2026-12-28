import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// Each of these chapters is made of sections of the framework's README.
const chapters = {
  routing: ['Routes and controllers', ['Controllers']],
  requests: ['Requests', ['Requests']],
  responses: ['Responses', ['Responses']],
  forms: ['Forms and uploads', ['Forms', 'Files in forms']],
  sessions: ['Sessions and cookies', ['Sessions', 'Cookies']],
  middleware: ['Middleware', ['Middleware', 'Compression']],
  limits: ['Limits on requests', ['Limits on requests']],
  cors: ['Calls from other sites', ['Calls from other sites']],
  files: ['Files', ['Files']],
  async: ['Async handlers', ['Async handlers']],
  streaming: ['Answers in pieces', ['Answers in pieces']],
  websockets: ['WebSockets', ['WebSockets', 'Rooms']],
  configuration: ['Options', ['Options', 'Stopping', 'Limits']],
}
const repository = 'https://github.com/ryokai-studios/luxid/tree/main/'
const framework = resolve(process.env.LUXID_SOURCE || '../luxid')
const readme = await readFile(resolve(framework, 'README.md'), 'utf8')

const sections = new Map()
let inCode = false
let current
for (const line of readme.split('\n')) {
  if (line.startsWith('```')) inCode = !inCode
  const heading = !inCode && line.match(/^#{2,3} (.+)$/)
  if (heading) sections.set(current = heading[1], [])
  else if (current) sections.get(current).push(line)
}

const anchor = heading => heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const places = new Map()
for (const [slug, [, headings]] of Object.entries(chapters)) {
  headings.forEach((heading, index) => places.set('#' + anchor(heading), '/docs/' + slug + (index ? '#' + anchor(heading) : '')))
}

function link(target) {
  if (target.startsWith('#')) {
    if (!places.has(target)) throw new Error('No chapter has the README section ' + target)
    return places.get(target)
  }
  return /^(https?:|\/)/.test(target) ? target : repository + target
}

for (const [slug, [title, headings]] of Object.entries(chapters)) {
  const parts = headings.map((heading, index) => {
    if (!sections.has(heading)) throw new Error('Missing README section: ' + heading)
    return (index ? '## ' + heading : '# ' + title) + '\n\n' + sections.get(heading).join('\n').trim()
  })
  const markdown = (parts.join('\n\n') + '\n').replace(/\]\(([^)\s]+)\)/g, (_, target) => '](' + link(target) + ')')
  const filename = 'content/' + slug + '.md'
  if (process.argv.includes('--check')) {
    if (await readFile(filename, 'utf8') !== markdown) throw new Error(filename + ' differs. Run npm run docs:sync.')
  } else await writeFile(filename, markdown)
}
console.log(Object.keys(chapters).length + ' framework chapters ' + (process.argv.includes('--check') ? 'verified' : 'synced'))
