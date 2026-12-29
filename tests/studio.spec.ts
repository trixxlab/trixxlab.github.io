import { expect, test, type Locator } from '@playwright/test'

async function activate(target: Locator, touch: boolean) {
  if (touch) await target.tap()
  else await target.click()
}

test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/**', route => route.fulfill({ status: 403 }))
  await page.goto('/')
  await expect(page.getByText('Offline lab')).toBeVisible()
})

test('les trois écrans des deux séries ouvrent leurs fiches', async ({ page, isMobile }) => {
  const screens = page.locator('.lab-monitor')
  const projects = [
    ['quackstage', 'cad2glb', 'larsen'],
    ['superaligned', 'sovereign-caldera-grove', 'last-light-engine'],
  ]
  for (const series of projects) {
    await expect(screens).toHaveCount(3)
    for (const [i, slug] of series.entries()) {
      await activate(screens.nth(i), isMobile)
      await expect(page).toHaveURL('/project-' + slug + '.html')
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(page).toHaveURL('/')
    }
    await activate(page.getByLabel('Switch screen projects'), isMobile)
  }
  await expect(screens.first()).toHaveAccessibleName(/Quackstage/)
})

test('cinq objets distincts révèlent le cadeau, conservé après rechargement', async ({ page, isMobile }) => {
  const chest = page.locator('.secret-game')
  const studio = page.locator('.lab-playfield')
  const hit = (name: string) => activate(page.getByRole('button', { name, exact: true }), isMobile)
  await activate(chest, isMobile)
  await expect(page.locator('.lab-object.hint')).toHaveCount(5)
  await hit('Desk lamp')
  await expect(studio).toHaveClass(/midnight/)
  await hit('Desk lamp')
  await expect(studio).not.toHaveClass(/midnight/)
  await expect(chest).toContainText('1/5')
  await hit('Drink coffee')
  await expect(studio).toHaveClass(/turbo/)
  await hit('Mix the potions')
  await hit('Squeeze the duck')
  await expect(chest).toContainText('4/5')
  await hit('Look at the moon')
  await expect(page.getByText('5 of 5 secrets found!')).toBeVisible()
  await page.reload()
  await expect(chest).toContainText('5/5')
  await activate(chest, isMobile)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download avatar' }).click()
  const avatar = await download
  expect(avatar.suggestedFilename()).toBe('TrixxLab-Wolf.png')
  expect(await avatar.failure()).toBeNull()
})

test('grand écran, dialogue et retour au labo avec Échap', async ({ page, isMobile }) => {
  await activate(page.getByLabel('Expand the lab'), isMobile)
  const studio = page.getByRole('dialog', { name: 'Lab in full view' })
  await expect(studio).toBeVisible()
  await activate(studio.getByLabel('Talk to the wolf'), isMobile)
  const speech = studio.locator('.studio-dialogue p')
  await expect(speech).toBeVisible()
  const first = await speech.innerText()
  await studio.getByText('What else?').click()
  await expect(speech).not.toHaveText(first)
  await page.keyboard.press('Escape')
  await expect(speech).toHaveCount(0)
  await expect(studio).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(studio).toHaveCount(0)
  await expect(page.getByLabel('Expand the lab')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('pause persistante et préférence système de réduction des mouvements', async ({ page, isMobile }) => {
  const studio = page.locator('.lab-playfield')
  await expect(studio).toHaveClass(/lab-still/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(studio).not.toHaveClass(/lab-still/)
  await activate(page.getByLabel('Pause animations'), isMobile)
  await expect(studio).toHaveClass(/lab-paused/)
  await expect(page.locator('.lab-world')).toHaveCSS('position','absolute')
  await expect(page.locator('.hand')).toHaveCSS('animation-play-state','paused')
  await activate(page.getByLabel('Talk to the wolf'), isMobile)
  await expect(page.locator('.studio-dialogue')).toHaveCSS('opacity','1')
  await page.reload()
  await expect(studio).toHaveClass(/lab-paused/)
  await activate(page.getByLabel('Resume animations'), isMobile)
  await expect(studio).not.toHaveClass(/lab-paused/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(studio).toHaveClass(/lab-still/)
})

test('vue immersive, cycles animés et navigation au clavier ou au toucher', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion:'no-preference' })
  await page.goto('/#scene')
  const lab = page.locator('.studio-expanded')
  await expect(lab).toBeFocused()
  const world = lab.locator('.lab-world')
  const names = await world.evaluate(e => e.getAnimations({subtree:true})
    .filter(a => a.playState === 'running').map(a => (a as CSSAnimation).animationName))
  expect(names).toEqual(expect.arrayContaining(['wolf-idle','typing','dev-looks','city-taxi',
    'ma-type','ma-rotate','ma-wave','fizz','spin-fan','hot-steam','ripple']))
  if (isMobile) {
    const viewport = lab.locator('.lab-viewport')
    const start = await viewport.evaluate(el => el.scrollLeft)
    await lab.getByRole('button',{name:'Wolf',exact:true}).tap()
    await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(start)
    await lab.getByRole('button',{name:'Screens',exact:true}).tap()
    await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeLessThan(start)
    await lab.locator('.monitor-1').tap()
  } else {
    await page.keyboard.press('Tab')
    await expect(lab.locator('.monitor-0')).toBeFocused()
    await page.keyboard.press('Enter')
  }
  await expect(page.locator('dialog[open]')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await expect(lab).toBeVisible()
})
