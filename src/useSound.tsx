import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Music2, Repeat2, Volume2, VolumeX } from 'lucide-react'
import { LabMixer, defaults, type Levels, type TrackStatus } from './mixer'
import type { LabCue } from './labSounds'
import './sound.css'

function clickCue(el: HTMLElement): LabCue {
  if (el.dataset.cue) return el.dataset.cue as LabCue
  if (el.matches('.pin')) return el.ariaPressed === 'true' ? 'unsave' : 'save'
  if (el.matches('[download]')) return 'download'
  if (el.matches('[aria-label^="Close"],[aria-label^="Clear"]')) return 'close'
  if (el.matches('[aria-label^="Previous"],[aria-label="Back to top"]')) return 'back'
  if (el.matches('[aria-haspopup="dialog"],.open-finder,.pd-photo,.shelves button')) return 'open'
  if (el.matches('a,[aria-label^="Next"],[role="option"],.game-next')) return 'nav'
  if (el.hasAttribute('aria-expanded')) return el.ariaExpanded === 'true' ? 'close' : 'open'
  return 'click'
}

const key = 'trixxlab:sound'
function readLevels() {
  const values = { ...defaults }
  for (const channel of ['music','effects'] as const) {
    const value = localStorage.getItem(key + ':' + channel)
    if (value !== null && Number.isInteger(+value) && +value >= 0 && +value <= 100) values[channel] = +value
  }
  return values
}

export function useSound() {
  const [enabled, setEnabled] = useState(false)
  const [levels, setLevels] = useState(defaults)
  const [status, setStatus] = useState<TrackStatus>('idle')
  const [ready, setReady] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [open, setOpen] = useState(false)
  const mixer = useRef<LabMixer | null>(null)
  const control = useRef<HTMLDivElement>(null)
  const settings = useRef<HTMLButtonElement>(null)
  const restore = useRef(false)
  const last = useRef({ ...defaults })

  function apply(on: boolean, values: Levels) {
    restore.current = false
    setReady(false)
    try {
      if (on) mixer.current ??= new LabMixer(setStatus)
      mixer.current?.update(on, values)
    } catch { setUnavailable(true); return }
    setUnavailable(false)
    setEnabled(on)
    setLevels(values)
    try {
      localStorage.setItem(key, on ? 'on' : 'off')
      localStorage.setItem(key + ':music', String(values.music))
      localStorage.setItem(key + ':effects', String(values.effects))
    } catch { /* Keep session settings in memory. */ }
  }

  function play(cue: LabCue) { mixer.current?.play(cue) }

  useEffect(() => {
    let saved = defaults
    try {
      saved = readLevels()
      setLevels(saved)
      restore.current = localStorage.getItem(key) === 'on'
      setReady(restore.current)
      for (const channel of ['music','effects'] as const) last.current[channel] = saved[channel] || defaults[channel]
    } catch { /* First visit or private storage. */ }

    function gesture() {
      if (restore.current) apply(true, saved)
      else mixer.current?.resume()
    }
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.target.closest('.audio-control,.sound-btn')) return
      gesture()
      const el = event.target.closest<HTMLElement>('button,a')
      if (!el || el.matches(':disabled,.game-tile')) return
      const cue = clickCue(el)
      play(cue)
      // No animation clock is running in the still version of the lab.
      if (cue === 'moon' && el.closest('.lab-paused,.lab-still')) play('howl')
    }
    function keydown(event: KeyboardEvent) {
      if (event.target instanceof Element && event.target.closest('.audio-control,.sound-btn')) return
      if (event.repeat || ['Shift','Control','Alt','Meta','Tab'].includes(event.key)) return
      gesture()
      if (event.key === 'Escape' && document.querySelector('dialog[open]')) play('close')
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') play('open')
      if (event.target instanceof Element && event.target.matches('.finder input')) {
        if (event.key === 'Enter') play('open')
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') play('nav')
      }
    }
    function edit(event: Event) {
      if (event.target instanceof HTMLSelectElement) play('click')
      if (event.target instanceof HTMLInputElement && ['text','search'].includes(event.target.type)) play('type')
    }
    function howl() { play('howl') }
    function visibility() { mixer.current?.visibility() }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('lab:howl', howl)
    document.addEventListener('keydown', keydown, true)
    document.addEventListener('click', click, true)
    document.addEventListener('input', edit, true)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('lab:howl', howl)
      document.removeEventListener('keydown', keydown, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('input', edit, true)
      mixer.current?.dispose()
      mixer.current = null
    }
  }, [])

  useEffect(() => {
    if (!open) return
    function outside(e: Event) {
      if (e.target instanceof Node && !control.current?.contains(e.target)) setOpen(false)
    }
    function dismiss(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      settings.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', dismiss, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', dismiss, true)
    }
  }, [open])

  function adjust(channel: keyof Levels, value: number) {
    if (value) last.current[channel] = value
    // A visitor can opt into just one channel, including on the very first visit.
    const next = { ...(enabled ? levels : { music:0, effects:0 }), [channel]: value }
    apply(!!(next.music || next.effects), next)
  }
  function toggleAll() {
    apply(!enabled, levels.music || levels.effects ? levels : { ...last.current })
    if (!enabled) play('on')
  }

  const label = enabled ? 'Mute sound' : 'Enable sound'
  const playing = enabled && levels.music > 0 && status === 'playing'
  const speaker = enabled ? <Volume2 size={19}/> : <VolumeX size={19}/>
  const toggle = <button className="icon-btn sound-btn" title={label} aria-label={label}
    aria-pressed={enabled} onClick={toggleAll}>{speaker}</button>

  function slider(channel: keyof Levels, name: string) {
    const value = levels[channel]
    const audible = enabled && value > 0
    const action = (audible ? 'Mute ' : 'Enable ') + name.toLowerCase()
    return <div className={'mix-row ' + channel}>
      <button type="button" aria-label={action} title={action} onClick={() => {
        adjust(channel, audible ? 0 : value || last.current[channel])
        if (channel === 'effects' && !audible) play('on')
      }}>{audible ? <Volume2 size={17}/> : <VolumeX size={17}/>}</button>
      <label>{name}<span>{value}%</span>
        <input type="range" min="0" max="100" step="1" value={value}
          aria-label={name + ' volume'} aria-valuetext={value + '%'}
          style={{'--level': value + '%'} as React.CSSProperties}
          onChange={event => adjust(channel, Number(event.target.value))}
          onPointerUp={() => { if (channel === 'effects') play('click') }}
          onKeyUp={() => { if (channel === 'effects') play('click') }}/>
      </label>
    </div>
  }

  const panel = <div ref={control} className="audio-control">
    <button className="sound-btn icon-btn" aria-pressed={enabled} aria-label={label}
      title={label + ' · Pixel Drift'} onClick={toggleAll}>
      {playing ? <span className="audio-bars" aria-hidden="true"><i/><i/><i/><i/><i/></span> : speaker}
      <span className="track-label">{playing ? 'Pixel Drift' : enabled ? 'Lab audio' : ready ? 'Resume' : 'Sound off'}</span>
    </button>
    <button className="audio-settings" ref={settings} aria-label="Audio settings" title="Audio settings"
      aria-expanded={open} aria-controls={open ? 'audio-mix' : undefined} onClick={() => setOpen(!open)}><ChevronDown size={16}/></button>
    {open && <div className="audio-mix" id="audio-mix" role="group" aria-label="Lab audio">
      <div className="now-playing">
        <span className="album"><Music2 size={21}/></span>
        <div><strong>Pixel Drift</strong>
          <span role="status">{unavailable ? 'Audio unavailable' : ready ? 'Ready to resume' : !enabled ? 'Sound off' :
            !levels.music ? 'Music muted' : status === 'error' ? 'Track unavailable' :
              playing ? 'Playing on loop' : 'Loading…'}</span>
        </div>
        {status === 'error' && enabled ? <button onClick={() => apply(true, levels)}>Retry</button> : <Repeat2 size={18}/>}
      </div>
      {slider('music','Music')}
      {slider('effects','Sound effects')}
    </div>}
  </div>
  return { panel, toggle, play }
}
