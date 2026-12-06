import { marked, Renderer } from 'marked'

export const groups = [
  ['Getting started', [['introduction', 'Start here'], ['installation', 'Installation'], ['first-app', 'Your first request'], ['project-todo', 'Build a Todo API']]],
  ['Building an API', [['routing', 'Routing & controllers'], ['models', 'Models & queries'], ['migrations', 'Migrations & seed data'], ['validation', 'Request validation'], ['authentication', 'Accounts & policies'], ['middleware', 'CORS, limits & bindings'], ['configuration', 'Configuration']]],
  ['Application services', [['caching', 'Caching'], ['storage', 'Files & uploads'], ['mail', 'Email delivery'], ['jobs', 'Jobs & scheduling']]],
  ['Tools & reference', [['testing', 'Request tests'], ['fakes', 'Test doubles'], ['cli', 'CLI commands'], ['repl', 'Database REPL'], ['editor', 'Editor setup'], ['agents', 'Coding agents'], ['troubleshooting', 'Troubleshooting']]],
] as const

const files = import.meta.glob<string>('../content/*.md', { eager: true, query: '?raw', import: 'default' })
export const pages = groups.flatMap(([, links]) => links.map(([slug, title]) => {
  const source = files['../content/' + slug + '.md']
  if (!source) throw new Error('Missing Markdown for ' + slug)
  return { slug, title, source }
}))

export function renderGuide(source: string) {
  const headings: { id: string; label: string }[] = []
  const renderer = new Renderer()
  renderer.heading = (html, level, raw) => {
    const base = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    let id = base
    while (headings.some(item => item.id === id)) id += '-1'
    if (level === 2) headings.push({ id, label: raw.replace(/`/g, '') })
    return '<h' + level + ' id="' + id + '">' + html + '</h' + level + '>'
  }
  return { html: marked.parse(source, { renderer, async: false }) as string, headings }
}
