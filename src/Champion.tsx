import { useEffect, useRef, useState } from 'react'
import { Check, Download } from 'lucide-react'
import './champion.css'

// Use a 300 × 200 pixel grid for the illustration, then typeset at print resolution.
const width = 600, height = 400, resolution = 4
type Brush = CanvasRenderingContext2D
const display = '"Jersey 10", monospace'
const mono = '"IBM Plex Mono", monospace'
const sans = '"Space Grotesk Variable", sans-serif'

function gradient(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const fill = c.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function glow(c: Brush, x: number, y: number, radius: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = light
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
}

function pixel(c: Brush, color: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

function spark(c: Brush, x: number, y: number, size: number, color = '#ffcb68') {
  glow(c, x, y, size * 2.5, color + '88')
  pixel(c, color, x - size + 1, y, size * 2 - 1)
  pixel(c, color, x, y - size, 1, size * 2 + 1)
  pixel(c, '#ffffed', x, y - 1, 1, 3)
}

// Each run of the trace travels horizontally, vertically or on a 45° diagonal.
function trace(c: Brush, color: string, x: number, y: number, ...path: number[]) {
  for (let i = 0; i < path.length; i += 2) {
    const dx = path[i], dy = path[i + 1]
    while (x !== dx || y !== dy) {
      pixel(c, color, x, y)
      x += Math.sign(dx - x)
      y += Math.sign(dy - y)
    }
  }
  pixel(c, color, x, y)
}

function sky(c: Brush) {
  // Repeatable stars and windows keep a player's card identical across exports.
  let seed = 204
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = gradient(c, 0, 160, '#080d28', '#171951', '#213090', '#7559cf', '#ff967f', '#161943')
  c.fillRect(0, 0, 300, 200)
  glow(c, 271, 72, 94, '#7636f1ac')
  glow(c, 168, 60, 75, '#0285e6a3')
  for (let x = 0; x < 300; x++) {
    const wave = 39 + Math.sin(x / 23) * 12 + Math.sin(x / 14) * 9
    const color = x > 228 ? '#f387ff' : '#3cfbff'
    for (let i = 0; i < 18; i++) {
      c.globalAlpha = (1 - i / 18) * (.07 + random() * .1)
      pixel(c, color, x, wave - i)
    }
  }
  c.globalAlpha = 1
  for (let i = 0; i < 660; i++) {
    const x = random() * 300, y = random() * 119
    pixel(c, ['#ffffff8c', '#9ad9ffa1', '#a795ff87', '#96c8ff41'][i % 4], x, y)
  }
  // Rows of illuminated towers descend toward the water.
  for (let row = 0; row < 3; row++) {
    for (let x = 1; x < 300;) {
      const w = Math.floor(random() * 8) + 4
      const y = Math.floor(116 + row * 11 - random() * 23)
      const wall = ['#6345a2', '#302670', '#171746'][row]
      const edge = ['#c379bc', '#6349ba', '#45348a'][row]
      pixel(c, wall, x, y, w, 147 - y)
      pixel(c, edge, x, y, 1, 147 - y)
      if (random() > .5) {
        pixel(c, wall, x + 1, y - 3, 3, 3)
        pixel(c, wall, x + 2, y - 10, 1, 9)
        pixel(c, '#ffb28e', x + 2, y - 10)
      }
      for (let u = x + 2; u < x + w - 1; u += 2) {
        for (let v = y + 2; v < 146; v += 3) {
          if (random() > .73) pixel(c, random() > .4 ? '#82eeff9c' : '#ffc693cc', u, v)
        }
      }
      x += w
    }
  }
  c.fillStyle = gradient(c, 146, 166, '#3435a0', '#0b1438')
  c.fillRect(0, 146, 300, 22)
  for (let i = 0; i < 180; i++) {
    pixel(c, i % 2 ? '#f696ff77' : '#67e7ff88', random() * 300, 146 + random() * 14, Math.ceil(random() * 9))
  }
  const night = c.createLinearGradient(32, 0, 181, 0)
  night.addColorStop(0, '#070c25f7')
  night.addColorStop(.63, '#0f1041e8')
  night.addColorStop(1, '#18155a00')
  c.fillStyle = night
  c.fillRect(0, 0, 300, 163)
  for (let i = 0; i < 160; i++) pixel(c, '#c6dcff30', 10 + random() * 143, 9 + random() * 142)
}

function orbit(c: Brush) {
  const x = 219, y = 81
  glow(c, x, y, 75, '#4ef9ffdc')
  c.fillStyle = gradient(c, y - 47, y + 48, '#edffff', '#9cfcff', '#50daff', '#7147ff')
  for (let j = -47; j <= 47; j++) {
    const half = Math.floor(Math.sqrt(47 * 47 - j * j))
    if (j < 10 || j % 4 !== 0) c.fillRect(x - half, y + j, half * 2 + 1, 1)
  }
  for (const [px, py, w] of [[225,41,12],[233,42,9],[242,49,6],[245,50,5],[178,75,10],[177,76,15],
    [246,66,15],[255,65,6],[236,77,8],[241,78,13],[230,79,10],[248,80,18],[174,87,20]]) {
    pixel(c, '#f4ffff61', px, py, w)
  }
  // A segmented halo carries signal traces from the skyline to the crown.
  for (const r of [49, 52, 57, 59]) {
    for (let i = 0; i < 720; i++) {
      if (r === 52 && i % 24 > 3 || r === 57 && i % 120 > 94 || r === 59 && i % 90 > 21) continue
      const t = i * Math.PI / 360
      pixel(c, r < 57 ? '#d4ffff' : '#ffde8e', x + r * Math.cos(t), y + r * Math.sin(t))
    }
  }
  for (let i = 0; i < 8; i++) {
    const t = Math.PI * i / 4
    spark(c, Math.round(x + 57 * Math.cos(t)), Math.round(y + 57 * Math.sin(t)), 3)
  }
  trace(c, '#66dcff', 288, 33, 282, 33, 275, 40, 275, 61, 269, 67)
  trace(c, '#ffb9cf', 290, 40, 286, 40, 280, 46, 280, 80, 287, 87, 287, 102)
  trace(c, '#70efff', 121, 13, 144, 13, 149, 18, 164, 18, 177, 31)
  trace(c, '#7285ef', 151, 11, 164, 11, 176, 23, 182, 23)
  trace(c, '#79ffff', 143, 130, 152, 130, 166, 116, 166, 104)
  for (const [px, py] of [[121,13],[151,11],[143,130],[275,61],[280,80],[287,102]]) {
    pixel(c, '#caffff', px - 1, py - 1, 3, 3)
    pixel(c, '#4551d3', px, py)
  }
  for (const [px, py, size] of [[146,48,3],[184,16,3],[252,19,3],[274,97,5],[143,114,3],[124,40,2],[102,126,2]]) {
    spark(c, px, py, size)
  }
  for (let j = 0; j < 5; j++) {
    const layer = 4 - j
    pixel(c, ['#ffffff','#83fdff','#3359ed','#102255','#080c24'][layer],
      175 - layer * 3, 157 + layer, 94 + layer * 6)
  }
  glow(c, 211, 157, 26, '#22c9ff93')
}

// Hand-cut crown with chased gold edges, dark recesses and three inset stones.
function crown(c: Brush, x: number, y: number) {
  glow(c, x, y + 10, 32, '#ffb732a6')
  const colors: Record<string, string> = {
    k: '#512047', b: '#9e432a', o: '#e57d20', g: '#ffba2d', y: '#ffec68',
    w: '#ffffd7', c: '#7dffff', a: '#00bffc', v: '#4332ae', p: '#e857ef',
  }
  // Each line runs from the tip at the outer edge toward the center stone.
  const half = [
    '                    w',
    '                   wy',
    '                  wyy',
    '                  gyg',
    ' k        w        og',
    'wyw      wyw      kwy',
    'ygyk      oy     kwyy',
    'ogygk    kogk   kwyyy',
    ' kgwgk   kogk  kwyygg',
    ' kogyyk  koggkkwygggo',
    '  kogywk kogykwygggob',
    '  kgogygykogyyggobkkk',
    '  koyggygoyyggobkkccc',
    '   koyggggggyobkcwccc',
    '   kygoobkbgobkccaacc',
    '    kogbwpvkgokaacaav',
    '    kygkppvkgobkvavvv',
    '    kygokvkoggbbkvvvk',
    '     kgggggyyggobkkko',
    '     kwwwwwwwwwwwwwww',
    '     koggyygggooogggo',
    '     kbbbbbbbbbbbbbbb',
    '     kkkkkkkkkkkkkkkk',
  ]
  half.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === ' ') continue
      const d = 20 - i
      pixel(c, colors[row[i]], x - d, y + j)
      pixel(c, colors[row[i]], x + d, y + j)
    }
  })
  spark(c, x, y + 1, 4, '#fff387')
  spark(c, x - 14, y + 19, 3, '#ffef90')
}

function frame(c: Brush) {
  c.fillStyle = gradient(c, 161, 197, '#192355', '#111838', '#0a0e25')
  c.fillRect(0, 161, 300, 39)
  trace(c, '#79588e', 7, 157, 78, 157, 82, 161, 288, 161)
  trace(c, '#ffd67b', 8, 159, 76, 159, 80, 163, 159, 163, 163, 159, 173, 159)
  trace(c, '#ffd67b', 270, 159, 280, 159, 284, 163, 291, 163)
  for (let j = 0; j < 2; j++) {
    c.save()
    if (j) { c.translate(300, 200); c.scale(-1, -1) }
    trace(c, '#281e46', 0, 0, 299, 0)
    trace(c, '#efac55', 1, 198, 1, 1, 298, 1)
    trace(c, '#8a4861', 3, 186, 3, 14, 14, 3, 286, 3)
    trace(c, '#f7d67f', 6, 178, 6, 19, 19, 6, 280, 6)
    trace(c, '#da8d48', 8, 112, 8, 101, 11, 98, 11, 62, 8, 59, 8, 27)
    trace(c, '#5a6098', 11, 57, 13, 59, 13, 74)
    trace(c, '#ffeba6', 9, 43, 9, 26, 26, 9, 48, 9)
    trace(c, '#ffeba6', 266, 9, 280, 9, 290, 19, 290, 30)
    for (let x = 138; x <= 158; x += 4) trace(c, '#ffdb72', x, 6, x + 3, 3)
    for (const x of [10, 289]) {
      for (let k = -6; k <= 6; k++) {
        const r = 6 - Math.abs(k)
        pixel(c, '#ffdc7f', x - r, 10 + k, 1 + r * 2)
        if (r > 0) pixel(c, '#622758', x - r + 1, 10 + k, r * 2 - 1)
        if (r > 2) pixel(c, k < 0 ? '#e5ffff' : '#25deff', x - r + 3, 10 + k, r * 2 - 5)
      }
    }
    c.restore()
  }
}

function landscape(c: Brush, atlas: HTMLImageElement) {
  const plane = document.createElement('canvas')
  plane.width = width / 2
  plane.height = height / 2
  const p = plane.getContext('2d')!
  sky(p)
  orbit(p)
  crown(p, 204, 12)
  frame(p)
  c.imageSmoothingEnabled = false
  c.drawImage(plane, 0, 0, width, height)
  c.save()
  c.imageSmoothingEnabled = true
  c.shadowBlur = 12 * resolution
  c.shadowColor = '#1f086f'
  const size = .54
  c.drawImage(atlas, 800, 455, 400, 455, 345, 76, 400 * size, 455 * size)
  c.restore()
}

function lettering(c: Brush, wordmark: HTMLImageElement, moves: number) {
  c.drawImage(wordmark, 42, 42, 137, 137 * 11 / 76)
  c.font = '500 16px ' + mono
  c.letterSpacing = '1px'
  c.fillStyle = '#b2ecff'
  c.fillText('CIRCUIT LINK', 211, 58)
  spark(c, 195, 51, 5)

  c.letterSpacing = '0px'
  c.font = '92px ' + display
  c.lineWidth = 6
  c.lineJoin = 'round'
  for (const [i, title] of ['Circuit', 'Sovereign'].entries()) {
    const y = 141 + 67 * i
    c.strokeStyle = '#120e2d'
    c.strokeText(title, 39, y + 5, 280)
    c.fillStyle = '#a14c35'
    c.fillText(title, 39, y + 5, 280)
    c.fillStyle = gradient(c, y - 56, y, '#ffffed', '#fff6aa', '#ffcf58', '#ffb83d')
    c.fillText(title, 39, y, 280)
  }
  spark(c, 78, 89, 8, '#fffab4')
  spark(c, 310, 174, 5, '#fffab4')
  c.font = '500 15px ' + mono
  c.letterSpacing = '1.6px'
  c.fillStyle = '#9decff'
  c.fillText('AWARDED TO', 42, 257)
  trace(c, '#529fd499', 160, 252, 270, 252, 280, 242, 296, 242)
  pixel(c, '#7beaff', 294, 240, 5, 5)
  c.letterSpacing = '0px'

  // Two hand-pixelled badges for the completion record and the sum of personal bests.
  const badges = [
    { x: 36, value: '204/204', label: 'CIRCUITS', color: '#ffcb5c',
      glyph: ['  #######  ', '###########', '# ####### #', '# ####### #', ' # ##### # ', '  #######  ', '    ###    ', '     #     ', '    ###    ', '   #####   '] },
    { x: 314, value: String(moves), label: 'BEST MOVES', color: '#6dfbff',
      glyph: ['    #####', '   ##### ', '   ####  ', '  ####   ', ' ########', '######## ', '   ####  ', '  ####   ', '  ###    ', ' ##      ', ' #       '] },
  ]
  for (const { x, value, label, color, glyph } of badges) {
    const size = 3
    glyph.forEach((row, i) => [...row].forEach((ch, j) => {
      if (ch === '#') pixel(c, i < 2 ? '#fffde2' : color, x + j * size, 342 + i * size, size, size)
    }))
    c.font = '700 28px ' + sans
    c.fillStyle = '#faffff'
    c.fillText(value, x + 43, 366, 107)
    const next = x + 53 + Math.min(c.measureText(value).width, 107)
    c.font = '500 17px ' + mono
    c.fillStyle = color
    c.fillText(label, next, 364, x + 245 - next)
  }
  spark(c, 294, 357, 7)
}

async function loadArtwork() {
  const atlas = new Image()
  atlas.src = './lab/loup.webp'
  const wordmark = new Image()
  wordmark.src = './wordmark.svg'
  await Promise.all([
    atlas.decode(), wordmark.decode(),
    document.fonts.load('92px ' + display), document.fonts.load('500 16px ' + mono),
    document.fonts.load('700 28px ' + sans),
  ])
  return { atlas, wordmark }
}

function artwork(canvas: HTMLCanvasElement, moves: number, atlas: HTMLImageElement, wordmark: HTMLImageElement) {
  const c = canvas.getContext('2d')!
  c.setTransform(resolution, 0, 0, resolution, 0, 0)
  c.letterSpacing = '0px'
  landscape(c, atlas)
  lettering(c, wordmark, moves)
  // Only restore the nameplate on each keystroke. No redraw of the full scene.
  const plate = c.getImageData(32 * resolution, 260 * resolution, 310 * resolution, 54 * resolution)
  return (name: string) => {
    c.putImageData(plate, 32 * resolution, 260 * resolution)
    c.save()
    c.beginPath()
    c.rect(32, 260, 310, 54)
    c.clip()
    c.font = '700 35px ' + sans
    const size = Math.max(24, Math.min(35, 35 * 290 / c.measureText(name).width))
    c.font = '700 ' + size + 'px ' + sans
    c.fillStyle = '#ffffff'
    c.fillText(name, 40, 298 - (35 - size) / 3, 290)
    c.restore()
  }
}

export function Champion({ moves }: { moves: number }) {
  const card = useRef<HTMLCanvasElement>(null)
  const [alias, setAlias] = useState('')
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, retry] = useState(0)
  const [saving, setSaving] = useState<'idle' | 'saving' | 'done' | 'failed'>('idle')
  const sign = useRef<(name: string) => void>(null)
  const player = alias.trim() || 'Player One'

  useEffect(() => {
    let active = true
    setState('loading')
    loadArtwork().then(({ atlas, wordmark }) => {
      if (!active) return
      sign.current = artwork(card.current!, moves, atlas, wordmark)
      setState('ready')
    }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [moves, attempt])
  useEffect(() => {
    if (state === 'ready') sign.current?.(player)
  }, [state, player])
  useEffect(() => {
    if (saving !== 'done') return
    const id = setTimeout(() => setSaving('idle'), 2400)
    return () => clearTimeout(id)
  }, [saving])

  function download() {
    const canvas = card.current!
    setSaving('saving')
    sign.current?.(player)
    canvas.toBlob(blob => {
      if (!blob) { setSaving('failed'); return }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'TrixxLab-Circuit-Sovereign.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      setSaving('done')
    }, 'image/png')
  }

  return <section className="champion" aria-labelledby="champion-title">
    <h3 id="champion-title">Circuit Sovereign</h3>
    <div className="champion-art" data-state={state}>
      <canvas ref={card} width={width * resolution} height={height * resolution}
        role="img" aria-label={'TrixxLab · Circuit Link. A holographic wolf howls beneath a golden crown. Circuit Sovereign awarded to ' +
          player + '. 204/204 circuits completed. Best moves total, ' + moves + '.'}/>
      {state === 'loading' && <span role="status">Creating your card…</span>}
      {state === 'error' && <button type="button" onClick={() => retry(attempt + 1)}>Retry loading your card</button>}
    </div>
    <div className="champion-tools">
      <label>Player name <span aria-hidden="true">(optional)</span>
        <input type="text" maxLength={20} autoComplete="off" spellCheck={false} value={alias}
          placeholder="Player One" onChange={event => setAlias(event.target.value)}/>
      </label>
      <button data-cue="download" type="button" disabled={state !== 'ready' || saving === 'saving'} onClick={download}>
        {saving === 'done' ? <Check size={18}/> : <Download size={18}/>}
        <span aria-live="polite">{saving === 'done' ? 'PNG ready' : saving === 'saving' ? 'Preparing…' : 'Download PNG'}</span>
      </button>
    </div>
    {saving === 'failed' && <span role="alert">Couldn’t create the PNG. Please try again.</span>}
  </section>
}

export default Champion
