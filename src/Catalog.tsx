import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Box, Braces, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Cpu, Cuboid, Gamepad2, GitFork, Grid2X2, List, Play, Search, Star, X } from 'lucide-react'
import GitHub from '@primer/octicons-react/MarkGithubIcon'
import type { Repo } from './github'
import { PixelFolder, When, projectInfo, projectPath } from './ui'
import { hueFor, orderedProjects, projects } from './projects'
import './catalog.css'

const demos = new Map([
  ['furious-toaster', 'Play Furious Toaster'],
  ['larsen', 'Play Larsen'], ['quackstage', 'Try Quackstage'], ['last-light-engine', 'Watch film'],
])
const icons = new Map([
  ['furious-toaster', Gamepad2],
  ['larsen', Gamepad2], ['last-light-engine', Clapperboard], ['quackstage', Braces],
  ['sovereign-caldera-grove', Box], ['cad2glb', Cuboid], ['superaligned', Cpu],
])
const stored = 'trixxlab:saved:v1'

export function searchable(repo:Repo) {
  const info = projectInfo(repo)
  return normalize([repo.name, repo.description, repo.language, info.title, info.category, info.summary,
    repo.fork ? 'fork' : '', ...info.tags, ...repo.topics].join(' '))
}
export function normalize(text:string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('œ','oe').trim()
}
const tint = (name:string) => ({'--hue':hueFor(name)}) as CSSProperties

type Actions = { open: (name:string)=>void; save:(name:string)=>void; saved:string[] }
function details(e:MouseEvent, name:string, open:Actions['open']) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  open(name)
}

function Save({repo, save, saved}: {repo:Repo} & Pick<Actions,'save'|'saved'>) {
  const added = saved.includes(repo.name)
  const title = (added?'Unsave ':'Save ') + projectInfo(repo).title
  return <button aria-pressed={added} aria-label={title} title={title} className="pin"
    onClick={()=>save(repo.name)}><Bookmark size={18} fill={added?'currentColor':'none'}/></button>
}

function Spotlight({repos,open,...rest}:Actions & { repos:Repo[] }) {
  const [index,setIndex] = useState(0)
  const start = useRef<[number,number]>([0,0])
  const strip = useRef<HTMLDivElement>(null)
  const n = repos.length
  const i = index%n
  const repo = repos[i]
  const info = projectInfo(repo)
  const Icon = icons.get(info.key) ?? Braces
  function move(next:number) {
    const target = (next+n)%n
    setIndex(target)
    const row = strip.current
    if (!row) return
    const button = row.children[target] as HTMLButtonElement
    row.scrollTo({ left: button.offsetLeft + (button.clientWidth-row.clientWidth)/2, behavior:'auto' })
  }
  return <div className="showcase" style={tint(repo.name)} role="region" aria-label="Project spotlight"
    onKeyDown={e => {
      if(e.key==='ArrowRight'||e.key==='ArrowLeft') {
        e.preventDefault()
        const next = i+(e.key==='ArrowRight'?1:-1)
        move(next)
        if (strip.current?.contains(e.target as Node)) (strip.current.children[(next+n)%n] as HTMLButtonElement).focus({preventScroll:true})
      }
    }}>
    <article data-project={info.key}
      onTouchStart={e => {start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchEnd={e => {
        const dx = e.changedTouches[0].clientX-start.current[0]
        if(Math.abs(dx)>58 && Math.abs(dx)>1.4*Math.abs(e.changedTouches[0].clientY-start.current[1])) move(i+(dx<0?1:-1))
      }}>
      <button className="spot-cover" aria-label={'Preview '+info.title} onClick={()=>open(repo.name)} aria-haspopup="dialog">
        <img key={info.key} src={info.cover} alt="" width="762" height="334" draggable={false}/>
      </button>
      <Save {...rest} repo={repo}/>
      <div className="spot-content">
        <div key={info.key} aria-live="polite">
          <div className="spot-category"><Icon size={18}/>{info.category}</div>
          <h3>{info.title}</h3>
          <p>{info.summary}</p>
        </div>
        <div className="spot-actions">
          <a className="spot-demo" href={info.demo || repo.url} target="_blank" rel="noreferrer">
            {info.demo ? <Play fill="currentColor" size={15}/> : <GitHub size={17}/>}
            {info.demo ? demos.get(info.key) || 'Visit site' : 'GitHub'}<ArrowUpRight size={16}/>
          </a>
          <a className="read-project" href={projectPath(repo.name)} aria-haspopup="dialog"
            onClick={e=>details(e,repo.name,open)}>Project details <ArrowRight size={17}/></a>
        </div>
      </div>
      <div className="spot-pages">
        <button aria-label="Previous spotlight" onClick={()=>move(i-1)}><ChevronLeft size={17}/></button>
        <span>{String(i+1).padStart(2,'0')} / {String(n).padStart(2,'0')}</span>
        <button aria-label="Next spotlight" onClick={()=>move(i+1)}><ChevronRight size={17}/></button>
      </div>
    </article>
    <div className="spot-strip" ref={strip}>
      {repos.map((r,j)=>{
        const thumb = projectInfo(r)
        return <button key={r.name} aria-pressed={i===j} onClick={()=>move(j)}>
          <img alt="" src={thumb.cover} loading="lazy" width="172" height="86"/>
          <span>{thumb.title}</span>
        </button>
      })}
    </div>
  </div>
}

function Card({repo,now,open,...rest}:Actions & {repo:Repo;now:number}) {
  const info = projectInfo(repo)
  const Icon = icons.get(info.key) ?? Braces
  return <article className="work" style={tint(repo.name)}>
    <div className="work-cover"><img width="762" height="334" src={info.cover} alt="" loading="lazy"/></div>
    <Save repo={repo} {...rest}/>
    <div className="work-copy">
      <div className="spot-category"><Icon size={15}/>{info.category}</div>
      <h3><a href={projectPath(repo.name)} aria-haspopup="dialog" onClick={e=>details(e,repo.name,open)}>{info.title}<ArrowUpRight size={19}/></a></h3>
      <p>{info.summary}</p>
    </div>
    <div className="work-foot">
      <span>{info.language || info.tags[0] || info.category}</span>
      <span title="Stars"><Star size={14}/>{repo.stars}</span>
      <span title="Forks"><GitFork size={14}/>{repo.forks}</span>
      <When date={repo.pushedAt} now={now}/>
    </div>
  </article>
}

export default function Catalog({ repos, now, open, expanded, setExpanded }: {
  repos: Repo[]; now: number; open: (name: string) => void; expanded: boolean; setExpanded: (expand: boolean) => void
}) {
  const [sort,setSort] = useState('recent')
  const [query,setQuery] = useState('')
  const [saved,setSaved] = useState<string[]>([])
  const [pinned,setPinned] = useState(false)
  const [compact,setCompact] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(()=>{
    try {
      const names = JSON.parse(localStorage.getItem(stored) || '[]')
      if (Array.isArray(names)) setSaved(names.filter(x=>typeof x==='string'))
      setCompact(localStorage.getItem('trixxlab:view')==='list')
    } catch { /* Optional local preferences */ }
  },[])
  const selections = repos.filter(r=>saved.includes(r.name))
  const actions = { open, saved, save(name:string) {
    const next = saved.includes(name) ? saved.filter(s=>s!==name) : [...saved,name]
    setSaved(next)
    try { localStorage.setItem(stored,JSON.stringify(next)) } catch { /* Session only */ }
  }}
  const terms = normalize(query).split(/\s+/)
  const results = (pinned?selections:repos).filter(r=>{
    const text=searchable(r)
    return terms.every(t=>text.includes(t))
  })
  if (sort === 'name') results.sort((a,b)=>a.name.localeCompare(b.name,'en'))
  if (sort === 'stars') results.sort((a,b)=>b.stars-a.stars)
  if (sort === 'recent') results.sort((a,b)=>b.pushedAt.localeCompare(a.pushedAt))
  const clear = () => {setQuery(''); setPinned(false); input.current?.focus()}
  return <section id="projects" className="wrap block">
    <div className="section-title">
      <h2><PixelFolder/>{expanded?'All projects':'Project spotlight'}</h2>
      <button className="flat all-link" aria-expanded={expanded} onClick={()=>{
        setExpanded(!expanded);setQuery('');setPinned(false)
      }}>{expanded ? <><ArrowLeft size={17}/>Spotlight</> : <>All projects <ArrowRight size={18}/></>}</button>
    </div>
    {!expanded && !!repos.length && <Spotlight {...actions} repos={orderedProjects(repos).slice(0,Object.keys(projects).length)}/>}
    {expanded && <>
      <div className="catalog-tools">
        <div className="search">
          <Search size={18}/>
          <input ref={input} type="search" placeholder="Search projects, tools, languages…" aria-label="Search projects" value={query} onChange={e=>setQuery(e.target.value)}/>
          {query && <button type="button" onClick={()=>{setQuery('');input.current?.focus()}} aria-label="Clear search"><X size={17}/></button>}
          <span role="status">{results.length} {results.length===1?'project':'projects'}</span>
        </div>
        <div className="select-wrap">
          <select value={sort} aria-label="Sort projects" onChange={e=>setSort(e.target.value)}>
            <option value="recent">Latest updates</option>
            <option value="name">Name A–Z</option>
            <option value="stars">Most stars</option>
          </select>
          <ChevronDown size={16}/>
        </div>
        <button className="work-tool" aria-pressed={pinned} onClick={()=>setPinned(!pinned)}>
          <Bookmark size={15} fill={pinned?'currentColor':'none'}/>Saved ({selections.length})
        </button>
        <button className="work-tool" aria-label={compact?'Grid view':'List view'} title={compact?'Grid view':'List view'} onClick={()=>{
          setCompact(!compact)
          try { localStorage.setItem('trixxlab:view',compact?'grid':'list') } catch { /* Optional */ }
        }}>{compact?<Grid2X2 size={17}/>:<List size={19}/>}</button>
      </div>
      <div className={compact?'work-list':'work-grid'}>
        {results.map(repo=><Card key={repo.name} {...{ repo,now,...actions }}/>)}
      </div>
      {!results.length && <div className="no-results" role="status">
        {pinned && !selections.length ? 'Use the bookmark button to save projects on this device.' : 'No matching projects.'}
        <button className="flat" onClick={clear}>Show all</button>
      </div>}
    </>}
  </section>
}
