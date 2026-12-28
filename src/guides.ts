import { marked, Renderer } from 'marked'
import hljs from 'highlight.js/lib/core'
import lua from 'highlight.js/lib/languages/lua'
import bash from 'highlight.js/lib/languages/bash'
import ini from 'highlight.js/lib/languages/ini'
import json from 'highlight.js/lib/languages/json'
import sql from 'highlight.js/lib/languages/sql'
import xenith from './xenith'

hljs.registerLanguage('xenith', xenith)
hljs.registerLanguage('lua', lua)
hljs.registerLanguage('toml', ini)
hljs.registerLanguage('json', json)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('shell', bash)

export const groups = [
  ['Getting started', [['introduction', 'Start here'], ['installation', 'Installation'], ['first-app', 'Your first request'], ['project-todo', 'Build a Todo API']]],
  ['Building a site', [['routing', 'Routes & controllers'], ['requests', 'Requests'], ['responses', 'Responses'], ['forms', 'Forms & uploads'], ['files', 'Files'], ['database', 'Database'], ['async', 'Async handlers']]],
  ['Accounts & safety', [['authentication', 'Accounts & passwords'], ['sessions', 'Sessions & cookies'], ['middleware', 'Middleware'], ['limits', 'Limits on requests'], ['cors', 'Calls from other sites']]],
  ['Live updates', [['streaming', 'Answers in pieces'], ['websockets', 'WebSockets & rooms']]],
  ['Tools & reference', [['configuration', 'Options'], ['testing', 'Tests'], ['cli', 'The xenith command'], ['editor', 'Editor setup'], ['troubleshooting', 'Troubleshooting']]],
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
  renderer.code = (code, language) => {
    // ```xenith src/main.xen: the language, and the file that the code belongs to.
    const [name, file] = language?.trim().split(/\s+/) ?? []
    const lang = name?.toLowerCase()
    const highlighted = lang && hljs.getLanguage(lang)
      ? '<code class="hljs language-' + lang + '">' + hljs.highlight(code, { language: lang, ignoreIllegals: true }).value + '</code>'
      : '<code>' + escapeHtml(code) + '</code>'
    return '<pre>' + (file ? '<span class="code-file">' + escapeHtml(file) + '</span>' : '') + '<button class="code-copy" type="button" aria-label="Copy code">Copy</button>' + highlighted + '</pre>'
  }
  return { html: marked.parse(source, { renderer, async: false }) as string, headings }
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
}
