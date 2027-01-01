import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, X } from 'lucide-react'
import type { Repo } from './github'
import { projects } from './projects'
import snapshot from './data/github.json'

export const profile = 'https://github.com/trixxlab'

// Newly discovered repositories can be shared immediately, before the next static build.
export function projectPath(name: string) {
  const key = name.toLowerCase()
  return snapshot.repos.some(repo => repo.name.toLowerCase() === key)
    ? './project-' + key + '.html'
    : './?project=' + encodeURIComponent(name)
}

export function projectInfo(repo: Repo) {
  const name = repo.name.toLowerCase()
  const info = Object.hasOwn(projects, name) ? projects[name] : null
  return {
    key: name, title: info?.title ?? repo.name,
    summary: info?.summary || repo.description || 'Explore this public TrixxLab repository on GitHub.',
    detail: info?.detail,
    tags: info?.tags ?? repo.topics.slice(0, 4),
    demo: info?.demo ?? repo.homepage,
    showcase: info?.showcase,
    language: info?.language ?? repo.language,
    cover: info?.cover ?? (info ? './img/' + name + '.webp' : './img/labo-mobile.webp'),
    coverAlt: info?.coverAlt ?? (info?.title ?? repo.name) + ' pixel art cover',
    category: info?.category ?? (repo.fork ? 'Fork' : repo.language || 'Project'),
  }
}

const shortDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })
const fullDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', dateStyle: 'long', timeStyle: 'short' })

export function When({ date, now }: { date: string; now: number }) {
  const time = new Date(date)
  const minutes = Math.max(0, Math.floor((now - time.valueOf()) / 60000))
  const days = Math.floor(minutes / 1440)
  const label = minutes < 1 ? 'just now' : minutes < 60 ? minutes + ' min ago' :
    minutes < 1440 ? Math.floor(minutes / 60) + ' hr ago' :
    days < 30 ? days + (days === 1 ? ' day ago' : ' days ago') : shortDate.format(time)
  return <time dateTime={date} title={fullDate.format(time) + ' UTC'}>{label}</time>
}

export function Modal({ title, children, close, extra }: {
  title: string; children: ReactNode; close: () => void; extra?: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="modal-heading" onCancel={event => {
    event.preventDefault()
    close()
  }} onClick={event => {
    if (event.target === dialog.current) close()
  }}>
    <div className="dialog-content">
      <div className="dialog-top">
        <h2 id="modal-heading">{title}</h2>
        {extra}
        <button className="icon-btn" onClick={close} aria-label="Close"><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function CopyButton({ value, label = 'Copy link' }: { value: string; label?: string }) {
  const [status, setStatus] = useState<'idle'|'ok'|'manual'>('idle')
  useEffect(() => {
    if (status !== 'ok') return
    const id = setTimeout(() => setStatus('idle'), 2400)
    return () => clearTimeout(id)
  }, [status])
  if (status === 'manual') return <label className="manual-copy">Copy this text
    <textarea readOnly value={value} autoFocus onFocus={e => e.currentTarget.select()} />
  </label>
  return <button data-cue="copy" className="flat" onClick={async () => {
    try { await navigator.clipboard.writeText(value); setStatus('ok') }
    catch { setStatus('manual') }
  }}>{status === 'ok' ? <Check size={16}/> : <Copy size={16}/>} <span aria-live="polite">{status === 'ok' ? 'Copied!' : label}</span></button>
}

export function PixelFolder() {
  return <svg viewBox="0 0 24 22" width="30" fill="none" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M1 3h8v2h3v1h9v12H1z" fill="#1485b7"/>
    <path d="M1 3h8v2h3v1h9v12H1z" stroke="#57ebff" strokeWidth="2"/>
    <path d="M3 9h20v7h-1v3H2v-5h1z" fill="#1fd7fb"/>
    <path d="M3 9h21v2H3z" fill="#96faff"/><path d="M1 18h21v2H1z" fill="#1984cc"/>
  </svg>
}
