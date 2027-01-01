import { useId, type CSSProperties } from 'react'
import './monitor.css'

// Each display is drawn in its own pixel grid. The lab supplies the perspective
// and the interactive hit areas, the SVG only covers the face of the monitor.
const rows = Array.from({ length: 16 }, (_, i) => i)
const codeColors = ['#21baff', '#66efff', '#ff88db', '#bb90ff', '#ffd69e', '#81f4bd']

function codeLines(width: number) {
  const paths = codeColors.map(() => '')
  rows.forEach(i => {
    let x = 5 * [0, 0, 1, 2, 1, 2, 2, 0][i % 8]
    const end = width - (i * 13 + 19) % 38
    for (let j = 0; x < end; j++) {
      const length = Math.min(end - x, 5 + (i * 17 + j * 7) % 18)
      paths[(i * 5 + j * 3 + j * j) % 6] += 'M' + x + ' ' + (i * 7) + 'h' + length
      x += length + 3
    }
  })
  return paths.map((d, i) => <path key={i} stroke={codeColors[i]} strokeWidth="2.6" d={d}/>)
}
const wideCode = codeLines(104)
const narrowCode = codeLines(87)

function Editor({ sound }: { sound: boolean }) {
  const clip = useId()
  const lines = sound ? narrowCode : wideCode
  return <g>
    <defs>
      <clipPath id={clip}><rect x="0" y="-4" width="125" height={sound ? 70 : 109}/></clipPath>
      <clipPath id={clip + 'w'}><rect x="39" y="82" width="117" height="34"/></clipPath>
    </defs>
    <path d="M5 5h16m4 0h8m6 0h21m5 0h4m52 0h28m4 0h5" stroke="#218abb" strokeWidth="3"/>
    <path d="M28 10v111M3 121h158" stroke="#134378" strokeWidth="2"/>
    <path d="M5 125h36m5 0h6m4 0h8m62 0h31" stroke="#289de8" strokeWidth="2"/>
    <path d={rows.map(i => 'M' + (i % 5 ? 10 : 4) + ' ' + (14 + i * 6) + 'h' + (6 + i * 5 % 10)).join('')} stroke="#239dda" strokeWidth="2.5"/>
    <path d="M4 13h3M4 43h3M4 73h3M4 103h3M4 116h14" stroke="#6debff" strokeWidth="3"/>
    <g transform="translate(36 14)" clipPath={'url(#' + clip + ')'}>
      <g className="ma-code">
        {lines}
        <g transform="translate(0 112)">{lines}</g>
      </g>
      <rect x="-5" y="46" width="130" height="9" fill="#387bf6" opacity=".22"/>
      <path className="ma-caret" d="M65 46v8" stroke="white" strokeWidth="3"/>
    </g>
    {sound ? <>
      <path d="M38 81H157V117H38Z" fill="#041439" stroke="#1b83dd" strokeWidth="1.5"/>
      <path d="M39 99h117M77 82v34m40 0V82" stroke="#153575" strokeWidth="1"/>
      <g clipPath={'url(#' + clip + 'w)'}>
        <path className="ma-wave" d={'M39 99' + wave + wave + wave} fill="none" stroke="#3afffe" strokeWidth="3" strokeLinejoin="round"/>
      </g>
      <g transform="translate(120 12)" className="ma-icon">
        <path d="M7 18h6v-5h7v7h6v7h-5v7H9v-3H4v-9h3Z" fill="#ff579a"/>
        <path d="M10 26h3v-4h3v-4h4v-4h4v-4h4V6h4V2h6v7h-5v4h-5v4h-4v4h-4v4h-4v4h-6Z" fill="#ffabb9"/>
        <path d="M9 29h5v-4H9Zm8-7h4v-4h-4Z" fill="#35154b"/>
        <path d="M4 20h4v4H4ZM29 4h3V1h5v3h-4v4h-4Z" fill="#fff1df"/>
      </g>
    </> : <g transform="translate(119 15)">
      <rect x="-4" y="-3" width="47" height="43" fill="#06143c" stroke="#214993" strokeWidth="1.5"/>
      <g className="ma-icon ma-bob">
        <path d="M5 13h4v-3h14v4h3v12h6v-4h5v10h-4v4H9v-4H5Z" fill="#ffbd25"/>
        <path d="M6 13h15v3h2v10h6v3H9v-7H6Z" fill="#fff06c"/>
        <path d="M1 18h9v5H1Zm20 11h10v4H21Z" fill="#ff8a2f"/>
        <path d="M11 14h4v4h-4Zm-7-3V8h5V1h13v7h6v3Z" fill="#050a20"/>
        <path d="M9 6h13v2H9Z" fill="#925efa"/>
      </g>
    </g>}
  </g>
}

// One 60px period, tiled across the scope. It moves independently of the editor.
const wave = 'l3 -4 3 9 3 -6 3 3 3 -13 3 24 3 -15 3 5 3 -3 3 1 3 -4 3 5 3 -8 3 13 3 -5 3 -2 3 -1 3 4 3 -5 3 2'

// Sample a quarter-turn of a cube around the world Y axis, project from
// a 30-degree elevated camera, then let CSS interpolate the matching edges.
function cube(angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const points = Array.from({length: 8}, (_, i) => {
    const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1
    const depth = x * s + z * c
    const scale = 154 / (8 - depth * 0.866 + y * 0.5)
    return (78 + (x * c - z * s) * scale).toFixed(1) + ' ' +
      (39 + (0.866 * y + depth * 0.5) * scale).toFixed(1)
  })
  const path = (indices: number[]) => 'M' + indices.map(i => points[i]).join('L')
  return path([0,1,5,4,0,2,3,7,6,2]) + path([1,3]) + path([5,7]) + path([4,6])
}

const startAngle = Math.PI / 4
const perspectives = Object.fromEntries(Array.from({ length: 9 }, (_, i) =>
  ['--ma-p' + i, 'path("' + cube(startAngle + i * Math.PI / 16) + '")'])) as CSSProperties

// A repeating low-poly height field. Fainter distant ridges move at a different speed.
const heights = [4, 9, 21, 28, 16, 5, 6, 14, 8, 3, 5, 13, 26, 29, 18, 8, 3, 7, 11, 6]
function elevation(z: number) {
  return Array.from({ length: 41 }, (_, i) => {
    const height = heights[(i + z * 2) % heights.length] * (1 - 0.14 * z)
    return [i * 10, Math.round(108 - height + z * 3)].join(' ')
  })
}
const ridges = [0,1,2,3].map(elevation)
const mesh = ridges.map(row => 'M' + row.join('L')).join('') +
  ridges[0].map((_, i) => 'M' + ridges.map(row => row[i]).join('L')).join('')

function Model() {
  const id = useId()
  return <>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="200" spreadMethod="repeat">
        <stop stopColor="#0deffe"/><stop offset=".28" stopColor="#18caff"/>
        <stop offset=".59" stopColor="#ad63ff"/><stop offset=".78" stopColor="#fa9eff"/>
        <stop offset="1" stopColor="#0deffe"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="#199eea" strokeWidth="3">
      <path strokeDasharray="2 5" d="M6 9v58M13 9v58M145 9v58"/>
      <path d="M153 10h43m-43 7h30m-30 7h17m-17 7h35m-35 7h24m-24 7h44m-44 7h15m-15 7h26"/>
      <path stroke="#6cfcff" d="M153 10h11m-11 20h4m-4 14h14M5 124h28m4 0h16m100 0h19m4 0h18"/>
      <path d={cube(startAngle)} className="ma-cube" style={perspectives} stroke="#48f5ff" strokeWidth="2.6" strokeLinejoin="round"/>
      <g stroke={'url(#' + id + ')'} className="ma-terrain">
        <path d={mesh} opacity=".7" strokeWidth="1.3"/>
        <path d={'M' + ridges[0].join('L')} strokeWidth="2.4"/>
      </g>
      <path d={'M' + ridges[2].join('L')} className="ma-ridge" stroke={'url(#' + id + ')'} strokeWidth="2"/>
    </g>
  </>
}

function Memory() {
  const hubs = [[35,27],[116,19],[139,77],[96,110],[28,97]]
  return <>
    <path d="M5 8h29m4 0h7M125 120h31m-24-6h24" stroke="#36bdff" strokeWidth="2"/>
    <g className="ma-orbit">
      <path d="M35 27 116 19 139 77 96 110 28 97ZM35 27 96 110 116 19 28 97 139 77Z" fill="none" stroke="#9643ff" strokeWidth="1.5"/>
      {hubs.map(([x,y]) => <g key={x}>
        <path d={'M81 63L' + x + ' ' + y} stroke="#6eeaff" strokeWidth="2" strokeDasharray="3 5" className="ma-stream"/>
        <rect x={x-5} y={y-5} width="10" height="10" fill="#80f6ff" stroke="#5680ff" strokeWidth="3"/>
      </g>)}
    </g>
    <g className="ma-icon ma-bob" stroke="#f5daff" strokeWidth="2">
      <path d="M81 39 100 59 81 87 62 59Z" fill="#882aff"/>
      <path d="M81 39 89 59 81 87 73 59Z" fill="#f983ff"/>
      <path d="M62 59h38"/>
    </g>
  </>
}

function Scenery({ lighthouse }: { lighthouse: boolean }) {
  const id = useId()
  return <>
    <path d="M0 48h32v-8h14v14h31v7h58V45h26v-5h44v83H0Z" fill="#20246d"/>
    <path d="M0 66h42v6h45v-8h52v-8h66v63H0Z" fill="#3c4193"/>
    <path d="M0 85h205v49H0Z" fill="#063c67"/>
    <path d="M0 88h205m-184 16h10m5 9h67m31-19h24m-81 29h20" stroke="#0789b4" strokeWidth="3"/>
    <path className="ma-ripples" d="M-20 99h48m7 11h30m-49 14h31m36-11h20m10 11h64m-4-16h38" stroke="#5ce6ff" strokeWidth="3" strokeDasharray="12 5"/>
    {lighthouse ? <>
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#ffc17a" stopOpacity=".1"/>
          <stop offset="1" stopColor="#fffaab" stopOpacity=".95"/>
        </linearGradient>
      </defs>
      <path d="M0 74h8v-7h9v-9h8v-8h8v6h6v7h8v7h7v11h16v6H0Z" fill="#436fc3"/>
      <path d="M12 69h6V58h7v-8h8v6h7v8h-7v-4h-7v6h-8v4h-6Z" fill="#afd2ff"/>
      <path d="M15 108h28V94h22v-9h17V73h66v9h24v7h33v33h-44v-6h-46v-6H15Z" fill="#141544"/>
      <path d="M67 93h10v9H67Zm16-12h5v20h-5Zm40 11h20v7h-13v8h-7Zm25 4h13v6h-13Z" fill="#363985"/>
      <path d="M43 96h25v-9h18V76h62v8h22" stroke="#9cdfff" strokeWidth="6" fill="none"/>
      <path d="M102 32h19l7 49H95Z" fill="#eaf4ff"/>
      <path d="M114 32h7l7 49h-11Z" fill="#93b9ec"/>
      <path d="M100 48h24v15h-26Z" fill="#eb425c"/>
      <path d="M96 35V17h32v18Zm-5-18L112 4l21 13Zm11 63V68h9v12Z" fill="#271c4f"/>
      <path className="ma-beam" d="M112 23 0 0v59l112-28Z" fill={'url(#' + id + ')'}/>
      <path d="M100 21h23v10h-23Z" className="ma-fire" fill="#ffefa5"/>
      <path d="M53 88v-7h-4V71h14v10h-3v7Z" fill="#28193a"/>
      <path d="M58 74h5v4h-5Z" fill="#ffdd6b"/>
      <path d="M61 81H44v-4h-8" stroke="#ff514c" strokeWidth="4" fill="none"/>
      <path className="ma-snow" d={rows.map(i => 'M' + (i*37%202) + ' ' + (i*19%108) + 'h3').join('')} stroke="#fff" strokeWidth="3"/>
    </> : <>
      <path d="M137 19h6v-5h14v5h6v15h-6v5h-14v-5h-6Z" className="ma-fire" fill="#ffb267"/>
      <path d="M5 22h19v-5h21v5h15v3H5Zm139 5h28v-4h18v7h-46Z" fill="#8867d5"/>
      <path d="M5 90h23V74h17V60h19V48h14V26h24v19h19v10h26V42h17v18h13v13h10v19h13v10H5Z" fill="#105b70"/>
      <path d="M25 92h15V73h7V62h18V49h14v-9h5v20h-8v10H61v9H48v10H28Zm112-27v-9h9V43h10v13h-5v12h-8Z" fill="#17d8af"/>
      <path d="M36 82h19V68h12V56h15V36h14v23h16v13h16v9h26V63h11v18h17v16H36Z" fill="#14aa82"/>
      <path d="M69 51h8V30h24v12h11v9h10v9h-18V47H93V35h-9v17H74v13H63V51Z" fill="#ff6c47"/>
      <path d="M78 26h23v8H78Z" className="ma-fire" fill="#ffde76"/>
      <path className="ma-smoke" d="M82 21h6m4-8h10m-3-7h5" fill="none" stroke="#ff9952" strokeWidth="4"/>
      <path d="M8 92h31v-9h21v-8h26v15h13V79h54v10h22v7h23v6H8Z" fill="#44ca70"/>
      <path d="M34 93h18v-6h18v-7h15m47 4h17m17 10h8" stroke="#a9f573" fill="none" strokeWidth="4"/>
      <path d="M161 92V74h-7v5h-5v-8h10v-6h6v6h12v8h-6v-4h-5v17Z" fill="#004458"/>
      <path d="M15 101h55V89h14v-7h18v20h19V87h35v8h19v7H15Z" fill="#066457"/>
      <path d="M106 68v24H94v12" fill="none" stroke="#72e7ff" strokeWidth="10"/>
      <path className="ma-stream" d="M106 68v24H94v12" fill="none" stroke="#edffff" strokeWidth="4" strokeDasharray="4 4"/>
    </>}
  </>
}

// Side view of the toaster on Breakfast Coast. Keep the nose left of the
// developer's silhouette, which overlaps the right side of the centre screen.
function Toaster() {
  const dusk = useId()
  return <g shapeRendering="crispEdges">
    <defs>
      <linearGradient id={dusk} x2="0" y2="1">
        <stop stopColor="#181155"/><stop offset=".6" stopColor="#763baf"/><stop offset="1" stopColor="#ff7591"/>
      </linearGradient>
    </defs>
    <path d="M0 0h205v76H0Z" fill={'url(#' + dusk + ')'}/>
    <path d={sky} opacity=".7" stroke="#8dcaff" strokeWidth="2"/>
    <path d="M110 19h6v-5h19v5h6v7h7v10h-5v5h-9v5h-22v-5h-7V27h5Z" fill="#ffe1be"/>
    <path d="M117 25h5v-5h10v5h5v10h-5v5h-10v-5h-5Z" fill="#ffb132"/>
    <path d="M121 26h6v4h-6Z" fill="#fff49c"/>
    <path d="M0 58h13v-8h14v9h24v7h52v-6h36V48h8V36h14v17h16v7h14V45h14v34H0Z" fill="#36246f"/>
    <path d="M0 73h205v12H0Z" fill="#0961ac"/>
    <path d="M0 75h205m-73 5h19m4 0h7M9 80h14" stroke="#43d2ed" strokeWidth="3"/>
    <path d="M15 83V51h-5V39H4v-6h12v6h6v-7h9v6h-5v5h-5v40Zm153 0V37h-8v6h-5V31h11v-6h-7v-6h11v6h7v-7h13v7h-8v6h13v10h-7v-5h-12v47Z" fill="#18184d"/>
    <path d="M0 84h205v50H0Z" fill="#211739"/>
    <path d="M0 86h205" stroke="#b485df" strokeWidth="3"/>
    <path d="M0 121h270" stroke="#fff0b0" strokeWidth="5" strokeDasharray="30 26" className="ma-road"/>
    <path d="M32 108h104" stroke="#090e24" strokeWidth="6"/>
    <g className="ma-toaster">
      <path d="M35 81H10l8 6H2l12 6h21Z" fill="#ff6936"/>
      <path d="M34 85H21l3 4h10Z" fill="#ffed6c"/>
      <path d="M36 64V49H22v-7h31v7H43v15ZM54 61V36H49v-7" stroke="#121633" fill="none" strokeWidth="5"/>
      <path d="M22 44h30M54 57V36H49v-7" stroke="#c3ffff" fill="none" strokeWidth="3"/>
      <path d="M43 23h12v10H43Z" fill="#fd3565"/>
      <path d="M49 22v-6h9v6Z" fill="#87f462"/>
      {[65,95].map((x,i) => <g key={x} transform={'translate(' + x + ' ' + (i ? 40 : 35) + ')'}>
        <path d="M0 24V10h-4V3h5v-4h18v4h5v7h-4v14Z" fill="#fcb347" stroke="#692139" strokeWidth="4"/>
        <path d="M4 20V6h12v14Z" fill="#ffe59e"/>
      </g>)}
      <path d="M32 95V65h6v-8h85v6h7v25h7v9H35Z" fill="#0ac9be" stroke="#0c1230" strokeWidth="6"/>
      <path d="M38 61h86M30 93h107" stroke="#edf9ff" strokeWidth="6"/>
      <path d="M36 67h84M36 86h62" stroke="#58fff5" strokeWidth="4"/>
      <path d="M35 74h6v11h-6Zm86-6h12v7h-12Z" fill="#ff4166"/>
      <path d="M119 77h12v7h-12Z" fill="#ffed85"/>
      <path d="M75 73h5v-5h12v5h4v11h-4v5H80v-5h-5Z" fill="#e72f61"/>
      <path d="M85 70h7l-6 7h7L81 88l3-8h-6Z" fill="#fff37e"/>
    </g>
    {[55,113].map(x => <g key={x} transform={'translate(' + x + ' 96)'}>
      <path d="M-14-8h6v-6H8v6h6V8H8v6H-8V8h-6Z" fill="#fb63b1" stroke="#161135" strokeWidth="4"/>
      <path d="M-7-10H7v4H-7ZM-10-6h4v5h-4Z" fill="#ffb8df"/>
      <path d="M-5-5H5V5H-5Z" fill="#27304c"/>
    </g>)}
  </g>
}

const sky = rows.map(i => 'M' + (i*37%160) + ' ' + (i*23%79) + 'h2').join('')

export default function MonitorArt({ name, boost }: { name: string; boost: boolean }) {
  const wide = name === 'cad2glb' || name === 'sovereign-caldera-grove' || name === 'furious-toaster'
  return <svg className={'monitor-art' + (boost ? ' ma-boost' : '')} aria-hidden="true"
    viewBox={wide ? '0 0 205 134' : '0 0 165 130'} preserveAspectRatio="none">
    <path d={sky} opacity=".5" stroke="#4edbff" strokeWidth="2"/>
    {name === 'furious-toaster' ? <Toaster/> : name === 'cad2glb' ? <Model/> : name === 'superaligned' ? <Memory/> :
      name === 'last-light-engine' || name === 'sovereign-caldera-grove' ?
        <Scenery lighthouse={name === 'last-light-engine'}/> :
        <Editor sound={name === 'larsen'}/>}
    <path d={Array.from({ length: 33 }, (_, i) => 'M0 ' + (i*4) + 'h205').join('')} opacity=".12" stroke="#030329" strokeWidth="1.6"/>
  </svg>
}
