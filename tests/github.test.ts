import { strict as assert } from 'node:assert'
import { test, type TestContext } from 'node:test'
import { downloadGithub, githubCacheKey, initialGithub, nextGithubCheck, refreshGithub } from '../src/github.ts'

const user = { login: 'trixxlab' }
const date = '2026-01-02T03:00:00Z'
const project = {
  owner: user, private: false, name: 'project', description: null, archived: false,
  html_url: 'https://github.com/trixxlab/project', homepage: 'javascript:example',
  language: null, stargazers_count: 7, forks_count: 1, updated_at: date,
  pushed_at: date, fork: false, default_branch: 'main',
}
const pr = {
  number: 2, html_url: project.html_url + '/pull/2', title: 'Update', user,
  updated_at: '2026-01-03T11:00:00Z', state: 'closed', pull_request: { merged_at: date },
}
const commit = {
  sha: '1234567890', html_url: project.html_url + '/commit/1234567890', author: user,
  commit: { committer: { date }, message: 'Title\r\n\r\nDescription' },
}
const release = {
  name: null, tag_name: 'v1', html_url: project.html_url + '/releases/tag/v1',
  published_at: date, draft: false, author: user,
}

test('pagination, public data, normalization and new empty repositories', async t => {
  const responses = [
    Response.json([{ ...project, name: 'empty', pushed_at: null }], {
      headers: { link: '<https://api.github.com/users/trixxlab/repos?page=2>; rel="next"' },
    }),
    Response.json([project, { ...project, name: 'private', private: true }, { ...project, name: 'TrixxLab.github.io' }]),
    Response.json({ items: [pr, { ...pr, html_url: 'https://github.com/trixxlab/private/pull/1' }] }),
    new Response(null, { status: 409 }), Response.json([]),
    Response.json([commit]), Response.json([release, { ...release, draft: true }]),
  ]
  const requests = t.mock.method(globalThis, 'fetch', async () => responses.shift())
  const { repos, activity } = await downloadGithub()
  assert.equal(requests.mock.callCount(), 7)
  assert.match(String(requests.mock.calls[1].arguments[0]), /&page=2$/)
  assert.deepEqual(repos.map(repo => repo.name), ['empty', 'project'])
  assert.equal(repos[1].homepage, '')
  assert.equal(repos[1].stars, 7)
  assert.equal(repos[1].forks, 1)
  assert.deepEqual(activity.map(item => item.ref), ['#2', '1234567', 'v1'])
  assert.equal(activity[0].state, 'merged')
  assert.equal(activity[1].title, 'Title')
  assert.equal(activity[2].title, 'v1')
})

function mockStorage(t: TestContext) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map([[githubCacheKey, '{broken']])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, next: string) => { store.set(key, next) },
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return store
}

test('rate limits protect the snapshot and block manual retries, then simultaneous polls share a request', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2030-01-01T00:00:00Z') })
  const store = mockStorage(t)
  const snapshot = initialGithub()
  const responses = [
    new Response(null, { status: 403, headers: {
      'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Date.now() / 1000 + 300),
    } }),
    Response.json([project]), Response.json({ items: [pr] }),
    Response.json([commit]), Response.json([release]),
    Response.json([{ ...project, stargazers_count: 8, forks_count: 9, updated_at: pr.updated_at }]),
    Response.json({ items: [] }),
    Response.json([{ ...project, pushed_at: pr.updated_at }]), Response.json({ items: [pr] }),
    Response.json([{ ...commit, sha: 'abcdefgh' }]), Response.json([]),
  ]
  const requests = t.mock.method(globalThis, 'fetch', async () => responses.shift())
  await assert.rejects(refreshGithub(), /403/)
  assert.deepEqual(initialGithub(), snapshot)
  await assert.rejects(refreshGithub(true), /retry scheduled/)
  assert.equal(requests.mock.callCount(), 1)
  assert.ok(nextGithubCheck() >= Date.now() + 300_000)
  t.mock.timers.tick(nextGithubCheck() - Date.now())
  const first = refreshGithub()
  assert.equal(first, refreshGithub())
  const data = await first
  assert.deepEqual(JSON.parse(store.get(githubCacheKey)!), data)
  assert.equal(nextGithubCheck(), Date.now() + 240_000)
  t.mock.timers.tick(239_999)
  assert.deepEqual(await refreshGithub(), data)
  assert.equal(requests.mock.callCount(), 5)
  t.mock.timers.tick(1)
  const fresh = await refreshGithub()
  assert.equal(requests.mock.callCount(), 7)
  assert.equal(fresh.repos[0].stars, 8)
  assert.equal(fresh.repos[0].forks, 9)
  assert.deepEqual(fresh.activity.map(item => item.type), ['commit', 'release'])
  const pushed = await refreshGithub(true)
  assert.equal(requests.mock.callCount(), 11)
  assert.deepEqual(pushed.activity.map(item => item.ref), ['#2', 'abcdefg'])
})

test('honours retry-after, backs off after failures, and keeps the last good data until recovery', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2030-02-01T00:00:00Z') })
  mockStorage(t)
  const snapshot = initialGithub()
  const responses = [
    new Response(null, { status: 429, headers: { 'retry-after': '90' } }),
    new Response(null, { status: 503 }),
    Response.json([]),
    Response.json([{ ...project, name: 'recovered' }]), Response.json({ items: [] }),
    Response.json([]), Response.json([]),
  ]
  const requests = t.mock.method(globalThis, 'fetch', async () => responses.shift())
  await assert.rejects(refreshGithub(), /429/)
  t.mock.timers.tick(89_000)
  await assert.rejects(refreshGithub(true), /retry scheduled/)
  assert.equal(requests.mock.callCount(), 1)
  t.mock.timers.tick(nextGithubCheck() - Date.now())
  await assert.rejects(refreshGithub(), /503/)
  assert.equal(nextGithubCheck(), Date.now() + 120_000)
  t.mock.timers.tick(120_000)
  await assert.rejects(refreshGithub(), /No public repositories/)
  assert.deepEqual(initialGithub(), snapshot)
  t.mock.timers.tick(240_000)
  assert.equal((await refreshGithub()).repos[0].name, 'recovered')
  assert.equal(nextGithubCheck(), Date.now() + 240_000)
})

test('a late release on an existing tag is discovered even without a new push', async t=>{
  t.mock.timers.enable({ apis:['Date'], now:Date.parse('2030-03-01T00:00:00Z') })
  const responses = [
    Response.json([project]), Response.json({ items:[] }), Response.json([commit]), Response.json([]),
    Response.json([project]), Response.json({ items:[] }),
    Response.json([project]), Response.json({ items:[] }), Response.json([release]),
  ]
  t.mock.method(globalThis,'fetch',async()=>responses.shift())
  const original = await downloadGithub()
  t.mock.timers.tick(55*60_000)
  const cached = await downloadGithub(original)
  assert.equal(cached.activity.length,1)
  t.mock.timers.tick(5*60_000)
  const next = await downloadGithub(cached)
  assert.deepEqual(next.activity.map(item=>item.ref),['1234567','v1'])
})
