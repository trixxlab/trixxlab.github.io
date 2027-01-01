import { test, expect } from '@playwright/test'
import snapshot from '../src/data/github.json' with { type: 'json' }

test.beforeEach(async({page})=>{
  await page.route('https://api.github.com/**',r=>r.fulfill({status:403}))
  await page.goto('/')
  await expect(page.getByText('Offline lab')).toBeVisible()
})

test('spotlight, saved projects and compact view survive a reload', async({page})=>{
  const stage = page.locator('.showcase')
  await expect(stage.locator('h3')).toHaveText('Furious Toaster')
  await expect(stage.locator('.spot-demo')).toHaveAttribute('href','https://trixxlab.github.io/furious-toaster/')
  await stage.getByLabel('Next spotlight').click()
  await expect(stage.locator('h3')).toHaveText('Larsen')
  await stage.getByLabel('Next spotlight').click()
  await expect(stage.locator('h3')).toHaveText('Quackstage')
  await stage.getByLabel('Save Quackstage',{exact:true}).click()
  await page.getByRole('button',{name:'All projects'}).click()
  await page.getByLabel('List view').click()
  await page.reload()
  await page.getByText('Explore projects').click()
  await page.getByRole('button',{name:'Saved (1)'}).click()
  await expect(page.locator('.work-list h3')).toHaveText('Quackstage')
  await page.getByLabel('Unsave Quackstage').click()
  await page.getByRole('button',{name:'Show all', exact:true}).click()
  await page.getByLabel('Grid view').click()
  await expect(page.locator('.work-grid article')).toHaveCount(snapshot.repos.length)
})

test('Furious Toaster gallery, accessible demo and source links', async({page})=>{
  await page.getByLabel('Preview Furious Toaster').click()
  await expect(page).toHaveURL(/project-furious-toaster\.html$/)
  const project = page.locator('.project-detail')
  await expect(project.locator('.pd-overview p')).toContainText('reduced effects')
  await expect(project.getByRole('link',{name:'Open Blood Engine Showcase'})).toHaveAttribute('href','https://trixxlab.github.io/furious-toaster/play.html?showcase=inspect&quality=device')
  await expect(project.locator('.pd-links a:last-child')).toHaveAttribute('href','https://github.com/trixxlab/furious-toaster')
  for (const caption of ['Furious Toaster V6', 'Wireframe', 'Model workshop']) {
    await project.locator('.pd-thumbnails').getByLabel(caption).click()
    await expect.poll(()=>project.locator('.pd-photo img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0)
  }
})

test('quick search, photo gallery and switching projects keep a single history entry', async({page,isMobile})=>{
  if(isMobile) await page.getByLabel('Quick search',{exact:true}).tap()
  else await page.keyboard.press('Control+k')
  const box=page.getByRole('combobox',{name:'Quick search'})
  await expect(box).toBeFocused()
  await box.fill('Larsen')
  await box.press('Enter')
  await expect(page).toHaveURL(/project-larsen.html$/)
  await page.getByLabel('Enlarge image').click()
  const photos=page.locator('.pd-viewer')
  await expect(photos).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(photos.getByLabel('On stage')).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Escape')
  if (isMobile) {
    const cover=page.locator('.pd-photo')
    const bounds=(await cover.boundingBox())!
    const session=await page.context().newCDPSession(page)
    const point=(fraction:number)=>[{x:bounds.x+bounds.width*fraction,y:bounds.y+bounds.height/2}]
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(.75)})
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(.42)})
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await cover.tap()
    await expect(photos.getByLabel('Battle mode')).toHaveAttribute('aria-pressed','true')
    await page.keyboard.press('Escape')
  }
  await page.getByLabel('Next project',{exact:true}).click()
  await expect(page).toHaveURL(/project-quackstage.html$/)
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async(value:string)=>{document.body.dataset.clip=value}},configurable:true}))
  await page.getByRole('button',{name:'Copy clone command'}).click()
  await expect(page.locator('body')).toHaveAttribute('data-clip','git clone https://github.com/trixxlab/quackstage.git')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL('/')
})

test('the activity day filter can be cleared',async({page})=>{
  const bars=page.locator('.activity-bars button')
  await expect(bars).toHaveCount(14)
  await bars.first().click()
  await expect(bars.first()).toHaveAttribute('aria-pressed','true')
  await page.getByLabel('Clear day filter').click()
  await expect(bars.first()).toHaveAttribute('aria-pressed','false')
})

test('the level map switches circuits and marks the active level',async({page})=>{
  await page.getByLabel('Look at the moon').click()
  await page.getByLabel('Glowing wolf emblem').click()
  const map=page.getByRole('button',{name:/Level map/})
  const levels=page.locator('.game-levels button')
  await map.click()
  await expect(levels.first()).toHaveAttribute('aria-pressed','true')
  await expect(levels.nth(3)).toHaveAttribute('aria-pressed','false')
  await page.getByLabel('Next sector').click()
  await expect(levels.first()).toBeDisabled()
  await page.getByLabel('Previous sector').click()
  await levels.nth(1).click()
  await expect(page.getByRole('group',{name:'Circuit 2',exact:true})).toBeVisible()
  if (!await levels.first().isVisible()) await map.click()
  await expect(levels.first()).toHaveAttribute('aria-pressed','false')
  await expect(levels.nth(1)).toHaveAttribute('aria-pressed','true')
})

test('unfinished circuits survive reload and can be undone or restarted',async({page})=>{
  await page.getByLabel('Look at the moon').click()
  await page.getByLabel('Glowing wolf emblem').click()
  const score=page.locator('.game-score')
  const move=async()=>{
    await page.getByText('Hint',{exact:true}).click()
    await page.locator('.game-hint').click()
  }
  await expect(score).toContainText(/Moves\s*0/i)
  await move()
  await expect(score).toContainText(/Moves\s*1/i)
  await page.getByLabel('Close',{exact:true}).click()
  await page.reload()
  await page.locator('.moon-patch').click()
  await expect(page.getByRole('group',{name:'Circuit 1',exact:true})).toBeVisible()
  await expect(score).toContainText(/Moves\s*1/i)
  await page.getByRole('button',{name:/Undo/i}).click()
  await expect(score).toContainText(/Moves\s*0/i)
  await move()
  await page.getByText('Restart',{exact:true}).click()
  await expect(score).toContainText(/Moves\s*0/i)
})

test('the articulated wolf reacts to pointer movement and actually freezes on pause',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  const canvas=page.locator('canvas.wolf-rig[data-ready]')
  const pixels=()=>canvas.evaluate(n=>{
    const c=(n as HTMLCanvasElement).getContext('2d')!
    const bytes=c.getImageData(42,50,184,177).data
    let signature=0
    for(let i=0;i<bytes.length;i+=9)signature=(31*signature+bytes[i])|0
    return signature
  })
  const before=await pixels()
  await page.getByLabel('Talk to the wolf').hover()
  await expect(page.locator('.hologram')).toHaveClass(/alert/)
  await expect.poll(pixels).not.toEqual(before)
  await page.getByLabel('Pause animations').click()
  const still=await pixels()
  await page.mouse.move(20,40)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  expect(await pixels()).toEqual(still)
  await page.getByLabel('Resume animations').click()
  await expect.poll(pixels).not.toEqual(still)
  await page.getByLabel('Expand the lab').click()
  const download=page.waitForEvent('download')
  await page.getByLabel('Download the animated lab (MP4)').click()
  const video=await download
  expect(video.suggestedFilename()).toBe('TrixxLab-loop.mp4')
  expect(await video.failure()).toBeNull()
})
