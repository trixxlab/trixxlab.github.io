import snapshot from './data/github.json' with { type: 'json' }

export type Repo = {
  name: string
  description: string
  url: string
  homepage: string
  language: string
  topics: string[]
  stars: number
  forks: number
  updatedAt: string
  pushedAt: string
  archived: boolean
  fork: boolean
  defaultBranch: string
}

export type Activity = {
  type: 'commit' | 'pr' | 'release'
  repo: string
  title: string
  url: string
  date: string
  ref: string
  author: string
  state: 'merged' | 'closed' | 'open' | ''
}

export type GithubData = {
  repos: Repo[]
  activity: Activity[]
  syncedAt: string
  releasesCheckedAt?: string
}

type User = { login: string }
type ApiRepo = {
  owner: User, private: boolean, name: string, description: string | null,
  html_url: string, homepage: string | null, language: string | null,
  topics?: string[], stargazers_count: number, forks_count: number,
  pushed_at: string | null, updated_at: string, archived: boolean,
  fork: boolean, default_branch: string,
}
type Commit = {
  sha: string, html_url: string, author: User | null,
  commit: { message: string, committer: { date: string } },
}
type Release = {
  name: string | null, tag_name: string, html_url: string, author: User,
  draft: boolean, published_at: string | null,
}
type Pull = {
  title: string, number: number, html_url: string, user: User | null,
  updated_at: string, state: 'open' | 'closed', pull_request: { merged_at: string | null },
}

const owner = 'trixxlab'
export const githubCacheKey = 'trixxlab:github:v1'
export const githubPollMinutes = 4
const limitKey = 'trixxlab:github:limit'
const ttl = githubPollMinutes * 60_000

// GitHub can send a relative Retry-After or an absolute Unix reset time.
// A successful request can also use up the last request in the quota.
function quotaDelay(res: Response) {
  const retry = res.headers.get('retry-after')
  const exhausted = res.headers.get('x-ratelimit-remaining') === '0'
  if (!retry && !exhausted && res.status !== 429 && res.status !== 403) return 0
  const now = Date.now()
  const after = retry && /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry ?? '') || 0
  const reset = exhausted ? Number(res.headers.get('x-ratelimit-reset')) * 1000 : 0
  const deadline = Math.max(after, reset)
  return deadline > now ? deadline + 1000 : now + 60_000
}

function project(repo: ApiRepo): Repo {
  return {
    name: repo.name,
    description: repo.description ?? '',
    url: repo.html_url,
    homepage: repo.homepage && /^https?:\/\//i.test(repo.homepage) ? repo.homepage : '',
    language: repo.language ?? '',
    topics: repo.topics ?? [],
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at ?? repo.updated_at,
    archived: repo.archived,
    fork: repo.fork,
    defaultBranch: repo.default_branch,
  }
}

// The build refreshes everything. A visitor only needs details for changed projects.
export async function downloadGithub(previous?: GithubData, token?: string, onLimit?: (until: number) => void, checkReleases = false): Promise<GithubData> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json' }
  if (token) headers.Authorization = `Bearer ${token}`
  let blockedUntil = 0

  async function get<T>(path: string) {
    if (Date.now() < blockedUntil) throw new Error('GitHub request quota exhausted')
    const res = await fetch(`https://api.github.com/${path}`, {
      headers, signal: AbortSignal.timeout(12_000), credentials: 'omit',
    })
    blockedUntil = quotaDelay(res)
    if (blockedUntil) onLimit?.(blockedUntil)
    if (res.status === 409 && path.includes('/commits?')) {
      // GitHub responds with 409 for a new repository without any commits.
      return { data: [] as T, next: false }
    }
    if (!res.ok) throw new Error(`GitHub (${res.status}) · ${path}`)
    return { data: await res.json() as T, next: !!res.headers.get('link')?.includes('rel="next"') }
  }

  const projects = new Map<string, Repo>()
  for (let page = 1; ; page++) {
    const { data, next } = await get<ApiRepo[]>(
      `users/${owner}/repos?type=owner&per_page=100&sort=full_name&page=${page}`,
    )
    for (const repo of data) {
      // Keep the portfolio itself out of its project rotation and activity feed.
      if (repo.name.toLowerCase() === owner + '.github.io') continue
      if (repo.private === false && repo.owner.login.toLowerCase() === owner) {
        projects.set(repo.name, project(repo))
      }
    }
    if (!next) break
  }
  const repos = [...projects.values()].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
  const activity: Activity[] = []

  if (repos.length) {
    // A single query includes external contributors' PRs in public repositories.
    const query = encodeURIComponent(`user:${owner} is:pr is:public`)
    const { data } = await get<{ items: Pull[], incomplete_results: boolean }>(
      `search/issues?q=${query}&sort=updated&order=desc&per_page=30`,
    )
    if (data.incomplete_results) throw new Error('GitHub returned incomplete results')
    for (const pr of data.items) {
      const repo = new URL(pr.html_url).pathname.split('/')[2]
      if (!projects.has(repo)) continue
      activity.push({
        type: 'pr', repo, title: pr.title, url: pr.html_url, date: pr.updated_at,
        ref: `#${pr.number}`, author: pr.user?.login ?? '',
        state: pr.pull_request.merged_at ? 'merged' : pr.state,
      })
    }
  }

  // A release can be published against an existing tag with no new push.
  // Recheck even quiet repositories periodically and on manual refresh.
  const checkedAt = previous?.releasesCheckedAt ?? previous?.syncedAt
  const inspectAll = checkReleases || !checkedAt || Date.now()-Date.parse(checkedAt) >= 3_600_000
  const cached = new Map(previous?.repos.map(repo => [repo.name, repo]))
  for (const repo of repos) {
    const old = cached.get(repo.name)
    const path = `repos/${owner}/${encodeURIComponent(repo.name)}`
    if (previous && old && old.pushedAt === repo.pushedAt && old.defaultBranch === repo.defaultBranch) {
      // Stars and forks can change updated_at without any new code or release.
      const statsChanged = old.stars !== repo.stars || old.forks !== repo.forks
      const reuseReleases = !inspectAll && (old.updatedAt === repo.updatedAt || statsChanged)
      activity.push(...previous.activity.filter(item => item.repo === repo.name &&
        (item.type === 'commit' || (reuseReleases && item.type === 'release'))))
      if (reuseReleases) continue
    } else {
      const commits = await get<Commit[]>(`${path}/commits?per_page=6`)
      for (const { sha, commit, html_url, author } of commits.data) {
        activity.push({
          type: 'commit', repo: repo.name, url: html_url, date: commit.committer.date,
          title: commit.message.split(/\r?\n/, 1)[0].trim() || sha.slice(0, 7),
          ref: sha.slice(0, 7), author: author?.login ?? '', state: '',
        })
      }
    }
    const releases = await get<Release[]>(`${path}/releases?per_page=3`)
    for (const release of releases.data) {
      if (release.draft || !release.published_at) continue
      activity.push({
        type: 'release', repo: repo.name, url: release.html_url, date: release.published_at,
        title: release.name || release.tag_name, ref: release.tag_name,
        author: release.author.login, state: '',
      })
    }
  }
  activity.sort((a, b) => b.date.localeCompare(a.date))
  const syncedAt = new Date().toISOString()
  return { repos, activity, syncedAt, releasesCheckedAt: inspectAll ? syncedAt : checkedAt }
}

let memory: GithubData | undefined
let pending: Promise<GithubData> | undefined
let quotaUntil = 0
let retryAt = 0
let failures = 0

function rememberLimit(until: number) {
  quotaUntil = until
  try { localStorage.setItem(limitKey, String(until)) } catch { /* The in-memory limit still applies. */ }
}

function quotaReset() {
  try {
    const stored = Number(localStorage.getItem(limitKey))
    if (Number.isFinite(stored)) quotaUntil = Math.max(quotaUntil, stored)
  } catch { /* Storage is optional. */ }
  return quotaUntil
}

export function initialGithub(): GithubData {
  const baseline = snapshot as GithubData
  let latest = memory ?? baseline
  try {
    const stored = JSON.parse(localStorage.getItem(githubCacheKey) || 'null') as GithubData | null
    if (stored && stored.syncedAt > latest.syncedAt && Date.parse(stored.syncedAt) <= Date.now() &&
        Array.isArray(stored.repos) && stored.repos.length > 0 && Array.isArray(stored.activity) &&
        stored.repos.every(repo => repo.url.startsWith(`https://github.com/${owner}/`) &&
          (!repo.homepage || /^https?:\/\//i.test(repo.homepage)) && Array.isArray(repo.topics)) &&
        stored.activity.every(item => item.url.startsWith(`https://github.com/${owner}/`))) {
      latest = stored
    }
  } catch {
    // Storage may be disabled or contain a truncated JSON value.
  }
  return latest
}

// Always check once on a first visit, even with a freshly built static page.
function expiresAt(data: GithubData) {
  return data === snapshot ? 0 : Date.parse(data.syncedAt) + ttl
}

export function nextGithubCheck(data = initialGithub()) {
  return Math.max(expiresAt(data), retryAt, quotaReset())
}

async function update(force: boolean) {
  const previous = initialGithub()
  const now = Date.now()
  if (!force && expiresAt(previous) > now) return previous
  if (quotaReset() > now || (!force && retryAt > now)) throw new Error('GitHub retry scheduled')
  try {
    const data = await downloadGithub(previous, undefined, rememberLimit, force)
    if (!data.repos.length) throw new Error('No public repositories returned')
    failures = 0
    retryAt = 0
    memory = data
    try {
      localStorage.setItem(githubCacheKey, JSON.stringify(data))
    } catch {
      // Keep using the in-memory cache.
    }
    return data
  } catch (error) {
    // Transient network errors back off independently of GitHub's hard limit.
    retryAt = Date.now() + Math.min(15, 2 ** failures++) * 60_000
    throw error
  }
}

async function sharedUpdate(force: boolean) {
  // Another visible tab may have completed the same poll while we waited.
  try {
    if (typeof window !== 'undefined' && window.navigator.locks) {
      return await window.navigator.locks.request(githubCacheKey, () => update(force))
    }
  } catch (error) {
    // Sandboxed previews may expose Web Locks but block access to them.
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error
  }
  return update(force)
}

export function refreshGithub(force = false): Promise<GithubData> {
  if (pending) return pending
  pending = sharedUpdate(force).finally(() => { pending = undefined })
  return pending
}
