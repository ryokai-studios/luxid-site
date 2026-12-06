import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Terminal, Layers } from 'lucide-react'
import Header from './components/Header'
import { ThemeProvider } from './contexts/ThemeContext'
import { groups, pages, renderGuide } from './guides'
import homeExample from '../content/home.md?raw'

const repo = 'https://github.com/jhayonline/luxid'

function Home() {
  return <main className="landing"><section className="hero">
    <div><p className="eyebrow">Luxid / Lua web framework</p>
      <h1>Build your API<br/>in <em>Lua.</em></h1>
      <p className="lede">Write the controller. Define the model. Luxid connects them, with routing, authentication, and request tests built in.</p>
      <Link className="cta" to="/docs/installation">Install Luxid <ArrowRight size={17}/></Link>
      <Link className="secondary" to="/docs/project-todo">Build a Todo API →</Link>
    </div>
    <figure className="terminal"><figcaption><Terminal size={16}/> notebook / terminal</figcaption>
      <div dangerouslySetInnerHTML={{ __html: renderGuide(homeExample).html }}/></figure>
  </section><section className="paths">{[
    { icon: BookOpen, slug: 'first-app', title: 'Your first endpoint', blurb: 'Go from an empty directory to a JSON response.' },
    { icon: Layers, slug: 'models', title: 'Work with records', blurb: 'Define fields in Lua and query them with Active Record.' },
    { icon: Terminal, slug: 'cli', title: 'Explore the CLI', blurb: 'Generate files, apply migrations, and run your app.' },
  ].map(({ icon: Icon, slug, title, blurb }) => <Link to={'/docs/' + slug} key={slug}><Icon/><h2>{title} ↗</h2><p>{blurb}</p></Link>)}</section></main>
}

function Missing() {
  return <main className="simple"><h1>Page not found</h1><Link to="/docs/introduction">Open the documentation →</Link></main>
}

function Guide() {
  const { chapter } = useParams()
  const index = pages.findIndex(p => p.slug === chapter)
  const page = pages[index]
  const guide = useMemo(() => renderGuide(page?.source || ''), [page])
  if (!page) return <Missing/>
  const nav = groups.map(([group, links]) => <section key={group}><h2>{group}</h2>{links.map(([slug, title]) => <Link key={slug} aria-current={slug === chapter ? 'page' : undefined} to={'/docs/' + slug}>{title}</Link>)}</section>)
  return <main className="reader">
    <aside><nav aria-label="Chapters">{nav}</nav></aside>
    <div className="reading"><details key={chapter} className="mobile-chapters"><summary>Browse chapters</summary><nav>{nav}</nav></details>
    <article className="prose" dangerouslySetInnerHTML={{ __html: guide.html }}/>
    <nav className="pager" aria-label="Continue reading">{pages[index - 1] && <Link to={'/docs/' + pages[index - 1].slug}>← {pages[index - 1].title}</Link>}{pages[index + 1] && <Link to={'/docs/' + pages[index + 1].slug}>{pages[index + 1].title} →</Link>}</nav></div>
    <nav className="outline" aria-label="Page contents">{guide.headings.length > 0 && <h2>On this page</h2>}{guide.headings.map(h => <a key={h.id} href={'#' + h.id}>{h.label}</a>)}</nav>
  </main>
}

function Shell() {
  const location = useLocation()
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const open = () => { setQuery(''); dialog.current?.showModal() }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    dialog.current?.close()
    const title = pages.find(p => location.pathname === '/docs/' + p.slug)?.title
    document.title = (title || (location.pathname === '/about' ? 'About' : 'Build APIs in Lua')) + ' · Luxid'
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [location])
  const term = query.trim().toLowerCase()
  const matches = pages.filter(p => (p.title + ' ' + p.source).toLowerCase().includes(term))
  return <><Header onSearchClick={open}/>
    <Routes><Route path="/" element={<Home/>}/><Route path="/about" element={<main className="simple"><p className="eyebrow">About Luxid</p><h1>A backend framework written in Lua.</h1><p>Luxid runs on LuaJIT and OpenResty. Each controller owns its routes, each model describes its records, and new apps start with SQLite.</p><Link to="/docs/introduction">Learn how a request works →</Link></main>}/>
    <Route path="/docs" element={<Navigate to="/docs/introduction" replace/>}/><Route path="/docs/:chapter" element={<Guide/>}/><Route path="*" element={<Missing/>}/></Routes>
    <footer><Link to="/">Luxid</Link><Link to="/docs">Documentation</Link><a href={repo}>GitHub ↗</a></footer>
    <dialog ref={dialog} aria-label="Search documentation"><div className="search-row"><input autoFocus aria-label="Search chapters" placeholder="Search the documentation…" value={query} onChange={e => setQuery(e.target.value)}/><button onClick={() => dialog.current?.close()}>Close</button></div>
    <div className="matches">{matches.map(p => <Link key={p.slug} to={'/docs/' + p.slug} onClick={() => dialog.current?.close()}>{p.title} →</Link>)}{!matches.length && <p>No matching chapters.</p>}</div></dialog>
  </>
}

export default function App() {
  return <BrowserRouter><ThemeProvider><Shell/></ThemeProvider></BrowserRouter>
}
