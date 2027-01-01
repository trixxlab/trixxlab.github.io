import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import {
  ArrowUpRight, ChevronLeft, ChevronRight, GitBranch, GitFork, Maximize2,
  Play, Star, Tag, X, ZoomIn, ZoomOut,
} from 'lucide-react'
import GitHub from '@primer/octicons-react/MarkGithubIcon'
import { EventList } from './Activity'
import type { GithubData, Repo } from './github'
import { hueFor, orderedProjects } from './projects'
import { CopyButton, Modal, projectInfo, When } from './ui'
import './projectDetail.css'

const demoLabels = new Map([
  ['furious-toaster', 'Play Furious Toaster'],
  ['larsen', 'Play Larsen'],
  ['last-light-engine', 'Watch film'],
  ['quackstage', 'Explore Quackstage'],
])

const upstream = new Map([
  ['quackstage', 'dcc-mcp/dcc-mcp-godot'],
  ['superaligned', 'superaligned-to/superaligned'],
])

type Shot = { src: string; caption: string; alt: string }

const screenshots = new Map<string, Shot[]>([
  ['furious-toaster', [
    { src: './img/toaster-poster.jpg', caption: 'Furious Toaster V6', alt: 'The toaster leans into a bend on pink doughnut wheels.' },
    { src: './img/toaster-wire.jpg', caption: 'Wireframe', alt: 'The Blood Engine Showcase reveals the triangle edges of a frozen chase.' },
    { src: './img/toaster-workshop.jpg', caption: 'Model workshop', alt: 'The procedural workshop shows the car mesh, triangle count and four detail levels.' },
  ]],
  ['larsen', [
    { src: './img/concert-en.webp', caption: 'On stage', alt: 'Colored notes approach the frets as the band plays beneath a dragon skeleton.' },
    { src: './img/battle-en.webp', caption: 'Battle mode', alt: 'Two guitar necks face off in a battle against Octo Diva.' },
    { src: './img/editor-en.webp', caption: 'Chart editor', alt: 'The note grid and timing controls in the chart editor.' },
  ]],
  ['quackstage', [
    { src: './img/approbation-en.webp', caption: 'Review changes', alt: 'Godot asks before deleting the Enemy1 node.' },
    { src: './img/checks-en.webp', caption: 'Level checks', alt: 'The checker flags an unreachable key.' },
    { src: './img/playtest-en.webp', caption: 'Playtest report', alt: 'The test traces a coin bug to line 22.' },
  ]],
  ['last-light-engine', [
    { src: './img/lighthouse.webp', caption: 'In the lighthouse', alt: 'Ivo and Lume wear matching red scarves in the workshop.' },
    { src: './img/lume.webp', caption: 'The rescue', alt: 'Lume emerges from the icy water.' },
    { src: './img/orrery.webp', caption: 'Engine demo', alt: 'A glowing brass orrery casts shadows on the snow.' },
  ]],
  ['sovereign-caldera-grove', [
    { src: './img/island.webp', caption: 'Island demo', alt: 'Sailboats gather below a hilltop citadel at sunset.' },
  ]],
  ['cad2glb', [
    { src: './img/benchmark.webp', caption: 'Conversion results', alt: 'A benchmark compares input sizes, output sizes and conversion times for four meshes.' },
  ]],
  ['superaligned', [
    { src: './img/terminal-end.webp', caption: 'Terminal demo', alt: 'The assistant checks the deployment window before allowing a database migration.' },
  ]],
])

type GalleryProps = { shots: Shot[]; index: number; select: (index: number) => void }

function ImageControls({ shots, index, select }: GalleryProps) {
  if (shots.length < 2) return null
  return <div className="pd-images">
    <button className="pd-arrow" aria-label="Previous image" onClick={() => select(index - 1)}><ChevronLeft/></button>
    <div className="pd-thumbnails">
      {shots.map((shot, i) => <button key={shot.src} aria-pressed={i === index}
        aria-label={shot.caption} title={shot.caption} onClick={() => select(i)}>
        <img src={shot.src} alt="" draggable={false}/>
      </button>)}
    </div>
    <button className="pd-arrow" aria-label="Next image" onClick={() => select(index + 1)}><ChevronRight/></button>
  </div>
}

function Gallery({ info }: { info: ReturnType<typeof projectInfo> }) {
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [zoom, setZoom] = useState(false)
  const viewer = useRef<HTMLDialogElement>(null)
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const shots = [
    { src: info.cover, caption: 'Cover art', alt: info.coverAlt },
    ...(screenshots.get(info.key) ?? []),
  ]
  const count = shots.length
  const shot = shots[index]
  const select = (i: number) => setIndex((i + count) % count)
  useEffect(() => { setZoom(false) }, [index, expanded])
  useEffect(() => {
    if (expanded) viewer.current?.showModal()
  }, [expanded])

  useEffect(() => {
    if (count < 2) return
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable], .pd-pan')) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      setIndex(i => (i + count + (e.key === 'ArrowLeft' ? -1 : 1)) % count)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [count])

  const swipe = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0) return
      swiped.current = false
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const from = start.current
      if (from?.id !== e.pointerId) return
      start.current = null
      const dx = e.clientX - from.x
      const dy = e.clientY - from.y
      // Some mobile browsers omit click for a tap just after a swipe.
      if (e.pointerType === 'touch' && !expanded && Math.hypot(dx,dy) < 12) {
        setExpanded(true)
        return
      }
      if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return
      swiped.current = true
      select(index + (dx > 0 ? -1 : 1))
    },
    onPointerCancel() { start.current = null },
  }
  const description = (index + 1) + ' / ' + count + ' · ' + shot.caption
  const image = <img key={shot.src} src={shot.src} alt={shot.alt} draggable={false}/>
  const controls = <ImageControls {...{ shots, index, select }}/>
  return <div className="pd-gallery" role="region" aria-label="Image gallery">
    <button className={'pd-photo' + (index === 0 ? ' pd-cover' : '')} aria-label="Enlarge image"
      {...swipe} onClick={e => { if (!e.detail || !swiped.current) setExpanded(true) }}>
      {image}
      {info.key === 'quackstage' && index > 0 && <>
        <span className="pd-shot-label">{shot.caption}</span>
        <span className="pd-shot-alt">{shot.alt}</span>
      </>}
      <span className="pd-zoom"><Maximize2 size={17}/></span>
    </button>
    <span className="pd-announcement" aria-live="polite">{description + '. ' + shot.alt}</span>
    {controls}
    {expanded && <dialog className="pd-viewer" ref={viewer} aria-label={info.title + ' image viewer'}
      onCancel={event => event.stopPropagation()} onClose={() => setExpanded(false)}
      onClick={event => { if (event.target === event.currentTarget) viewer.current?.close() }}>
      <div className="pd-caption">
        <span aria-live="polite">{description}</span>
        <button aria-label={zoom ? 'Zoom out' : 'Zoom in'} onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut/> : <ZoomIn/>}</button>
        <a href={shot.src} target="_blank" rel="noreferrer" aria-label="Open full-size image" title="Open full-size image"><ArrowUpRight/></a>
        <button aria-label="Close image" onClick={() => viewer.current?.close()}><X/></button>
      </div>
      {zoom
        ? <div className="pd-pan" tabIndex={0} role="region" aria-label="Zoomed image">{image}</div>
        : <div className="pd-large" {...swipe}>{image}</div>}
      {index !== 0 && <div className="pd-legend">{shot.alt}</div>}
      {controls}
    </dialog>}
  </div>
}

function ProjectSwitch({ data, repo, open }: Pick<ProjectProps, 'data' | 'repo' | 'open'>) {
  const ordered = orderedProjects(data.repos)
  const count = ordered.length
  const at = ordered.findIndex(item => item.name === repo.name)
  if (count < 2 || at < 0) return null
  const prev = ordered[(at + count - 1) % count]
  const next = ordered[(at + 1) % count]
  return <div className="pd-switch" role="group" aria-label="Browse projects">
    <button aria-label="Previous project" title={projectInfo(prev).title} onClick={() => open(prev.name)}><ChevronLeft size={21}/></button>
    <span aria-live="polite"><span className="pd-announcement">{projectInfo(repo).title}, </span>Project {at + 1} / {count}</span>
    <button aria-label="Next project" title={projectInfo(next).title} onClick={() => open(next.name)}><ChevronRight size={21}/></button>
  </div>
}

type ProjectProps = { repo: Repo; data: GithubData; now: number; close: () => void; open: (name: string) => void }

export function ProjectModal({ repo, data, now, close, open }: ProjectProps) {
  const article = useRef<HTMLElement>(null)
  const info = projectInfo(repo)
  const events = data.activity.filter(item => item.repo === repo.name)
  const release = events.find(item => item.type === 'release')
  const demo = demoLabels.get(info.key) ?? 'Project site'
  const source = repo.fork && upstream.get(info.key)
  const isMedia = info.key === 'larsen' || info.key === 'last-light-engine' || info.key === 'furious-toaster'
  const updates = events.filter((item, i) => events.findIndex(other => other.type === item.type) === i)
  useEffect(() => {
    article.current?.closest('dialog')?.scrollTo(0, 0)
  }, [repo.name])

  return <Modal title={info.title} close={close} extra={<ProjectSwitch {...{ repo, data, open }}/>}>
    <article key={repo.name} ref={article} className="project-detail" style={{ '--hue': hueFor(repo.name) } as CSSProperties}>
      <div className="pd-main">
        <Gallery info={info}/>
        <section className="pd-overview">
          <div className="pd-labels">
            <span>{info.category}</span>
            {release && <a href={release.url} target="_blank" rel="noreferrer" title="Latest release"><Tag size={14}/>{release.ref}</a>}
            {source ? <a href={'https://github.com/' + source} target="_blank" rel="noreferrer" title={source}>
              Fork of {source.split('/')[1]}<ArrowUpRight size={14}/>
            </a> : repo.fork && info.category !== 'Fork' && <span>Fork</span>}
            {repo.archived && <span>Archived</span>}
          </div>
          <h3>{info.summary}</h3>
          <div className="pd-links">
            {info.demo && <a className="btn primary" href={info.demo} target="_blank" rel="noreferrer">
              {isMedia && <Play size={16} fill="currentColor"/>}{demo}<ArrowUpRight size={17}/>
            </a>}
            <a className={info.demo ? 'btn subtle' : 'btn primary'} href={repo.url} target="_blank" rel="noreferrer">
              <GitHub size={18}/>{info.demo ? 'GitHub' : 'View on GitHub'}{!info.demo && <ArrowUpRight size={17}/>}
            </a>
          </div>
          {info.detail && <p>{info.detail}</p>}
          {info.showcase && <a className="pd-showcase" target="_blank" rel="noreferrer" href={info.showcase}>
            Open Blood Engine Showcase <ArrowUpRight size={16}/>
          </a>}
          <div className="pd-tags">{info.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        </section>
      </div>
      <div className="pd-repository">
        <div className="pd-meta">
          {info.language && <span><GitBranch size={16}/>{info.language}</span>}
          <a href={repo.url + '/stargazers'} target="_blank" rel="noreferrer"><Star size={16}/>{repo.stars} {repo.stars === 1 ? 'star' : 'stars'}</a>
          <a href={repo.url + '/forks'} target="_blank" rel="noreferrer"><GitFork size={16}/>{repo.forks} {repo.forks === 1 ? 'fork' : 'forks'}</a>
        </div>
        <div className="pd-copy">
          <CopyButton label="Copy clone command" value={'git clone ' + repo.url + '.git'}/>
          <CopyButton value={typeof location === 'undefined' ? '' : location.href}/>
        </div>
      </div>
      <section className="pd-news">
        <div className="pd-news-heading">
          <h3>Latest activity</h3>
          <a href={repo.url + '/commits/' + repo.defaultBranch} target="_blank" rel="noreferrer">All commits <ArrowUpRight size={16}/></a>
        </div>
        {updates.length ? <EventList items={updates} now={now}/> : <p>Updated <When date={repo.updatedAt} now={now}/></p>}
      </section>
    </article>
  </Modal>
}
