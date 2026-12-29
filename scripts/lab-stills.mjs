// Capture the same animation frame for the link preview, project covers and X.
// Run after npm run build. Outputs stay in the directory given on the command line.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import sharp from 'sharp'

const root = resolve('dist')
const out = resolve(process.argv[2] || '.test-results/stills')
await mkdir(out, { recursive:true })

const presets = [
  { file:'TrixxLab-Banner.png', width:1500, height:500, stage:1500, x:0, y:0, logo:[45,175,456], wolf:.92 },
  { file:'partage.jpg', width:1200, height:630, stage:1300, x:-44, y:83, logo:[50,269,418], fade:true },
  { file:'labo.webp', width:2100, height:749, stage:2100, x:0, y:0 },
  { file:'labo-mobile.webp', width:980, height:540, stage:1515, x:-535, y:0 },
]

const browser = await chromium.launch({ channel:process.platform === 'win32' ? 'chrome' : undefined })
try {
  for (const {file,width,height,stage,x,y,logo,wolf=1,fade} of presets) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',locale:'en-US'})
    await page.route('**/*',route=>{
      const url = new URL(route.request().url())
      const path = resolve(root, url.pathname.slice(1) || 'index.html')
      if (url.hostname !== 'labo.local' || !path.startsWith(root+sep) || !existsSync(path)) return route.abort()
      return route.fulfill({ path })
    })
    await page.goto('http://labo.local/#ambiance')
    await page.waitForSelector('dialog[open] .lab-playfield.cinema canvas[data-ready]')
    await page.addStyleTag({ content:`
      .studio-expanded .lab-playfield.cinema {
        width:100vw; height:100vh; aspect-ratio:auto; overflow:hidden; background:#050819;
      }
      .studio-expanded .lab-world {
        width:${stage}px; top:${y}px; left:${x}px; right:auto; clip-path:none;
        mask-image:${fade ? 'linear-gradient(transparent, black 14%, black 82%, transparent)' : 'none'};
      }
      .lab-playfield .developer .hood { background-position:100% 100% !important }
      .lab-playfield .developer .hand { background-position:0 0 !important }
      .lab-playfield .hologram {transform:scale(${wolf}); transform-origin:50% 97%}
      ${logo ? `
        .lab-playfield.cinema::before {
          content:''; position:absolute; inset:0; z-index:20;
          background:radial-gradient(ellipse 395px 208px at 263px ${logo[1]+43}px,#1a144c72 0%,#06173a36 50%,transparent 85%),
            ${fade ? 'linear-gradient(90deg,#050819 1%,#050819f4 24%,#050819a6 37%,transparent 48%)' :
              'linear-gradient(90deg,#03051c35,#05071ea9 23%,#06052130 35%,transparent 44%)'};
        }
        .lab-playfield.cinema::after {
          content:''; position:absolute; z-index:21;
          left:${logo[0]}px; top:${logo[1]}px; width:${logo[2]}px; aspect-ratio:76/11;
          background:url('/wordmark.svg') no-repeat center / contain;
          filter:drop-shadow(0 6px 6px #000b) drop-shadow(0 0 18px #5048ff35);
        }` : ''}
    `})
    await page.evaluate(async ()=>{
      await Promise.all(['lab/studio.webp','lab/developer.webp','lab/loup.webp','wordmark.svg'].map(name=>{
        const img = new Image()
        img.src = '/'+name
        return img.decode()
      }))
      for (const track of document.querySelector('.lab-world').getAnimations({subtree:true})) {
        track.pause()
        track.currentTime = 2630
      }
      for (let frame=0;frame<4;frame++) await new Promise(resolve=>requestAnimationFrame(resolve))
    })
    const still = sharp(await page.screenshot({ animations:'allow', type:'png' }))
    const encoded = file.endsWith('.webp') ? still.webp({quality:96}) : file.endsWith('.jpg') ?
      still.jpeg({quality:95,chromaSubsampling:'4:4:4'}) : still.png({compressionLevel:9})
    await encoded.toFile(resolve(out,file))
    await page.close()
    console.log(file,width,height)
  }
} finally {
  await browser.close()
}
