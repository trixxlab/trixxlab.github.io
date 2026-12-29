import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, ChevronUp, Menu, Search, X } from 'lucide-react'
import GitHub from '@primer/octicons-react/MarkGithubIcon'
import { useData } from './useData'
import { Modal, profile, projectPath, projectInfo } from './ui'
import { ActivitySection, FeedStrip } from './Activity'
import Catalog from './Catalog'
import { ProjectModal } from './ProjectModal'
import { Resources } from './Resources'
import Finder from './Finder'
import Lab from './Lab'
import { useSound } from './useSound'

const Game = lazy(() => import('./Game'))
const menu = [['lab', 'The lab'], ['projects', 'Projects'], ['activity', 'Activity'], ['resources', 'Resources']]

function Brand() {
  return <a className="brand" href="#lab" aria-label="TrixxLab home">
    <img width="42" height="42" src="./wolf.svg" alt=""/>
    <span>TRI<span>X</span><span>X</span>LAB</span>
  </a>
}

function Header({ audio, expand, find }: { audio: React.ReactNode; expand: () => void; find:()=>void }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('lab')
  useEffect(() => {
    function track() {
      const current = menu.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= window.innerHeight * 0.32)
      setActive(window.innerHeight + scrollY >= document.documentElement.scrollHeight - 4 ? 'resources' : current.at(-1)?.[0] ?? 'lab')
    }
    function key(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false) }
    function outside(e: Event) { if (e.target instanceof Element && !e.target.closest('header')) setOpen(false) }
    track()
    window.addEventListener('scroll', track, { passive: true })
    window.addEventListener('resize', track)
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])
  return <header onClick={e => { if (e.target instanceof Element && e.target.closest('a,.audio-control')) setOpen(false) }}>
    <div className="wrap">
      <Brand/>
      <nav id="nav" className={open ? 'open' : ''} aria-label="Main navigation">
        {menu.map(([id, name]) => <a key={id} href={'#' + id}
          onClick={id === 'projects' ? expand : undefined}
          aria-current={id === active ? 'location' : undefined}>{name}</a>)}
      </nav>
      <div className="header-tools">
        <button className="open-finder" aria-label="Quick search" title="Quick search" aria-keyshortcuts="Control+k Meta+k" onClick={()=>{setOpen(false);find()}}>
          <Search size={19}/><kbd>Ctrl K</kbd>
        </button>
        {audio}
        <a className="gh" href={profile} target="_blank" rel="noreferrer" aria-label="TrixxLab on GitHub"><GitHub size={19}/><span>GitHub</span><ArrowUpRight size={15}/></a>
        <button className="icon-btn menu-btn" aria-controls="nav" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>
}

export default function App({ initialProject = '' }: { initialProject?: string }) {
  const { data, now, status, refresh } = useData()
  const { panel, toggle, play } = useSound()
  const [finding, setFinding] = useState(false)
  useEffect(()=>{
    function shortcut(e:KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
        if (document.querySelector('dialog[open]') && !finding) return
        e.preventDefault()
        setFinding(!finding)
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[finding])
  const [game, setGame] = useState(false)
  const [selected, setSelected] = useState(initialProject)
  const [expanded, setExpanded] = useState(false)
  const expand = () => setExpanded(true)
  const repo = data.repos.find(r => r.name.toLowerCase() === selected.toLowerCase())

  useEffect(() => {
    function readUrl() {
      const slug = location.pathname.match(/\/project-([\w.-]+)\.html$/)?.[1]
      setSelected(slug ?? new URLSearchParams(location.search).get('project') ?? '')
    }
    if (location.hash === '#projects') setExpanded(true)
    readUrl()
    window.addEventListener('popstate', readUrl)
    return () => window.removeEventListener('popstate', readUrl)
  }, [])
  useEffect(() => {
    document.title = repo ? projectInfo(repo).title + ' — TrixxLab' : 'TrixxLab — Indie games, creative tools & animation'
  }, [repo])
  function open(name: string) {
    if (repo) history.replaceState(history.state, '', projectPath(name))
    else history.pushState({ project: true }, '', projectPath(name))
    setSelected(name)
  }
  function close() {
    setSelected('')
    if (history.state?.project) history.back()
    else history.replaceState(null, '', './')
  }
  return <>
    <a className="skip" href="#projects">Skip to projects</a>
    <Header audio={panel} expand={expand} find={()=>setFinding(true)}/>
    <main>
      <Lab repos={data.repos} audio={toggle} explore={expand} play={() => setGame(true)} open={open} offline={status === 'offline'}/>
      <FeedStrip activity={data.activity} now={now}/>
      <Catalog repos={data.repos} {...{ expanded, setExpanded, open, now }}/>
      <ActivitySection {...{ data, now, status }} refresh={() => void refresh(true)}/>
      <Resources/>
    </main>
    <footer><div className="wrap">
      <Brand/>
      <a href={profile} target="_blank" rel="noreferrer"><GitHub size={18}/> Follow on GitHub <ArrowUpRight size={16}/></a>
      <a href="#lab" className="icon-btn" aria-label="Back to top"><ChevronUp/></a>
    </div></footer>
    {finding && <Finder repos={data.repos} close={()=>setFinding(false)} open={open} expand={expand}/>}
    {game && <Modal title="Circuit Link" close={() => setGame(false)} extra={toggle}><Suspense fallback={<p role="status">Connecting…</p>}><Game play={play}/></Suspense></Modal>}
    {repo && <ProjectModal {...{ repo, data, now, close, open }}/>}
  </>
}
