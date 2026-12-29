import { test, expect } from '@playwright/test'

test('a visible lab picks up a push without a click or page reload', async ({page})=>{
  const date = '2035-02-02T10:00:00Z'
  await page.clock.install({time:new Date(date)})
  const owner = {login:'trixxlab'}
  let polls = 0
  await page.route('https://api.github.com/**',r=>{
    const url = new URL(r.request().url())
    const html_url='https://github.com/trixxlab/Fresh'
    const stamp = () => new Date(Date.parse(date)+polls*1000).toISOString()
    if(url.pathname.endsWith('/repos')) {
      polls++
      return r.fulfill({ json:[{ name:'Fresh', owner, private:false, html_url, homepage:null,
        description:'Demo',topics:[],stargazers_count:polls,forks_count:0,archived:false,language:'CSS',
        fork:false,updated_at:stamp(),pushed_at:stamp(),default_branch:'main' }] })
    }
    if(url.pathname.endsWith('/commits')) return r.fulfill({json:[{
      html_url:html_url+'/commit/'+polls, sha:'abcd123'+polls, author:owner,
      commit:{message:'Lab update '+polls,committer:{date:stamp()}}
    }]})
    return r.fulfill({json:url.pathname.endsWith('/issues') ? {items:[]} : []})
  })
  await page.goto('/')
  const latest = page.locator('.ticker-event')
  await expect(latest).toContainText('Lab update 1')
  await page.clock.fastForward(230_000)
  expect(polls).toBe(1)
  await page.clock.fastForward(11_000)
  await expect(latest).toContainText('Lab update 2')
  expect(polls).toBe(2)
})
