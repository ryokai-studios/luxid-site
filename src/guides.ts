import { marked, Renderer } from 'marked'
import hljs from 'highlight.js/lib/core'
import lua from 'highlight.js/lib/languages/lua'
import bash from 'highlight.js/lib/languages/bash'

hljs.registerLanguage('lua', lua)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('shell', bash)

export const groups = [
  ['Getting started', [['introduction', 'Start here'], ['installation', 'Installation'], ['first-app', 'Your first request'], ['project-todo', 'Build a Todo API (Beginner)']]],
  ['Building an API', [['project-ecommerce', 'Build an Ecommerce API (Advanced)'], ['routing', 'Routing & controllers'], ['models', 'Models & queries'], ['migrations', 'Migrations & seed data'], ['validation', 'Request validation'], ['authentication', 'Accounts & policies'], ['middleware', 'CORS, limits & bindings'], ['configuration', 'Configuration']]],
  ['Application services', [['caching', 'Caching'], ['storage', 'Files & uploads'], ['mail', 'Email delivery'], ['jobs', 'Jobs & scheduling']]],
  ['Tools & reference', [['testing', 'Request tests'], ['fakes', 'Test doubles'], ['cli', 'CLI commands'], ['repl', 'Database REPL'], ['editor', 'Neovim Editor Setup'], ['agents', 'Coding agents'], ['troubleshooting', 'Troubleshooting']]],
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
    const lang = language?.trim().split(/\s+/)[0]?.toLowerCase()
    const highlighted = lang && hljs.getLanguage(lang)
      ? '<code class="hljs language-' + lang + '">' + decorateLua(hljs.highlight(code, { language: lang, ignoreIllegals: true }).value, code, lang) + '</code>'
      : '<code>' + escapeHtml(code) + '</code>'
    return '<pre><button class="code-copy" type="button" aria-label="Copy code">Copy</button>' + highlighted + '</pre>'
  }
  return { html: marked.parse(source, { renderer, async: false }) as string, headings }
}

function decorateLua(highlighted: string, source: string, language: string) {
  if (language !== 'lua') return highlighted
  const functionNames = [...source.matchAll(/\b(?:local\s+)?function\s+([A-Za-z_][\w]*)/g)].map(match => match[1])
  return highlighted.split(/(<[^>]+>)/g).map(part => {
    if (part.startsWith('<')) return part
    let decorated = part.replace(/<span class="hljs-built_in">assert<\/span>/g, '<span class="hljs-lua-assert">assert</span>')
      .replace(/\bassert\b/g, '<span class="hljs-lua-assert">assert</span>')
      .replace(/\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)+/g, '<span class="hljs-lua-member">$&</span>')
    for (const name of functionNames) {
      decorated = decorated.replace(new RegExp('(?<![\\w-])' + name + '(?![\\w-])', 'g'), '<span class="hljs-lua-function">' + name + '</span>')
    }
    return decorated
  }).join('')
}


function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
}
