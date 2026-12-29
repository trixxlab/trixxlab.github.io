// Render a silent, repeatable loop from the actual built lab without network access.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const root = resolve('dist')
const output = resolve(process.argv[2] || 'TrixxLab.mp4')
if (existsSync(output)) throw new Error('Choisis un autre nom de fichier. ' + output + ' existe déjà.')
const fps = 48
const seconds = 16
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1560, height: 749 }, reducedMotion: 'no-preference', locale: 'en-US' })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const file = resolve(root, url.pathname.slice(1) || 'index.html')
    return url.hostname === 'labo.local' && file.startsWith(root + sep) && existsSync(file)
      ? route.fulfill({ path: file }) : route.abort()
  })
  await page.goto('http://labo.local/#ambiance')
  await page.waitForSelector('dialog[open] .lab-playfield.cinema')
  await page.evaluate(async () => {
    await Promise.all(['studio','loup','developer'].map(name => {
      const img = new Image()
      img.src = '/lab/' + name + '.webp'
      return img.decode()
    }))
    if (document.activeElement?.tagName !== 'DIALOG') throw new Error('Un contrôle masque la scène.')
  })
  await page.waitForSelector('canvas[data-ready]')
  // Each CSS animation completes an integer number of cycles over the same timeline.
  const frames = seconds * fps
  await page.evaluate(length => {
    const scene = document.querySelector('.lab-world')
    const tracks = scene.getAnimations({subtree:true}).map(a => {
      const {duration, direction, iterations} = a.effect.getTiming()
      a.pause()
      const period = duration * (direction.startsWith('alternate') ? 2 : 1)
      const loops = Math.max(1, Math.round(length / period))
      return {a, span: iterations === Infinity ? period * loops : duration}
    })
    if (!tracks.some(({a}) => a.animationName === 'wolf-idle')) throw new Error('Loup non animé')
    window.draw = t => { for (const {a,span} of tracks) a.currentTime = t * span }
  }, seconds * 1000)
  const ffmpeg = spawn('ffmpeg', [
    '-hide_banner','-loglevel','error','-n','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-an','-vf','pad=1560:750:0:0:color=0x020412',
    '-pix_fmt','yuv420p','-c:v','libx264','-preset','medium','-crf','15','-movflags','+faststart',output,
  ], {stdio: ['pipe','inherit','inherit'],windowsHide:true})
  const done = once(ffmpeg, 'close')
  try {
    await once(ffmpeg,'spawn')
    for (let i=0; i<frames; ++i) {
      // Briefly catch the wolf's attention without covering the view.
      if (i===fps*3) await page.mouse.move(1320,240)
      if (i===fps*4) await page.mouse.move(1340,390)
      if (i===fps*6) await page.mouse.move(-5,-5)
      await page.evaluate(async t => {
        window.draw(t)
        await new Promise(resolve => requestAnimationFrame(resolve))
      }, i / frames)
      const image = await page.screenshot({ type: 'jpeg', quality: 98, animations:'allow' })
      if (!ffmpeg.stdin.write(image)) await once(ffmpeg.stdin, 'drain')
      if (i%48 === 0) console.log(i + '/' + frames)
    }
  } finally {
    ffmpeg.stdin.end()
  }
  if ((await done)[0] !== 0) throw new Error('Échec du rendu vidéo')
  console.log(output)
} finally {
  await browser.close()
}
