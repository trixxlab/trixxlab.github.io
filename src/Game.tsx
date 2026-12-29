import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Lightbulb, RotateCcw, RotateCw, Trophy, LockKeyhole, Grid2X2, Undo2, CircleHelp, X } from 'lucide-react'
import { levels, nextHint, stateOf, type Circuit } from './circuits'
import Champion from './Champion'
import './game.css'

const wolf = `${import.meta.env.BASE_URL}wolf.svg`
const storageKey = 'trixxlab:connexion:v1'

// Each cable is a bit mask, clockwise from north. X and O are the fixed terminals.
const sides = [1, 2, 4, 8]
const labels = ['up', 'right', 'down', 'left']
const ends = ['24 0', '48 24', '24 48', '0 24']

const saveKey = 'trixxlab:circuit-run:v1'
const sectors = ['First spark', 'Frozen grid', 'Counterspin', 'Signal chain', 'Twin cores', 'Wormholes',
  'Polarity', 'Cross talk', 'Phase shift', 'Event horizon', 'Midnight protocol']
const sectorOf = (n:number) => n < 4 ? 0 : 1 + Math.floor((n - 4) / 20)
const opening = (sector:number) => sector === 0 ? 0 : 4+(sector-1)*20

function tally(level:Circuit, history:number[]) {
  const count = level.cells.map(() => 0)
  for (const i of history) count[i]++
  return count
}

function loadRun() {
  let records = levels.map(() => 0)
  const attempts = levels.map(():number[] => [])
  let last = -1
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) records = levels.map((l,i) =>
      Number.isSafeInteger(saved[i]) && saved[i] >= l.minimum ? saved[i] : 0)
    const run = JSON.parse(localStorage.getItem(saveKey) ?? '{}')
    if (Number.isInteger(run?.index)) last = run.index
    levels.forEach((l,i)=>{
      const h = run?.attempts?.[i]
      if (Array.isArray(h) && h.every(j => Number.isInteger(j) && l.cells[j] && !l.locked.includes(j)
        && (l.cells[j] & (l.cells[j]-1))) && !stateOf(l,tally(l,h)).won) attempts[i] = h
    })
  } catch { /* Local storage can be disabled. */ }
  const frontier = records.indexOf(0)
  const index = levels[last] && (last < 4 || last <= frontier || records[last]) ? last : Math.max(0,frontier)
  return { records, attempts, index }
}

function RuleSheet({level}: {level:Circuit}) {
  return <div className="game-rules">
    <strong>How to play</strong>
    <p>Turn cables to carry power from the bolt to the wolf. A tap turns a tile 90° clockwise. Use the arrow keys to move and Space to turn.</p>
    {level.locked.length > 0 && <p><LockKeyhole/>Locked cables stay in place.</p>}
    {level.reverse.length > 0 && <p><RotateCcw/>Reverse tiles turn counterclockwise.</p>}
    {level.checkpoints.length > 0 && <p><b>1</b>Power every numbered tile in order.</p>}
    {level.pairs.length > 0 && <p><b>A</b>Tiles with matching letters turn together.</p>}
    {level.portals.length > 0 && <p><b>◆</b>Power jumps between matching diamonds. Portals stay fixed.</p>}
  </div>
}

function Cable({ mask, turns }: { mask: number; turns: number }) {
  const tips = ends.filter((_, n) => mask & sides[n])
  return (
    <svg aria-hidden="true" className="game-cable" viewBox="0 0 48 48" style={{ rotate: `${turns * 90}deg` }}>
      <path d={`M${tips[0]} L24 24 L${tips[1] ?? '24 24'}`} />
      {!!(mask & (mask - 1)) && <rect x="20" y="20" width="8" height="8" />}
    </svg>
  )
}

export default function Game({ sound }: { sound: boolean }) {
  const [run] = useState(loadRun)
  const [records, setRecords] = useState(run.records)
  const [index, setIndex] = useState(run.index)
  const [attempts, setAttempts] = useState(run.attempts)
  const [map, showMap] = useState<number>()
  const [help, showHelp] = useState(false)
  const [finale, setFinale] = useState(records.every(Boolean))
  const [hint, setHint] = useState<number>()
  const board = useRef<HTMLDivElement>(null)
  const advance = useRef<HTMLButtonElement>(null)
  const audio = useRef<AudioContext | null>(null)
  const level = levels[index]
  const { cells, target, source, cols, minimum, pairs, locked, portals, checkpoints, reverse } = level
  const history = attempts[index]
  const moves = history.length
  const clicks = tally(level,history)
  const {current, live, won} = stateOf(level,clicks)
  const frontier = records.indexOf(0)
  const complete = frontier < 0
  const sector = map ?? sectorOf(index)
  const guidance = [
    'Rotate the tiles to connect the bolt to the wolf.',
    'Locked cables stay in place. Build around them.',
    'Tiles marked ↶ turn counterclockwise.',
    'Connect the numbered tiles in order.',
    'Tiles with matching letters turn together.',
    'Power jumps between matching diamonds.',
    'Pass the numbers in order. Watch for reverse tiles.',
    'Link the numbers using the paired tiles.',
    'Link the portals. Matching letters rotate together.',
    'Use the portals to reach each number in order.',
    'All five rules are active. Follow the numbers.',
  ]
  const message = won ? (moves === minimum ? 'Perfect circuit!' : 'Power restored!') :
    hint != null ? 'Rotate the yellow tile.' : guidance[sector]

  useEffect(() => {
    try {
      // Keep the legacy scores readable and save the complete undo history
      // of unfinished boards only. Returning after a win resumes the campaign.
      const next = won ? (frontier === -1 ? 0 : frontier) : index
      const pending = attempts.map((h,i) => i===index && won ? [] : h)
      localStorage.setItem(storageKey, JSON.stringify(records))
      localStorage.setItem(saveKey, JSON.stringify({index:next,attempts:pending}))
    } catch { /* Session-only play. */ }
  },[records,attempts,index,won,frontier])

  useEffect(() => () => { void audio.current?.close() }, [])

  function buzz(success: boolean) {
    if (!sound || !window.AudioContext) return
    const ctx = audio.current ??= new AudioContext()
    const start = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(success ? 320 : 520, start)
    osc.frequency.exponentialRampToValueAtTime(success ? 1200 : 160, start + (success ? 0.18 : 0.04))
    gain.gain.setValueAtTime(0.08, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (success ? 0.36 : 0.08))
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(start + 0.4)
  }

  function update(chain:number[]) {
    setHint(undefined)
    setAttempts(attempts.map((h,i) => i===index ? chain : h))
  }

  function spin(i:number) {
    if (won) return
    update([...history,i])
    clicks[i]++
    const success = stateOf(level,clicks).won
    if (success) {
      const best = records.slice()
      best[index] = Math.min(best[index] || Infinity, moves+1)
      if (!complete && best.every(Boolean)) setFinale(true)
      setRecords(best)
      requestAnimationFrame(() => advance.current?.focus({preventScroll:true}))
    }
    buzz(success)
  }

  function start(next:number, restart=false) {
    if (won || restart) update([])
    setIndex(next)
    showMap(undefined)
    showHelp(false)
    setFinale(false)
    setHint(undefined)
    requestAnimationFrame(()=>board.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus({preventScroll:true}))
  }

  function tile(i: number) {
    return board.current?.querySelector<HTMLButtonElement>(`[data-cell="${i}"]`)
  }

  function moveFocus(e: KeyboardEvent, i: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -cols, ArrowDown: cols }[e.key]
    if (!step) return
    e.preventDefault()
    for (let j = i + step; j >= 0 && j < cells.length; j += step) {
      if (Math.abs(step) === 1 && Math.floor(j / cols) !== Math.floor(i / cols)) return
      const button = tile(j)
      if (button && !button.disabled) { button.focus(); return }
    }
  }

  return (
    <div className="game">
      {finale && complete ? <>
        <Champion moves={records.reduce((a,b)=>a+b,0)}/>
        <div className="game-controls">
          <button ref={advance} onClick={()=>{setFinale(false);showMap(0)}}><Grid2X2 size={16}/>Level map</button>
          <button onClick={()=>start(0,true)}>Play again<ArrowRight size={16}/></button>
        </div>
      </> : <>
      <div className="game-toolbar">
        <div>
          <span>{map === undefined ? 'Level ' + (index+1) : sector ? 'Sector ' + sector : 'Prologue'}</span>
          <strong>{sectors[sector]}</strong>
        </div>
        <button aria-pressed={map!==undefined} onClick={()=>{showMap(map===undefined ? sector : undefined); showHelp(false)}}>
          {map===undefined ? <><Grid2X2/>Level map</> : <><X/>Back</>}
        </button>
        {map===undefined && <button aria-label="How to play" aria-expanded={help} onClick={()=>showHelp(!help)}><CircleHelp/></button>}
      </div>
      <div className="game-meter">
        <progress value={records.filter(Boolean).length} max={levels.length} aria-label="Levels completed"/>
        {records.filter(Boolean).length} / {levels.length}
      </div>

      {map !== undefined ? <>
        <div className="game-controls">
          <button aria-label="Previous sector" disabled={!map} onClick={()=>showMap(map-1)}><ChevronLeft size={17}/></button>
          <select aria-label="Choose sector" value={map} onChange={e=>showMap(Number(e.target.value))}>
            {sectors.map((title,i)=><option key={i} value={i}>{i || 'Intro'} · {title}</option>)}
          </select>
          <button aria-label="Next sector" disabled={map===sectors.length-1} onClick={()=>showMap(map+1)}><ChevronRight size={17}/></button>
        </div>
        <div className="game-levels">
          {levels.slice(opening(map),opening(map+1)).map((_,n)=>{
            const i = opening(map)+n
            const closed = i >= 4 && !complete && i > frontier && !records[i]
            return <button key={i} aria-pressed={i===index} disabled={closed} onClick={()=>start(i)}
              aria-label={'Level '+(i+1)+(closed ? ', locked' : records[i] ? ', best '+records[i]+' moves' : '')}>
              <strong>{String(i+1).padStart(2,'0')}</strong>
              <span>{closed ? <LockKeyhole size={13}/> : records[i] ?
                <><Trophy size={13}/>{records[i]}</> : attempts[i].length ? 'Resume' : '—'}</span>
            </button>
          })}
        </div>
        <div className="game-controls">
          {complete ? <button className="game-next" onClick={()=>{setFinale(true);showMap(undefined)}}><Trophy size={16}/>My award</button> :
          <button className="game-next" onClick={()=>start(frontier)}>Continue · Level {frontier+1}<ArrowRight size={16}/></button>}
        </div>
      </> : <>
        {help && <RuleSheet level={level}/>}
        <div className="game-score">
          <span>Moves <b>{moves}</b></span>
          <span>Target <b>{minimum}</b></span>
          <span><Trophy size={14} aria-hidden="true"/> Best <b>{records[index] || '—'}</b></span>
        </div>
        <p className="game-instructions" role="status">{message}</p>
        <div ref={board} key={index} className="game-board" role="group" aria-label={'Circuit ' + (index + 1)}
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, maxWidth: `min(${Math.min(cols * 86, 430)}px, max(288px, (91dvh - 312px) * ${cols*cols/cells.length}))` }}>
          {cells.map((mask, i) => {
            const fixed = i === source || i === target
            const powered = live.has(i)
            const classes = `game-tile${powered ? ' game-live' : ''}${hint === i ? ' game-hint' : ''}`
            if (!mask) return <div key={i} className="game-block" />
            if (fixed) return (
              <div key={i} className={`${classes} game-terminal`} role="img"
                aria-label={i === source ? 'Bolt, output on the right' : 'Wolf, input on the left'}>
                <Cable mask={mask} turns={0} />
                {i === source ? (
                  <svg aria-hidden="true" viewBox="0 0 14 16"><path fill="currentColor" d="M7 0H12V2H11V4H10V6H14V8H12V10H10V12H8V14H6V16H3V14H4V12H5V10H6V9H1V7H3V5H4V3H6V1H7Z" /></svg>
                ) : <img alt="" src={wolf} />}
              </div>
            )
            const dirs = labels.filter((_, n) => current[i] & sides[n]).join(' and ')
            const link = pairs.findIndex(p=>p.includes(i))
            const warp = portals.findIndex(p=>p.includes(i))
            const stop = checkpoints.indexOf(i)
            const latch = locked.includes(i)
            const back = reverse.includes(i)
            const immobile = warp >= 0 || latch
            const letter = 'ABC'[link]
            const tag = latch ? 'Locked' : warp>=0 ? 'Portal '+(warp+1) : back ? 'Reverse' :
              stop>=0 ? 'Checkpoint '+(stop+1) : link>=0 ? 'Pair '+letter : ''
            const turns = link>=0 ? clicks[pairs[link][0]]+clicks[pairs[link][1]] : back ? -clicks[i] : clicks[i]
            const Pointer = back ? RotateCcw : RotateCw
            return (
              <button type="button" key={i} className={classes} data-cell={i} disabled={won || immobile}
                aria-label={['Row '+(1+Math.floor(i/cols)), 'column '+(1+i%cols), dirs, powered && 'powered', tag,
                  !immobile && (back ? 'Rotate counterclockwise' : 'Rotate clockwise')].filter(Boolean).join(', ')}
                onKeyDown={e => moveFocus(e, i)} onClick={() => spin(i)}>
                <Cable mask={mask} turns={turns}/>
                {tag && <span className={'socket-tag '+(latch ? 'lock' : back ? 'reverse' : warp>=0 ? 'portal p'+warp :
                  stop>=0 ? 'check' : 'pair l'+link)} aria-hidden="true">
                  {latch ? <LockKeyhole/> : back ? <RotateCcw/> : warp>=0 ? (warp ? '◇' : '◆') : stop>=0 ? stop+1 : letter}
                </span>}
                {hint === i && <Pointer aria-hidden="true" className="game-pointer"/>}
              </button>
            )
          })}
        </div>
        <div className="game-controls">
          <button onClick={()=>start(index,true)}><RotateCcw size={16}/>Restart</button>
          {won ? <button ref={advance} className="game-next"
            onClick={()=>complete && index===levels.length-1 ? setFinale(true) : start(complete ? index+1 : frontier)}>
            {complete && index===levels.length-1 ? 'My award' : 'Next level'}<ArrowRight size={16}/>
          </button> : <>
            <button disabled={!moves} onClick={()=>update(history.slice(0,-1))}><Undo2 size={16}/>Undo</button>
            <button onClick={e=>{
              const next = nextHint(level,clicks)
              setHint(next)
              if (e.detail===0 && next != null) tile(next)?.focus()
            }}><Lightbulb size={16}/>Hint</button>
          </>}
        </div>
      </>}
      </>}
    </div>
  )
}
