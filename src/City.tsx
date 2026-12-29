import { useId } from 'react'
import './city.css'

// Coordinates in the 2100 × 749 lab artwork. Separate masks let traffic cross
// the skyline while the aurora and meteor shower pass behind the buildings.
const panes = [[941, 1064], [1076, 1198], [1210, 1351], [1363, 1516],
  [1527, 1633], [1645, 1783], [1795, 1885]]
const glass = panes.map(([x, end]) =>
  [[0, 58], [70, 170], [182, 268], [281, 354], [366, 424]]
    .map(([y, bottom]) => 'M' + x + ' ' + y + 'H' + end + 'V' + bottom + 'H' + x + 'Z').join('')
).join('')

const skyline = `M950 101L1006 74 1052 26 1069 0H1707V40H1688V59H1661V170H1607V134
  H1599V123H1594V135H1586V118H1580V102H1577V136H1555V153H1551V170H1509V124
  H1503V106H1499V124H1491V139H1478V122H1468V104H1462V90H1458V104H1452V123
  H1447V154H1426V144H1418V149H1412V157H1399V132L1410 127V120L1370 107H1333
  V42H1323V12H1315V34H1302V44H1286V88H1262V105H1254V113H1242L1234 119V130
  L1254 136V144H1218V152H1194V170H1177V98H1164V86H1156V57H1147V32H1138V83
  H1129V94H1117V103H1109V85H1104V108H1099V152H1090V170H1048V154H1040V139
  H1033V121H1028V139H1022V155H1017V170H994V130H984V118H979V130H967V98Z`

const stars = [[1089, 18], [1117, 44], [1171, 21], [1226, 35], [1255, 14],
  [1369, 34], [1406, 12], [1486, 8], [1503, 37], [1545, 17], [1577, 41],
  [1619, 9], [1666, 24], [1027, 89], [1091, 77], [1189, 95], [1237, 82],
  [1391, 84], [1421, 112], [1544, 97], [1614, 119]]

// Clusters of windows switch at different times, never all at once.
const lights = [
  'M988 201h6v5h-6zM1124 136h4v8h-4zM1310 80h4v6h-4zM1483 202h4v5h-4zM1749 55h4v5h-4zM1835 226h4v7h-4z',
  'M973 147h5v7h-5zM1149 108h5v7h-5zM1305 55h4v4h-4zM1556 270h6v-8h-6zM1722 82h6v6h-6zM1816 153h7v5h-7z',
  'M1018 211h6v7h-6zM1161 206h4v7h-4zM1310 136h5v8h-5zM1390 211h6v6h-6zM1716 145h4v9h-4zM1867 293h5v5h-5z',
  'M1043 230h5v4h-5zM1136 219h4v9h-4zM1266 140h4v4h-4zM1608 326h5v8h-5zM1731 92h5v6h-5zM1847 142h7v5h-7z',
]

// Stair-stepped ribbons share a contour, with independent lateral motion.
function curtain(phase: number) {
  const edge = Array.from({ length: 141 }, (_, i) =>
    2 * Math.round(26 + 8 * Math.sin(i / 11 + phase) + 4 * Math.cos(i / 6) + Math.sin(i * 5.2)))
  return 'M830 -80V' + edge[0] + edge.map(y => 'h8V' + y).join('') + 'V-80Z'
}
const veils = [curtain(0), curtain(1.7)]

function Taxi({ distant = false }: { distant?: boolean }) {
  const hull = distant ? '#ec80fa' : '#ffc36c'
  return <g transform={distant ? 'scale(-.68 .68)' : undefined}>
    <path fill="#66dfff" opacity=".38" d="M-43 10h11v1h-11zM-28 9h30v2h-30zM-14 14h28v1h-28z"/>
    <path fill="#bc8dff" d="M-21 7h6v1h-6zM-10 7H2v2h-12z"/>
    <path fill="#101044" d="M0 5h8V3h3V1h14v2h3v2h3v2h5v2h3v5h-6v2h-8v-2H12v2H5v-2H0z"/>
    <path fill={hull} d="M1 6h9V4h3V2h11v2h3v2h2v2h7v2H1zM15 0h6v2h-6z"/>
    <path fill="#28338a" d="M10 6h3V4h5v4h-8zM20 4h4v2h3v2h-7zM1 10h34v2H1z"/>
    <path fill="#4ddcff" d="M6 14h6v1H6zM25 14h7v1h-7zM20 4h4v1h-4zM-5 10h8v2h-8z"/>
    <path fill="#ff557e" d="M0 7h5v2H0z"/>
    <path fill="#fffee6" d="M34 9h5v2h-5zM16 0h4v1h-4z"/>
    <path fill="#adfcff" opacity=".55" d="M39 10h9v1h-9zM50 10h3v1h-3z"/>
  </g>
}

export default function City({ night, meteor, aurora }: { night: boolean; meteor: number; aurora: boolean }) {
  const id = useId()
  return <svg className={night ? 'city city-night' : 'city'} aria-hidden="true" focusable="false"
    viewBox="0 0 2100 749" preserveAspectRatio="none" shapeRendering="crispEdges">
    <defs>
      <clipPath id={id + 'glass'}><path d={glass}/></clipPath>
      <clipPath id={id + 'sky'}><path d={skyline}/></clipPath>
      <radialGradient id={id + 'halo'}>
        <stop stopColor="#e0fcff"/><stop offset=".38" stopColor="#87ddff" stopOpacity=".52"/>
        <stop offset="1" stopColor="#768fff" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id + 'ribbon'} x1="0" x2="0" y1="0" y2="1">
        <stop offset=".48" stopColor="#7b54ff" stopOpacity="0"/>
        <stop offset=".77" stopColor="#18ebb5" stopOpacity=".55"/>
        <stop offset=".94" stopColor="#76ffd2"/>
        <stop offset="1" stopColor="#8bffe3" stopOpacity=".4"/>
      </linearGradient>
      <linearGradient id={id + 'mist'} x1="0" x2="0" y1="0" y2="1">
        <stop offset=".55" stopColor="#8d7aff" stopOpacity="0"/>
        <stop offset=".84" stopColor="#ca75ff" stopOpacity=".75"/>
        <stop offset="1" stopColor="#cfb0ff"/>
      </linearGradient>
    </defs>
    <g clipPath={'url(#' + id + 'glass)'}>
      <g clipPath={'url(#' + id + 'sky)'}>
        {aurora && <g className="city-aurora">
          <path fill={'url(#' + id + 'ribbon)'} d={veils[0]}/>
          <path fill={'url(#' + id + 'mist)'} d={veils[1]}/>
        </g>}
        <circle className="city-halo" cx="1461" cy="47" r="87" fill={'url(#' + id + 'halo)'}/>
        <g className="city-stars">
          {stars.map(([x, y], i) => <path key={x} transform={'translate(' + x + ' ' + y + ')'}
            fill={['#8beeff', '#ffbcff', '#eafeff'][i % 3]}
            d={i % 4 ? 'M0 0h3v3H0z' : 'M-1 -5h2v4h4v2H1v4h-2V1h-4v-2h4z'}
            style={{ animationDelay: '-' + (i * 1.73) + 's' }}/>)}
        </g>
        <path className="city-cloud" fill="#b3a5ff" d="M0 0h14v-3h12v-4h5v-3h16v3h7v3h3v2h14v2h12v2H0z"/>
        <path className="city-wish" fill="#acfaff" d="M0 0h5v-2h3v4H5v3H0V2h-4V0zM9-4h7v-3h5v3h-5v2H9zM22-9h6v-2h5v2h-5v2h-6zM37-13h6v-1h5v1h-5v2h-6z"/>
        {meteor > 0 && <g key={meteor} className="city-meteors">
          {[[1589, 36], [1244, 20], [1522, 67], [1694, 7], [1137, 30], [1411, 24], [1632, 50], [1293, 13], [1518, 39]]
            .map(([x, y], i) => <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
              <g className="city-meteor" fill={i % 2 ? '#f5bcff' : '#9df8ff'} style={{ animationDelay: (i * 0.234) + 's' }}>
                <path d="M0 0h5v-3h5v-3h5v3h-5v3H5v3H0zM15 -7h4v2h-4z"/>
                <path opacity=".6" d="M21 -11h5v-2h4v2h-4v2h-5zM31 -15h3v2h-3z"/>
                <path opacity=".4" d="M39 -19h5v1h-5zM49 -24h3v1h-3z"/>
                <path fill="#fff" d="M0 -3h2v3h3v2H2v3H0V2h-3V0h3z"/>
              </g>
            </g>)}
        </g>}
      </g>
      {lights.map((d, i) => <path key={i} d={d} className="city-lights" fill={i % 2 ? '#ff96eb' : '#57eaff'}
        style={{ animationDelay: '-' + (i * 2.7) + 's' }}/>)}
      <g className="city-taxi"><Taxi/></g>
      <g className="city-shuttle"><Taxi distant/></g>
    </g>
  </svg>
}
