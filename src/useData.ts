import { useCallback, useEffect, useState } from 'react'
import snapshot from './data/github.json'
import { githubCacheKey, initialGithub, nextGithubCheck, refreshGithub, type GithubData } from './github'

export function useData() {
  // Match the prerendered page until hydration, then adopt any fresher local data.
  const [data, setData] = useState(snapshot as GithubData)
  const [status, setStatus] = useState<'ok' | 'busy' | 'offline'>('ok')
  const [now, setNow] = useState(Date.parse(snapshot.syncedAt))
  const [nextCheck, setNextCheck] = useState(0)

  const refresh = useCallback(async (force = false) => {
    const latest = initialGithub()
    setData(latest)
    setNow(Date.now())
    if (!navigator.onLine) {
      setStatus('offline')
      setNextCheck(0)
      return
    }
    if (force || nextGithubCheck(latest) <= Date.now()) setStatus('busy')
    try {
      setData(await refreshGithub(force))
      setStatus(navigator.onLine ? 'ok' : 'offline')
    } catch {
      setStatus('offline')
    }
    setNow(Date.now())
    setNextCheck(nextGithubCheck())
  }, [])

  useEffect(() => {
    // Schedule relative to the actual sync, including manual refreshes and rate limits.
    if (!nextCheck) return
    const timer = window.setTimeout(() => {
      if (!document.hidden) void refresh()
    }, Math.max(1000, nextCheck - Date.now()))
    return () => clearTimeout(timer)
  }, [nextCheck, refresh])

  useEffect(() => {
    function check() { if (!document.hidden) void refresh() }
    function stored(event: StorageEvent) { if (event.key === githubCacheKey) check() }
    check()
    const minute = setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 60_000)
    window.addEventListener('storage', stored)
    window.addEventListener('online', check)
    window.addEventListener('offline', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(minute)
      window.removeEventListener('storage', stored)
      window.removeEventListener('online', check)
      window.removeEventListener('offline', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [refresh])
  return { data, status, now, refresh }
}
