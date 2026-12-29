import { test, expect } from '@playwright/test'
import { levels } from '../src/circuits'
import { readFile } from 'node:fs/promises'

test('the last circuit unlocks a personal, exportable award and preserves it on replay', async ({page}) => {
  await page.route('https://api.github.com/**',r => r.abort())
  await page.goto('/#scene')
  // Seed the completed prefix only in this isolated browser context.
  await page.evaluate(prefix=>{
    localStorage.setItem('trixxlab:connexion:v1',JSON.stringify(prefix))
  }, levels.slice(0,-1).map(l=>l.minimum))
  await page.getByLabel('Look at the moon').click()
  await page.getByLabel('Glowing wolf emblem').click()
  await expect(page.getByRole('group',{name:'Circuit 204',exact:true})).toBeVisible()
  await expect(page.getByText('Circuit Sovereign')).toHaveCount(0)
  await expect(page.locator('.socket-tag.reverse').first()).toBeVisible()
  await expect(page.locator('button:has(.socket-tag.lock)').first()).toBeDisabled()
  await expect(page.locator('.socket-tag.portal')).toHaveCount(4)
  await expect(page.locator('.socket-tag.pair')).toHaveCount(6)
  await expect(page.locator('.socket-tag.check')).toHaveCount(4)
  const hint = page.getByRole('button',{name:'Hint',exact:true})
  const turn = page.locator('.game-hint')
  for (let i=0; i<levels[203].minimum; i++) {
    await hint.click()
    await turn.click()
  }
  await expect(page.getByRole('heading',{name:'Circuit Sovereign'})).toBeVisible()
  await page.getByLabel(/Player name/).fill('Étoile')
  await expect(page.getByRole('img',{name:/Étoile.*204\/204/})).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button',{name:'Download PNG'}).click()
  const download=await pending
  expect(download.suggestedFilename()).toBe('TrixxLab-Circuit-Sovereign.png')
  const png = await readFile(await download.path())
  expect(png.toString('ascii',1,4)).toEqual('PNG')
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([2400,1600])
  await page.getByText('Play again',{exact:true}).click()
  await expect(page.getByRole('group',{name:'Circuit 1',exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Level map'}).click()
  await page.getByText('My award',{exact:true}).click()
  await expect(page.getByRole('heading',{name:'Circuit Sovereign'})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await page.reload()
  await page.getByLabel('Glowing wolf emblem').click()
  await expect(page.getByRole('heading',{name:'Circuit Sovereign'})).toBeVisible()
})
