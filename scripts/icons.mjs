// Run with node scripts/icons.mjs. Each colored character represents one pixel.
import { mkdir, writeFile } from 'node:fs/promises'
import { crc32, deflateRawSync } from 'node:zlib'
import sharp from 'sharp'

const palette = {
  K: '#050822', N: '#152059', B: '#313987', d: '#505bb4',
  s: '#8096f6', S: '#b6d6ff', W: '#f5ffff',
  q: '#0064bc', c: '#00c6ff', C: '#57f7ff', i: '#c4ffff',
  v: '#5922b8', l: '#944bff', V: '#d094ff', L: '#efccff',
  p: '#b7288e', P: '#ff57c7', r: '#ffa6df',
  g: '#058678', G: '#3af29a', m: '#c4ffab',
  o: '#da5d18', a: '#ffa524', Y: '#ffe66b',
}
const icons = {
  flask: `
..........CC
..........ic..C
.......c
...........C
......SSSSSSSS
......WiSSsssd
.......WSBBBs
.......WSNBds....C
...C...WSNBds
..CiC..WSNBds
...C..SWNNBBds
.....SWNNNBBBds
....SWNNCCccBBds
...SWNCCiiCCCCcds
..SWCCiccccccCcqds
.SWiicccCcccccqcqds
.WWicccciCcccccqqqs
.WiCcccCcccccqqqqqs
.SCcccCccccqqqqqqqd
..Sccccqqqqqqqcccd
..dSSiiiiCCCCCCssd
...dddddddddddddd`,
  crystal: `
.........L
........LWL
.......LWiVV
...C..LWiVVVl
.....LWiiVVVll
....LWiiVVVVlll
...LWiiVVVVVllll
...WiiLLLLLLVVVVl
...WViiLLVVlllvvl..C
...WLViiLVVlllvvl.CiC
...LLVLiLVVllvvvl..C
...LVVLiLVVllvvvl
...VVllLLVVllvvvl
....LlvlLVVlvvvl
.....VvvLVVlvvl
......VvLVVvvl
...SSB.VLVVvl.Bss
.SSddNB.VLVl.BNddds
WiSBBNNNBVVBNNNBBssd
sidSSiiiiCCCCCCssdds
BdNBqqqqqqqqqqqqBNdB
..dssddddddddddddB`,
  dna: `
.iCCc............rrPp
.WiCc............rWPp
.WiCcGGGGGGGGGGGGrWPp
..iCCq..........rWPp
..CiCc..........rWPp
...WiCcVVVVVVVVrWPp
....WiCc......rWPp
.....WiCc....rWPp
......WiCcGGrWPp
.......CiCqrWPp
........CcrWPp
.........rWPpq
........rWPpiCq
.......rWPp.CiCq
......rWPpGGGCiCq
.....rWPp.....CiCq
....rWPp.......CiCq
...rWPpVVVVVVVVVCiCq
..rWPp...........iCcq
.rWPp............iCcq
.rWPpGGGGGGGGGGGGiCcq
.rPpp............iCcq`,
  chip: `
....Y..Y..Y..Y..Y
....a..a..a..a..a
..SSSSSSSSSSSSSSSSs
..Wddddddddddddddds
YaWdNNNNNNNNNNNNNBsYa
..WdNBBBBBBBBBBBNBs
..WdNBNNNNNNNNNBNBs
YaWdNBNmmNNNmmNBNBsYa
..WdNBmWWmNmWWmBNBs
..WdNBmGGGGGGGGBNBs
YaWdNBmGGGGGGGgBNBsYa
..WdNBNGGGGGGgNBNBs
..WdNBNNGGGGgNNBNBs
YaWdNBNNNGGgNNNBNBsYa
..WdNBNNNNgNNNNBNBs
..WdNBBBBBBBBBBBNBs
YaWdNNNNNNNNNNNNNBsYa
..SsBBBBBBBBBBBBBBd
..sssdddddddddddddd
....a..a..a..a..a
....Y..Y..Y..Y..Y`,
  microscope: `
..........ss
.........sdBs
........SSdBBs
.......WWSSdBBs
......WWSSsdBB
.....WWSSsdBd
....WWSSsdBSSSss
...WWSSsdBsCCcqds
...ssdBdBsiWCcqqds
....sdBB.SCccqSBds
...iiqB...sqqdSSBds
..iCcq........WSBds
...cq.........WSBds
..............WSBds
...GmG........WSBds
.WiiiCCiiiS...WSBds
.sddddddddd..WSBds
....NBB.....WSBds
...SSSSSSSSSSSsss
..WWSSSSSSSSssCCqds
..sdddddddddddddddd`,
  'test-tubes': `
.........G
....P...mG.......Y
...rP.....g...a
......G
.WSSSSS.WSSSSS.WSSSSS
.Sdsssd.Sdsssd.Sdsssd
..WNNs...WNNs...WNNs
..WNNs...WNNs...WNNs
..WNNs...WmGs...WNNs
..WrPs...WGGs...WNNs
..WPPs...WGGs...WYas
SSSSSSSSSSSSSSSSSSSSSS
WdBddBBddBddBBddBddBdd
SNWrPP...WmGG...WYaaBd
SNWPPp...WGGg...WYaoBd
SNiPPp...iGGg...iYaoBd
SNsPpp...sGgg...saooBd
SN.ss.....ss.....ss.Bd
SN..................Bd
SSSSSSSSSSSSSSSSSSSSSs
Wdddddddddddddddddddds
sBBBBBBBBBBBBBBBBBBBBd`,
  robot: `
.........CC
........CiCc
........CCCC
.........ss
.........ss
....WiiiiiiiiiiS
...WWWSSSSSSSSSSs
..WWSsssssssssssds
..WSsNNNNNNNNNNdds
iCWSNNKKKKKKKKNNdsCc
CcWSNKKCCKKKKCCNdscc
cqWSNKKiCKKKKiCNdsqq
cqWSNKKCCKKKKCCNdsqq
cqWSNKKKKKccKKKNdsqq
.qWSNNKKKKKKKKNNdsq
..SSsNNNNNNNNNNdds
..sSSWWSSSSSSSSssd
...sddssssssssdds
......BBddddBB
....SSSSSSSSSSSs
...WSsdcCCCCqdssd
...ssdddccccdddsd`,
  battery: `
......SSSSSS
......WSSSsd
...SSSSSSSSSSSS
..WiiiiiiiiiiSSd
..WSdddddddddsdd
..WsNNNNNNNNNBsd
..WsllllllYYvBsd
..WsVllllYWavBsd
..WsVlllYWavvBsd
..WsNNNYWaNNNBsd
..WsVlYWWYYYYBsd
..WslYWWWWWWaBsd
..WsYaaaaWWavBsd
..WsNNNNYWaNNBsd
..WsVllYWavvvBsd
..WsVlYWavvvvBsd
..WsllYavvvvvBsd
..WsNNNNNNNNNBsd
..WsBBBBBBBBBBsd
..WiiiiiiiiiiSsd
...sddddddddddd`,
}

const size = 24
function sprite(drawing) {
  const rows = drawing.trim().split('\n')
  const dx = Math.floor((size - Math.max(...rows.map(row => row.length))) / 2)
  const dy = Math.floor((size - rows.length) / 2)
  if (dx < 1 || dy < 1) throw Error('Sprite does not fit the grid')
  const grid = Array.from({ length: size }, () => Array(size).fill('.'))
  rows.forEach((row, y) => [...row].forEach((value, x) => {
    if (value === '.') return
    if (!palette[value]) throw Error('Unknown color ' + value)
    for (let j = dy + y - 1; j <= dy + y + 1; j++) {
      for (let i = dx + x - 1; i <= dx + x + 1; i++) {
        if (grid[j][i] === '.') grid[j][i] = 'K'
      }
    }
    grid[dy + y][dx + x] = value
  }))
  const paths = new Map()
  for (const [y, row] of grid.entries()) {
    for (const run of row.join('').matchAll(/([A-Za-z])\1*/g)) {
      const color = palette[run[1]]
      const path = `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`
      paths.set(color, (paths.get(color) ?? '') + path)
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">
${Array.from(paths, ([fill, d]) => `  <path fill="${fill}" d="${d}"/>`).join('\n')}
</svg>\n`)
}

// Reproducible ZIP with ASCII paths and DEFLATE compression.
function zip(files) {
  const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b }
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }
  const entries = []
  const index = []
  let offset = 0
  for (const [filename, source] of files) {
    const name = Buffer.from(filename)
    const data = deflateRawSync(source)
    const info = [u16(20), u16(0), u16(8), u16(0), u16(33), u32(crc32(source)),
      u32(data.length), u32(source.length), u16(name.length), u16(0)]
    const entry = Buffer.concat([u32(0x04034b50), ...info, name, data])
    entries.push(entry)
    index.push(Buffer.concat([u32(0x02014b50), u16(20), ...info, Buffer.alloc(10), u32(offset), name]))
    offset += entry.length
  }
  const directory = Buffer.concat(index)
  return Buffer.concat([...entries, directory, u32(0x06054b50), u32(0),
    u16(files.length), u16(files.length), u32(directory.length), u32(offset), u16(0)])
}

const files = [['README.txt', Buffer.from(`LAB 01

Eight lab icons drawn on a 24 × 24 pixel grid.
Each icon comes in PNG and SVG with a transparent background.

For crisp pixels, scale by a whole number and turn off smoothing.
On the web, use the CSS declaration "image-rendering: pixelated" for PNGs.

You may use, modify and redistribute these icons in your personal
or commercial projects. Credit is optional.
`)]]
const strip = []
const cell = size + 4
const directory = new URL('../public/packs/', import.meta.url)
await mkdir(new URL('png/', directory), { recursive: true })
for (const [name, drawing] of Object.entries(icons)) {
  const svg = sprite(drawing)
  const png = await sharp(svg).png().toBuffer()
  await writeFile(new URL(`png/${name}.png`, directory), png)
  files.push([`png/${name}.png`, png], [`svg/${name}.svg`, svg])
  strip.push({ input: png, left: strip.length * cell + 2, top: 2 })
}
await writeFile(new URL('labo.zip', directory), zip(files))
const sheet = await sharp({ create: {
  width: strip.length * cell, height: cell, channels: 4, background: '#00000000',
} }).composite(strip).png().toBuffer()
const preview = await sharp(sheet).resize({ height: cell * 4, kernel: 'nearest' }).png().toBuffer()
await writeFile(new URL('preview.png', directory), preview)
