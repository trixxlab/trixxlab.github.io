import Wolf from './Wolf'
import { useId, type CSSProperties } from 'react'

export function box(x: number, y: number, width: number, height: number): CSSProperties {
  return { left: x / 21 + '%', top: y / 7.49 + '%', width: width / 21 + '%', height: height / 7.49 + '%' }
}

const leds = [
  [791,606,22,4], [791,618,22,4], [791,630,22,4], [791,640,22,4],
  [899,568,32,5], [899,637,34,4], [1770,581,17,5], [1771,601,15,4],
  [1580,469,15,5], [1793,470,12,5], [751,687,5,4], [1815,653,10,5],
  [1963,598,7,5], [1963,611,7,4], [637,332,27,4], [708,77,25,4],
]
const sparks = Array.from({ length: 28 }, (_, i) => ({
  x: 1513 + i * 41 % 348, y: 450 - i * 19 % 65, duration: 3.2 + (i % 7) * .46,
}))
const liquids = [[1453,467],[1476,464],[1498,468],[1934,474],[1944,468],[1973,474],[2013,249],[2058,248],[2071,359]]
const glints = [[685,726],[747,713],[792,741],[906,729],[1058,717],[1096,737],[1270,724],[1454,729],[1616,719],[1675,742],[1779,738],[1983,714]]

function Duckling() {
  return <svg className="lab-duckling" viewBox="0 0 20 18" shapeRendering="crispEdges">
    <path fill="#f6971f" d="M5 0h6v2h2v7h4V8h2V7h1v7h-2v2h-2v2H4v-2H2v-5h2V8H0V5h3V2h2z"/>
    <path fill="#ffdf3f" d="M5 0h5v1h2v2h1v4h-2v2h6V8h2v4h-2v2h-2v1H4v-1H3v-3h2V9H4V7H3V3h1V2h1z"/>
    <path fill="#fff49c" d="M5 1h5v1H5zM4 3h2v1H4zm2 8h7v1H6z"/>
    <path fill="#ff9031" d="M0 5h5v3H0zm9 8h5v1H9z"/>
    <path fill="#221839" d="M6 4h2v2H6z"/>
  </svg>
}

export function DuckParade() {
  return <div className="duck-parade" aria-hidden="true">
    {[0, 1, 2, 3].map(i => <div key={i} style={{animationDelay:i * .24 + 's'}}><Duckling/></div>)}
  </div>
}

export function StudioProps({ bubbling, caffeinated }: { bubbling: number; caffeinated: boolean }) {
  const id = useId()
  const ref = (name:string) => 'url(#' + id + name + ')'
  return <svg viewBox="0 0 2100 749" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true" className="studio-fx">
    <defs>
      <radialGradient id={id+'ray'}>
        <stop stopColor="#ffa754" stopOpacity=".5"/><stop offset="1" stopColor="#ff8a45" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id={id+'base'}>
        <stop stopColor="#eeffff"/><stop offset=".35" stopColor="#15e7ff" stopOpacity=".75"/>
        <stop offset="1" stopColor="#0091ff" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+'beam'} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#ffba72" stopOpacity=".2"/><stop offset="1" stopColor="#ffa45b" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g className="bulb-dark"><path fill="#1e1934" d="M845 205l56-10 57 1-3 16H845z"/><path fill="#485480" d="M884 201h69v5h-69z"/></g>
    <g className="bulb-on">
      <path d="M850 208H955L1065 460H716Z" fill={ref('beam')}/>
      <ellipse cx="903" cy="210" rx="119" ry="36" fill={ref('ray')}/>
      <ellipse cx="883" cy="479" rx="160" ry="10" fill={ref('ray')}/>
      {Array.from({ length: 10 }, (_, i) => <rect key={i} className="lamp-dust" x={825 + (i * 43)%147} y={329 + i*23%120} width="3" height="3" fill="#ffdb7d" style={{animationDelay: -1.03*i+'s'}}/>)}
    </g>
    <g transform="translate(740 624) scale(.64 1)">
      <ellipse rx="23" ry="27" fill="#051c5f"/>
      <g className="lab-fan">
        {Array.from({ length: 7 }, (_,i) => <g key={i} transform={'rotate(' + i*360/7 + ')'}>
          <path d="M-5-7l-6-10 5-6 10-2 2 6-3 11z" fill="#1f95eb"/>
          <path d="M-10-19l5-4 9-2 1 4-9 3-5 5z" fill="#36f8ff"/>
        </g>)}
      </g>
      <circle r="8" fill="#07348e"/><circle r="4" fill="#14a1f2"/>
    </g>
    {leds.map(([x,y,w,h],i) => <rect key={i} className="lab-led" x={x} y={y} width={w} height={h}
      style={{animationDelay: -i*.36+'s', animationDuration: (1.3 + i%5 * .51)+'s'}} fill={i < 4 || i > 9 ? '#1b2860' : '#682332'}/>)}
    <g className="desk-breath">
      <ellipse cx="1690" cy="444" rx="176" ry="30" fill={ref('base')}/>
      <ellipse cx="1690" cy="485" rx="100" ry="7" fill={ref('base')}/>
      <ellipse cx="1070" cy="453" rx="97" ry="24" fill={ref('base')}/>
      <ellipse cx="738" cy="620" rx="26" ry="56" fill={ref('base')} opacity=".34"/>
      <ellipse cx="1658" cy="731" rx="186" ry="19" fill={ref('base')} opacity=".26"/>
    </g>
    <g className="projector-lights" fill="#6deaff">
      {Array.from({ length: 9 }, (_, i) =>
        <path key={i} style={{animationDelay:-i*.18+'s'}} d={'M'+ (1626+14*i)+' 473h9v4h-9Z'}/>)}
      <ellipse cx="1680" cy="446" rx="119" ry="6" stroke="#92eaff" strokeWidth="2" fill="none" strokeDasharray="48 20 9 23"/>
    </g>
    <ellipse cx="1231" cy="717" rx="186" ry="20" fill="#01031a" opacity=".62"/>
    <g fill="#e1fdff">
      {Array.from({length: 7}, (_, i) => <path key={i} d={'M' + (1002 + 11*i) + ' ' + (445 + (i%3)*6) + 'h7v3h-7Z'} className="lab-key"
       style={{animationDelay:-i*.347 + 's'}}/>)}
    </g>
    <g className="liquid">
      {liquids.map(([x,y],i) => <g key={i} transform={'translate(' +x+' '+y+')'}>
        <rect fill={i < 3 || i > 6 ? '#fea6ff' : '#83fdff'} x="-5" y="-13" width="10" height="18" className="fluid-glow" style={{animationDelay: -i*.75+'s'}}/>
        <rect fill="#fff" width="3" height="3" className="fizz" style={{animationDelay: -i*.41+'s'}}/>
        <rect x="-3" y="2" fill="#fff" width="2" height="2" className="fizz" style={{animationDelay: -i*.51-1+'s'}}/>
      </g>)}
    </g>
    {!!bubbling && <g key={bubbling} fill="none" strokeWidth="3">
      {Array.from({length: 23}, (_,i) => <circle className="flask-bubble" key={i} cx={1449 + (i*27)%59} cy={433-i%4*3}
       r={4+i%5} stroke={['#6bf9ff','#fd72fa','#c6ff87'][i%3]} style={{animationDelay: i*.048 + 's'}}/>)}
    </g>}
    <g transform="translate(942 422)">
      {Array.from({ length: 7 }, (_,i) => <path key={i} className="mug-steam" style={{animationDelay: -i*.36+'s'}}
        fill={i%2 === 0 ? '#ffeee7' : '#e4a6d9'} d="M-5 0h9v-6h5v-6H2v5h-7z"/>)}
      {caffeinated && [0,1,2].map(n => <path key={n} className="mug-heart" style={{animationDelay:n*.45+'s'}} fill="#ff5981" d="M-12 0v-8h4v-4h5v4h6v-4h5v4h4v8h-4v4H4v4H-4V4h-4V0z"/>)}
    </g>
    {glints.map(([x,y],i) => <g key={i} className="reflected" fill={['#4976ff','#80efff','#bb92ff','#ffc496'][i%4]}
      style={{animationDelay:-i*.7+'s',animationDuration:(2.6+i%4*.54)+'s'}}>
      <path d={'M'+ (x-29)+' '+y+'h62v2h-62ZM'+(x-12)+' '+(y+6)+'h30v3h-30Z'}/>
    </g>)}
    <g strokeWidth="1" fill="#94fdff">
      {sparks.map(({x,y,duration},i) => <path key={i} className="star-bit"
        d={'M'+x+' '+y+(i%5 ? 'h3v3h-3z' : 'h2v4h4v2h-4v4h-2v-4h-4v-2h4z')}
        fill={i%3 ? '#65f5ff' : '#d285ff'} style={{animationDuration:duration+'s',animationDelay:-i*.79+'s'}}/>)}
    </g>
    <g className="vine">
      <path d="M1967 109v21h-9v27h-7v30h-12v33h-4v29" fill="none" stroke="#358b66" strokeWidth="4"/>
      {[[1957,135],[1949,161],[1941,187],[1935,216],[1936,239]].map(([x,y],i) => <g key={i} transform={'translate('+x+' '+y+') scale('+(i%2?1:-1)+' 1)'}>
        <path fill="#277859" d="M0 0h11v5h8v6h3v10h-8v-4H8v-4H3V7H0z"/>
        <path fill="#6abe68" d="M0 0h12v5h6v5h-5V7H6V4H0z"/>
      </g>)}
    </g>
  </svg>
}

export function Actors({ looking, howl, reaction, tint, resting }: {
  looking: 'left'|'right'|''; howl: number; reaction: boolean; tint: number; resting:boolean
}) {
  return <>
    <div aria-hidden="true" className={'developer ' + looking} style={box(1044,194,362,545)}>
      <i className="chair"/><i className="hood"/><i className="hand"/>
    </div>
    <div aria-hidden="true" className={'hologram' + (reaction ? ' alert' : '')} style={{ ...box(1501,47,357,404),
      '--tint': tint + 'deg' } as CSSProperties}>
      <div className="wolf-frame"><Wolf howl={howl} alert={reaction} resting={resting}/></div>
      <div className="projector-ray"/>
    </div>
  </>
}
