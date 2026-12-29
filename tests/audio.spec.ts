import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/**', route => route.fulfill({ status: 403 }))
})

test('Pixel Drift loads on demand, loops, and the moon triggers a wolf call', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const musicRequests: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/audio/pixel-drift.mp3')) musicRequests.push(request.url())
  })
  // Observe real playback without stubbing the network, decoder or audio graph.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
      start.apply(this, args)
      const duration = this.buffer?.duration ?? 0
      if (this.loop && duration > 170) performance.mark('music-loop')
      if (!this.loop && duration > 1.8 && duration < 2.8) performance.mark('wolf-call')
    }
  })
  await page.goto('/')
  await expect(page.getByText('Offline lab')).toBeVisible()
  const sound = page.locator('header .sound-btn')
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(musicRequests).toEqual([])
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  const played = (name: string) => page.evaluate(key => performance.getEntriesByName(key, 'mark').length, name)
  await expect.poll(() => played('music-loop')).toBeGreaterThan(0)
  expect(musicRequests.length).toBeGreaterThan(0)
  const previous = await played('wolf-call')
  await page.getByLabel('Talk to the wolf').click()
  await page.getByText('What else?').click()
  await page.getByLabel('Look at the moon').click()
  await expect.poll(() => played('wolf-call')).toBeGreaterThan(previous)
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
})

test('music and effect levels fit the viewport and persist independently', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Offline lab')).toBeVisible()
  await page.locator('header .sound-btn').click()
  const settings = page.locator('header').getByRole('button', { name: 'Audio settings' })
  const music = page.getByRole('slider', { name: 'Music volume' })
  const effects = page.getByRole('slider', { name: 'Sound effects volume' })
  await settings.click()
  await expect(music).toBeInViewport({ ratio: 1 })
  await expect(effects).toBeInViewport({ ratio: 1 })
  await music.press('Home')
  await music.press('ArrowRight')
  await effects.press('Home')
  await effects.press('ArrowRight')
  await effects.press('ArrowRight')
  const levels = await Promise.all([music.inputValue(), effects.inputValue()])
  expect(levels[0]).not.toBe(levels[1])
  await page.keyboard.press('Escape')
  await expect(music).toBeHidden()
  await page.reload()
  await expect(page.getByText('Offline lab')).toBeVisible()
  await settings.click()
  await expect(music).toHaveValue(levels[0])
  await expect(effects).toHaveValue(levels[1])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('effects alone work with reduced motion and stay independent from music', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => {
    if (request.url().includes('/audio/')) requests.push(new URL(request.url()).pathname)
  })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
      start.apply(this, args)
      if (this.loop) performance.mark('music')
      else if ((this.buffer?.duration ?? 0) > 1.8) {
        performance.mark('howl')
        this.addEventListener('ended', () => performance.mark('ended'))
      } else performance.mark('effect')
    }
  })
  await page.goto('/')
  await expect(page.getByText('Offline lab')).toBeVisible()
  await page.getByLabel('Audio settings').click()
  await page.getByRole('button', { name:'Enable sound effects' }).click()
  await expect(page.getByLabel('Music volume')).toHaveValue('0')
  await page.keyboard.press('Escape')
  const count = (name:string) => page.evaluate(key => performance.getEntriesByName(key, 'mark').length, name)
  await page.getByLabel('Look at the moon').click()
  await expect.poll(() => count('howl')).toBe(1)
  await page.locator('header .sound-btn').click()
  await expect.poll(() => count('ended'), { timeout:1600 }).toBe(1)
  const prior = await count('effect')
  await page.getByLabel('Squeeze the duck').click()
  expect(await count('effect')).toBe(prior)
  await page.locator('header .sound-btn').click()
  await page.getByLabel('Squeeze the duck').click()
  expect(await count('effect')).toBeGreaterThan(prior)
  expect(requests).toContain('/audio/howl.mp3')
  expect(requests).not.toContain('/audio/pixel-drift.mp3')
  expect(await count('music')).toBe(0)
})
