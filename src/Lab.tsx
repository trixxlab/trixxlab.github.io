import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Download, Maximize, Minimize, Monitor, Pause, Play, RefreshCw, X } from 'lucide-react'
import City from './City'
import MonitorArt from './MonitorArt'
import { Actors, StudioProps, DuckParade, box } from './StudioProps'
import { projectInfo } from './ui'
import type { Repo } from './github'

type Area = [number, number, number, number]
type Secret = 'lamp' | 'coffee' | 'flasks' | 'duck' | 'moon'
const objects: {id: Secret; label: string; hit: Area}[] = [
  { id: 'lamp', label: 'Desk lamp', hit: [835, 115, 135, 125] },
  { id: 'coffee', label: 'Drink coffee', hit: [884, 402, 125, 121] },
  { id: 'flasks', label: 'Mix the potions', hit: [1410, 401, 118, 125] },
  { id: 'duck', label: 'Squeeze the duck', hit: [1837, 404, 122, 128] },
  { id: 'moon', label: 'Look at the moon', hit: [1394, 0, 126, 117] },
]
const monitors:Area[] = [[772,263,164,135],[956,263,212,131],[1313,266,156,132]]
const programs = [
  'quackstage', 'furious-toaster', 'larsen',
  'superaligned', 'sovereign-caldera-grove', 'last-light-engine',
  'bloodytube', 'cad2glb',
]
const accessKey = 'trixxlab:circuit-access:v1'
const collection = 'trixxlab:souvenirs:v1'

function Chest({won}:{won:boolean}) {
  return <svg viewBox="0 0 20 18" width="21" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M1 6h18v10H1Z" fill="#724327"/>
    <path fill={won ? '#86ffe0':'#ffc259'} d="M1 5h2V3h14v2h2v11H1zm2 0v4h14V5zM3 11v3h14v-3z"/>
    <path fill="#fa8a40" d="M4 5h12v2H4z"/><path fill="#ffd867" d="M6 4v5H4V4zm10 0v5h-2V4z"/>
    <path fill="#45304c" d="M7 8h6v5H7z"/><path fill="#fff5a8" d="M8 8h4v4H8z"/>
  </svg>
}

type LabProps = {
  play: () => void
  explore: () => void
  open: (name:string) => void
  offline: boolean
  repos: Repo[]
  audio: ReactNode
}

function Studio({ repos, open, play, audio }: Omit<LabProps,'explore'|'offline'>) {
  const [big, setBig] = useState(false)
  const [pause, setPause] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [night, setNight] = useState(false)
  const [coffee, setCoffee] = useState(0)
  const [color, setColor] = useState(0)
  const [unlocked, unlock] = useState(false)
  const [meteor, setMeteor] = useState(0)
  const [ducks, setDucks] = useState(0)
  const [collect, setCollect] = useState<Secret[]>([])
  const [hints, setHints] = useState(false)
  const [showReward, setShowReward] = useState(false)
  const [message, setMessage] = useState('')
  const [talking, setTalking] = useState(false)
  const [line, setLine] = useState(0)
  const [page, setPage] = useState(0)
  const [hover, setHover] = useState('')
  const [active, setActive] = useState<Secret>()
  const stage = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const notice = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [ambient, setAmbient] = useState(false)
  const [idle, setIdle] = useState(false)
  const inactivity = useRef<ReturnType<typeof setTimeout>>(undefined)
  const won = collect.length === objects.length

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    const observe = new IntersectionObserver(([entry]) => setAsleep(!entry.isIntersecting))
    observe.observe(stage.current!)
    try {
      unlock(localStorage.getItem(accessKey) === "yes")
      const found = JSON.parse(localStorage.getItem(collection) || '[]')
      if (Array.isArray(found)) setCollect(objects.map(o => o.id).filter(k => found.includes(k)))
      setPause(localStorage.getItem('trixxlab:pause') === 'yes')
    } catch { /* Optional local storage. */ }
    function openScene() {
      if (location.hash === '#scene' || location.hash === '#ambiance') {
        setBig(true)
        setAmbient(location.hash === '#ambiance')
      }
    }
    openScene()
    window.addEventListener('hashchange', openScene)
    return () => {
      window.removeEventListener('hashchange', openScene)
      observe.disconnect()
      media.removeEventListener('change', update)
      clearTimeout(notice.current)
      clearTimeout(inactivity.current)
    }
  }, [])

  useEffect(() => {
    if (!coffee) return
    const id = setTimeout(() => setCoffee(0), 6500)
    return () => clearTimeout(id)
  }, [coffee])

  function revealUI() {
    setIdle(false)
    clearTimeout(inactivity.current)
    inactivity.current = setTimeout(() => setIdle(true), 3600)
  }
  function pan(to: 'screens' | 'center' | 'wolf') {
    const node = viewport.current
    if (!node || getComputedStyle(node).overflowX !== 'auto') return
    const focus = {screens:.365,center:.56,wolf:.74}[to]
    node.scrollTo({left:node.scrollWidth*focus - node.clientWidth/2, behavior: reduced || to === 'center' ? 'instant' : 'smooth'})
  }
  useEffect(() => {
    if (!big || ambient) return
    const resize = new ResizeObserver(() => pan('center'))
    resize.observe(viewport.current!)
    return () => resize.disconnect()
  }, [big, ambient])
  useEffect(() => {
    if (!big) return
    const node = modal.current!
    // Let keyboard visitors choose a screen instead of moving the developer’s gaze on entry.
    node.showModal()
    node.focus({preventScroll: true})
    revealUI()
    return () => {
      clearTimeout(inactivity.current)
      node.close()
      stage.current?.querySelector<HTMLButtonElement>('.lab-size')?.focus({preventScroll:true})
    }
  }, [big])

  function clearPanels() {
    setTalking(false)
    setMessage('')
    setShowReward(false)
  }
  function toggleSize() {
    clearPanels()
    setHover('')
    setAmbient(false)
    setBig(!big)
    if (big && ['#scene','#ambiance'].includes(location.hash)) history.replaceState(null, '', './')
  }
  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (event.target instanceof Element && event.target.closest('dialog:not(.studio-expanded)')) return
      if (talking || showReward || hints || message) {
        event.preventDefault()
        clearPanels()
        setHints(false)
      }
    }
    function outside(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest('.studio-dialogue,.wolf-touch,.secret-game,.audio-control')) clearPanels()
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', outside)
    }
  }, [talking, hints, showReward, message])

  function notify(text:string, object?: Secret) {
    clearTimeout(notice.current)
    setMessage(text)
    setActive(object)
    notice.current = setTimeout(() => { setMessage(''); setActive(undefined) }, 3300)
  }
  function interact(id: Secret) {
    clearPanels()
    if (!collect.includes(id)) {
      const next = [...collect, id]
      setCollect(next)
      try { localStorage.setItem(collection, JSON.stringify(next)) } catch { /* Play without persistence. */ }
      if (next.length === objects.length) {
        setHints(false)
        setShowReward(true)
      }
    }
    switch (id) {
      case 'lamp':
        setNight(!night)
        notify(night ? 'Lights on. Yep, the bug is still there.' : 'Stealth mode. Let sleeping bugs lie…', id)
        break
      case 'coffee':
        setCoffee(c => c+1)
        notify(coffee ? 'Even the keyboard is shaking.' : 'Coffee +1 · Typing speed ×3', id)
        break
      case 'flasks':
        setColor(c => c+1)
        notify(['Oops. Did the wolf just change color?', 'Mint condition.', 'Keep out of reach of wolves.', 'Back to electric blue.'][color%4], id)
        break
      case 'duck':
        setDucks(d => d+1)
        notify(ducks % 2 ? 'Another data migration.' : 'Quack. Quack. Copy. Paste.', id)
        break
      case 'moon':
        setMeteor(m => m+1)
        notify('Awooo! Follow the spark.', id)
        break
    }
  }
  const sorted = [...repos].sort((a,b) => {
    const rank = (name:string) => programs.includes(name) ? programs.indexOf(name) : programs.length
    return rank(a.name.toLowerCase()) - rank(b.name.toLowerCase())
  })
  const total = Math.max(1, Math.ceil(sorted.length / monitors.length))
  const pageOf = (index: number) => sorted.slice(index * monitors.length, (index + 1) * monitors.length)
  const slides = pageOf(page % total)
  const gaze = talking || showReward ? 'right'
    : ['lamp','coffee','screen0','screen1'].includes(hover || active || '') ? 'left'
    : (hover || active) ? 'right' : ''
  const phrases = [
    'Each screen hides a project. My twin hides on a hoodie. Ask the moon to light the way.',
    'Between us, that coffee runs at 144 frames per second.',
    'I’m on bug patrol. So far I’ve found one suspicious duck.',
    won ? 'You found all five secrets! Look up at the sky.' : 'Tap the moon. I’ve been working on my howl.',
  ]
  function hoverProps(target:string) {
    return {
      onPointerEnter: (e:React.PointerEvent) => { if (e.pointerType === 'mouse') setHover(target) },
      onPointerLeave: () => setHover(''),
      onFocus: (e:React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) setHover(target) },
      onBlur: () => setHover(''),
    }
  }
  const hideTools = big && (idle || ambient) && !showReward && !talking && !hints
  const scene = <div className={'lab-playfield' + (reduced ? ' lab-still' : '') + (pause || (asleep && !big) ? ' lab-paused' : '') +
     (night ? ' midnight' : '') + (coffee ? ' turbo' : '') + (hideTools ? ' quiet' : '') + (ambient ? ' cinema' : '')}>
    <div className="lab-viewport" ref={viewport}>
    <div className="lab-world">
      <img className="lab-plate" width="2100" height="749" fetchPriority="high" src="./lab/studio.webp"
        alt="A developer codes by the city lights beside a holographic wolf."/>
      <City night={night} meteor={meteor} aurora={won}/>
      <div className="studio-shade"/>
      {slides.map((repo,index) => {
        // Give a single remaining project the wide screen, without replaying earlier links.
        const i = slides.length === 1 ? 1 : index
        const info = projectInfo(repo)
        return <button key={repo.name + i} type="button" className={'lab-monitor monitor-' + i}
          aria-label={'Screen ' + (i+1) + ' · Open ' + info.title} aria-haspopup="dialog"
          style={box(...monitors[i])} onClick={() => {clearPanels(); open(repo.name)}} data-cue="screen"
          {...hoverProps('screen' + i)}>
          <span className="monitor-window"><MonitorArt name={info.key} boost={!!coffee}/></span>
          <span className="monitor-marker" aria-hidden="true"/>
          <span className="object-tip">{info.title}<ArrowUpRight size={14}/></span>
        </button>
      })}
      <StudioProps bubbling={color} caffeinated={!!coffee}/>
      <Actors resting={pause || reduced || (asleep && !big)} looking={gaze} howl={meteor} reaction={talking || hover==='wolf' || showReward}
        tint={[0,100,-77,163][color%4]}/>
      {ducks > 0 && <DuckParade key={ducks}/>}
      {objects.map(({id,hit,label}) => <button key={id} type="button" aria-label={label} data-cue={id}
        className={'lab-object ' + id + (hints ? ' hint' : '') + (collect.includes(id) ? ' found' : '')}
        style={box(...hit)} onClick={() => interact(id)} {...hoverProps(id)}>
        <span className="hot-pixel" aria-hidden="true">{collect.includes(id) ? <Check size={14} strokeWidth={3}/> : '+'}</span>
        <span className="object-tip">{label}</span>
      </button>)}
      {meteor > 0 && <svg key={'star'+meteor} viewBox="0 0 2100 749" aria-hidden="true" className="moon-spark">
        <path fill="#ffe184" d="M0 -18L5 -5L18 0L5 5L0 18L-5 5L-18 0L-5 -5Z"/>
        <path fill="#fff" d="M-4 -5H4V5H-4Z"/>
      </svg>}
      {(meteor > 0 || unlocked) && <button className={'moon-patch' + (meteor ? ' lit' : '')}
        style={box(1232,347,102,102)} aria-label="Glowing wolf emblem" data-cue="secret" onClick={()=>{
          clearPanels()
          setHints(false)
          unlock(true)
          try { localStorage.setItem(accessKey, 'yes') } catch { /* The same moon still works. */ }
          play()
        }}>
        <svg viewBox="0 0 102 102" aria-hidden="true">
          <path fill="none" stroke="#ffe697" strokeWidth="2.7" d="M29 49h4v-3h6v-4h5v-6h5v-5h6v4h5v-4h3v11h4v6h6v7h-5v7h-6v-3h-5v5h-6v4h-9l3-7v-4h-9v-3h-7Z"/>
          <path fill="#fff6cb" d="M34 22h4v7h6v4h-6v7h-4v-7h-6v-4h6Z M73 55h4v5h5v4h-5v5h-4v-5h-5v-4h5Z"/>
        </svg>
      </button>}
      <button className="wolf-touch" style={box(1528,65,306,373)} aria-label="Talk to the wolf"
        aria-expanded={talking} data-cue="wolf" {...hoverProps('wolf')} onClick={() => {
          setShowReward(false);setMessage('');setTalking(!talking)
        }}>
        {!talking && !showReward && !message && <svg viewBox="0 0 29 22" width="44" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="#f3f6ff" d="M3 0h23v2h2v2h1v11h-2v2h-4v5h-3v-2h-3v-3H3v-1H1v-2H0V3h1V2h2Z"/>
          <path fill="#0b1331" d="M4 2h21v2h2v9h-2v2h-4v4h-1v-2h-2v-2H4v-2H2V4h2Z"/>
          <path fill="#7ef4ff" d="M7 7h3v3H7zm6 0h3v3h-3zm6 0h3v3h-3z"/>
        </svg>}
      </button>
    </div>
    </div>
    <div className="lab-ui">
      {big && !talking && !showReward && !message && <div className="pan-controls">
        <button onClick={() => pan('screens')}><ChevronLeft size={17}/>Screens</button>
        <span>Swipe to explore</span>
        <button onClick={() => pan('wolf')}>Wolf<ChevronRight size={17}/></button>
      </div>}
      <div className={'lab-text' + (active === 'moon' ? ' moon-note' : '')} role="status" aria-live="polite">
        {!talking && !showReward && message && <span className="studio-message" key={message}>{message}</span>}
      </div>
      {(talking || showReward) && <div className="studio-dialogue">
        <button className="speech-close" aria-label="Close message" onClick={clearPanels}><X size={16}/></button>
        {showReward ? <>
          <strong><Chest won/> 5 of 5 secrets found!</strong>
          <p>You unlocked the northern lights. Take my portrait with you!</p>
          <a download="TrixxLab-Wolf.png" href="./lab/compagnon.png"><Download size={16}/>Download avatar</a>
        </> : <>
          <strong><img src="./wolf.svg" width="24" height="24" alt=""/>Lab wolf</strong>
          <p aria-live="polite">{phrases[line]}</p>
          <div>
            <button data-cue="talk" onClick={() => setLine((line+1)%phrases.length)}>What else?</button></div>
        </>}
      </div>}
      <div className="lab-tools" aria-label="Lab controls" role="group">
        {total > 1 && <button className="switch-program" data-cue="screen" aria-label="Switch screen projects"
          title="Switch screen projects" onClick={() => {
            const next = (page+1)%total
            setPage(next)
            pan('screens')
            clearPanels()
            notify(pageOf(next).map(r => projectInfo(r).title).join(' · '))
          }}><Monitor size={16}/><span>Screens</span> <b>{page%total+1}/{total}</b><RefreshCw size={12}/></button>}
        <button className="secret-game" title={won ? 'Show my reward' : 'Reveal hidden objects'} data-cue={won ? 'secret':'screen'}
          aria-pressed={won ? showReward : hints} onClick={() => {
            clearPanels()
            if (won) setShowReward(!showReward)
            else {
              setHints(!hints)
              if (!hints) notify('Find all five objects to unlock an avatar.')
            }
          }}>
          <Chest won={won}/><span>{won?'Reward':'Secrets'}</span><b>{collect.length}/5</b>
        </button>
        {big && <a className="save-movie" href="./lab/TrixxLab-loop.mp4?v=2" download="TrixxLab-loop.mp4" title="Download the animated lab (MP4)" aria-label="Download the animated lab (MP4)"><Download size={17}/></a>}
        {big && audio}
        {!reduced && <button data-cue={pause?'on':'off'} title={pause ? 'Resume animations' : 'Pause animations'}
          aria-label={pause ? 'Resume animations' : 'Pause animations'} onClick={() => {
            setPause(!pause)
            try {localStorage.setItem('trixxlab:pause',pause?'no':'yes')} catch { /* Optional. */ }
          }}>{pause ? <Play size={16} fill="currentColor"/> : <Pause size={15} fill="currentColor"/>}</button>}
        <button data-cue={big?'close':'open'} className="lab-size" onClick={toggleSize} title={big?'Exit full view':'Expand the lab'} aria-label={big?'Exit full view':'Expand the lab'}>
          {big ? <Minimize size={17}/> : <Maximize size={17}/>}
        </button>
      </div>
    </div>
  </div>
  return <div ref={stage} className="lab-stage">
    {big ? <dialog className="studio-expanded" aria-label="Lab in full view" ref={modal}
      onCancel={e => {e.preventDefault();toggleSize()}} onPointerMove={revealUI}
      onPointerDown={() => {setAmbient(false);revealUI()}} onKeyDown={() => {setAmbient(false);revealUI()}}>
      {scene}
    </dialog> : scene}
  </div>
}

export default function Lab({explore, offline, ...studio}:LabProps) {
  return <section id="lab" className="hero">
    <div className="wrap hero-copy">
      <div className="eyebrow"><span className="light"/>{offline ? 'Offline lab' : 'Lab online'}</div>
      <h1><img src="./wordmark.svg" alt="TrixxLab" width="532" height="77"/></h1>
      <p>Indie games, creative tools and tiny worlds to explore.</p>
      <div className="actions">
        <a className="btn primary" href="#projects" onClick={explore}>Explore projects <ArrowRight size={19} strokeWidth={2.5}/></a>
        <a className="btn social" href="https://x.com/Trixxlab" target="_blank" rel="noreferrer">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M1 2h6.6l5.5 7.3L19.6 2h2.5l-7.9 8.8L23 22h-6.7l-6-7.9L3.2 22H.7L9.2 12.6ZM4.6 3.8 17.2 20.2h2.2L6.7 3.8Z"/>
          </svg>Follow on X
        </a>
      </div>
    </div>
    <Studio {...studio}/>
  </section>
}
