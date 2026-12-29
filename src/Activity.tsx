import { useState } from 'react'
import { Activity as Pulse, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, GitCommitHorizontal, GitFork, GitPullRequest, RefreshCw, RotateCcw, Star, Tag, X } from 'lucide-react'
import { githubPollMinutes, type Activity, type GithubData } from './github'
import { When } from './ui'
import './activity.css'

const types = {
  commit: { label: 'Commit', icon: GitCommitHorizontal, group: 'Commits' },
  pr: { label: 'Pull request', icon: GitPullRequest, group: 'Pull requests' },
  release: { label: 'Release', icon: Tag, group: 'Releases' },
}
const filters = ['all', 'commit', 'pr', 'release'] as const

// In the overview, a run of commits should not hide releases and pull requests.
function highlights(items: Activity[]) {
  const seen = new Set<string>()
  return items.filter(item => {
    const key = item.type + '/' + item.repo
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function FeedStrip({ activity, now }: { activity: Activity[]; now: number }) {
  const [pos, setPos] = useState(0)
  const items = highlights(activity).slice(0, 12)
  if (!items.length) return null
  const at = pos % items.length
  const item = items[at]
  const Icon = types[item.type].icon
  return <aside className="ticker" aria-label="Latest updates">
    <div className="wrap">
      <a className="ticker-name" href="#activity"><Pulse size={21} strokeWidth={2.2}/>Latest activity</a>
      <a className={'ticker-event ' + item.type} href={item.url} target="_blank" rel="noreferrer" aria-live="polite" title={item.title}>
        <Icon size={20}/><b>{item.repo}</b>
        <span className="tick-message">{item.title}</span>
        <When date={item.date} now={now}/>
      </a>
      <div className="tick-controls">
        <button onClick={() => setPos((at + items.length - 1) % items.length)} aria-label="Previous activity"><ChevronLeft size={17}/></button>
        <button onClick={() => setPos((at + 1) % items.length)} aria-label="Next activity"><ChevronRight size={17}/></button>
      </div>
    </div>
  </aside>
}

export function EventList({ items, now }: { items: Activity[]; now: number }) {
  return <ul className="events">{items.map(event => {
    const { label, icon: Icon } = types[event.type]
    return <li key={event.url}>
      <a className={'event ' + event.type} target="_blank" rel="noreferrer" href={event.url}>
        <span className="event-icon"><Icon size={20}/></span>
        <span className="event-body">
          <span className="event-meta">
            <b>{event.repo}</b> {label} {event.ref} {event.state}
            {event.author && <span>@{event.author}</span>}
          </span>
          <span>{event.title}</span>
        </span>
        <When date={event.date} now={now}/><ArrowUpRight size={16}/>
      </a>
    </li>
  })}</ul>
}

// Keep day boundaries consistent with event timestamps, including during hydration.
const dayMs = 86_400_000
const dayCount = 14
const shortDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' })
const longDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', dateStyle: 'long' })
const eventDay = (item: Activity) => Math.floor(Date.parse(item.date) / dayMs)
const eventCount = (n: number) => n + (n === 1 ? ' loaded event' : ' loaded events')

function ActivityChart({ items, start, selected, select }: {
  items: Activity[]; start: number; selected: number | null; select: (day: number | null) => void
}) {
  const days = Array.from({ length: dayCount }, (_, i) => ({ day: start + i, count: 0 }))
  for (const item of items) {
    const bucket = days[eventDay(item) - start]
    if (bucket) bucket.count++
  }
  const maximum = Math.max(1, ...days.map(d => d.count))
  const total = days.reduce((sum, d) => sum + d.count, 0)
  return <div className="activity-chart" role="group" aria-label="Filter by day (UTC)">
    <div className="activity-range">
      <span>Last 14 days · UTC</span>
      {selected === null ? <span>{eventCount(total)}</span> :
        <button onClick={() => select(null)} aria-label="Clear day filter" title="Clear day filter">
          {shortDay.format(selected * dayMs)} · {days[selected - start].count} <X size={13}/>
        </button>}
    </div>
    <div className="activity-bars">
      {days.map(({ day, count }) => {
        const date = new Date(day * dayMs)
        return <button key={day} aria-label={longDay.format(date) + ' UTC, ' + eventCount(count)}
          aria-pressed={day === selected} onClick={() => select(day === selected ? null : day)}>
          <span className="day-track">
            {count > 0 && <span className="day-bar" style={{ height: 100 * count / maximum + '%' }}/>}
          </span>
          {date.getUTCDate()}
          <span className="day-tooltip" aria-hidden="true">{shortDay.format(date)} · {eventCount(count)}</span>
        </button>
      })}
    </div>
  </div>
}

export function ActivitySection({ data, now, status, refresh }: {
  data: GithubData; now: number; status: 'ok'|'offline'|'busy'; refresh: () => void
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all')
  const [repoName, setRepoName] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  const [limit, setLimit] = useState(5)
  const project = data.repos.some(repo => repo.name === repoName) ? repoName : ''
  const start = Math.floor(now / dayMs) - dayCount + 1
  const day = selected !== null && selected >= start && selected < start + dayCount ? selected : null
  const recent = data.activity.filter(item => !project || item.repo === project)
  // Keep the chart and type counts navigable when the other filter changes.
  const byType = recent.filter(item => filter === 'all' || item.type === filter)
  const byDay = recent.filter(item => day === null || eventDay(item) === day)
  const items = byDay.filter(item => filter === 'all' || item.type === filter)
  const repos = data.repos.filter(repo => !project || repo.name === project)
  const stars = repos.reduce((total, repo) => total + repo.stars, 0)
  const forks = repos.reduce((total, repo) => total + repo.forks, 0)

  function chooseDay(value: number | null) {
    setSelected(value)
    setLimit(5)
  }

  function reset() {
    setRepoName('')
    setFilter('all')
    chooseDay(null)
  }

  return <section className="wrap block" id="activity">
    <div className="section-title">
      <h2><Pulse/>GitHub activity</h2>
      <div className="sync-status" role="status">
        <span className="auto-sync" data-status={status} title="Checks public GitHub activity while this tab is visible. Retries automatically when available.">
          {status === 'offline' ? 'Auto retry' : <>Auto every {githubPollMinutes} min</>}
        </span>
        <span>{status === 'busy' ? 'Syncing…' : <>
          {status === 'offline' ? 'GitHub unavailable · Saved ' : 'Updated '}
          <When now={now} date={data.syncedAt}/>
        </>}</span>
        <button onClick={refresh} className="icon-btn" disabled={status === 'busy'} aria-label="Refresh GitHub" title="Refresh GitHub"><RefreshCw size={17}/></button>
      </div>
    </div>
    <div className="activity-box">
      <div className="activity-head">
        <div className="activity-toolbar">
          <div className="select-wrap">
            <select value={project} aria-label="Filter by repository" onChange={e => { setRepoName(e.target.value); setLimit(5) }}>
              <option value="">All repositories</option>
              {data.repos.map(r => <option key={r.name}>{r.name}</option>)}
            </select>
            <ChevronDown size={16}/>
          </div>
          <button onClick={reset} className="icon-btn" disabled={!project && filter === 'all' && day === null}
            aria-label="Reset filters" title="Reset filters"><RotateCcw size={17}/></button>
          <div className="totals">
            <span><Star size={16}/>{stars}<span className="metric-unit"> star{stars !== 1 ? 's' : ''}</span></span>
            <span><GitFork size={16}/>{forks}<span className="metric-unit"> fork{forks !== 1 ? 's' : ''}</span></span>
          </div>
        </div>
        <ActivityChart items={byType} start={start} selected={day} select={chooseDay}/>
        <div className="filters" role="group" aria-label="Activity type">
          {filters.map(key => (
            <button key={key} aria-pressed={key === filter} onClick={() => { setFilter(key); setLimit(5) }}>
              {key === 'all' ? 'All' : types[key].group}
              <span>{key === 'all' ? byDay.length : byDay.filter(item => item.type === key).length}</span>
            </button>
          ))}
        </div>
      </div>
      <EventList items={items.slice(0, limit)} now={now}/>
      {!items.length && <p className="no-results">No loaded events match these filters.</p>}
      {limit < items.length && <button className="more flat" onClick={() => setLimit(limit + 8)}>Show more <ChevronDown size={17}/></button>}
    </div>
  </section>
}
