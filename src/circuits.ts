// Each set bit is a socket: north, east, south, west. Zero is a wall.
export type Circuit = {
  cols: number
  source: number
  target: number
  cells: number[]
  solved: number[]
  route: number[]
  minimum: number
  locked: number[]
  reverse: number[]
  checkpoints: number[]
  pairs: [number, number][]
  portals: [number, number][]
}

export function rotate(mask: number, turns: number) {
  const n = turns & 3
  return ((mask << n) & 15) | (mask >> (4 - n))
}

function step(cell: number, side: number, cols: number) {
  switch (side) {
    case 1: return cell - cols
    case 2: return cell % cols === cols - 1 ? -1 : cell + 1
    case 4: return cell + cols
    case 8: return cell % cols === 0 ? -1 : cell - 1
    default: return -1
  }
}

function trace(level: Circuit, current: number[]) {
  const { source, target, cols, portals, checkpoints } = level
  let cell = source
  let side = current[source]
  let expected = 0
  const live = new Set([source])
  while (side) {
    cell = step(cell, side, cols)
    const incoming = rotate(side, 2)
    if (!(current[cell] & incoming) || live.has(cell)) break
    const order = checkpoints.indexOf(cell)
    if (order !== -1) {
      if (order !== expected) break
      expected++
    }
    if (cell === target && expected !== checkpoints.length) break
    live.add(cell)
    side = current[cell] ^ incoming
    if (side || cell === target) continue
    const pair = portals.find(([a, b]) => cell === a || cell === b)
    if (!pair) break
    cell = pair[0] === cell ? pair[1] : pair[0]
    if (live.has(cell)) break
    live.add(cell)
    side = current[cell]
  }
  return live
}

// Each count records presses on that tile only. Both members of a linked
// pair share the sum, so using either control costs exactly one move.
export function stateOf(level: Circuit, clicks: number[]) {
  const { cells, locked, reverse, pairs } = level
  const current = cells.map((mask, i) => {
    if (!(mask & (mask - 1)) || locked.includes(i)) return mask
    const turns = clicks[i] ?? 0
    return rotate(mask, reverse.includes(i) ? -turns : turns)
  })
  for (const [a, b] of pairs) {
    const count = (clicks[a] ?? 0) + (clicks[b] ?? 0)
    current[a] = rotate(cells[a], count)
    current[b] = rotate(cells[b], count)
  }
  const live = trace(level, current)
  return { current, live, won: live.has(level.target) }
}

export function nextHint(level: Circuit, clicks: number[]): number | undefined {
  const { current, won } = stateOf(level, clicks)
  // Both ends of every linked pair are elbows with identical turn costs.
  // Fixing the first also fixes the second, keeping the solved prefix intact.
  if (!won) return level.route.find(i => current[i] !== level.solved[i])
}

function intro(start: string[], goal: string[]): Circuit {
  const decode = (rows: string[]) => Array.from(rows.join('').replace('X', '2').replace('O', '8'), c => parseInt(c, 16))
  const level: Circuit = {
    cols: start[0].length, source: start.join('').indexOf('X'), target: start.join('').indexOf('O'),
    cells: decode(start), solved: decode(goal), minimum: 0, route: [],
    locked: [], reverse: [], checkpoints: [], pairs: [], portals: [],
  }
  level.route = [...trace(level, level.solved)]
  for (const i of level.route) {
    level.minimum += [0, 1, 2, 3].find(n => rotate(level.cells[i], n) === level.solved[i])!
  }
  return level
}

// Each sector teaches a rule, then the second half combines those rules.
const sectors = [
  ['lock'], ['reverse'], ['checkpoint'], ['pair'], ['portal'],
  ['lock', 'reverse', 'checkpoint'],
  ['lock', 'pair', 'checkpoint'],
  ['portal', 'pair', 'reverse'],
  ['portal', 'checkpoint', 'lock', 'reverse'],
  ['portal', 'checkpoint', 'lock', 'reverse', 'pair'],
]

function randomSource(seed: number) {
  return (range: number) => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return Math.floor((seed >>> 0) * range / 4294967296)
  }
}

function elbow(mask: number) {
  return mask === 3 || mask === 6 || mask === 9 || mask === 12
}

function generate(index: number, variant: number): Circuit | undefined {
  const random = randomSource(Math.imul(index + 137, 2654435761) ^ Math.imul(variant, 2246822519))
  const sector = Math.floor(index / 20)
  const stage = index % 20
  const has = (rule: string) => sectors[sector].includes(rule)
  const count = 1 + Math.floor(stage / 7)
  const cols = Math.min(8, 5 + Math.floor((sector + (stage >= 10 ? 2 : 1)) / 3))
  const rows = Math.min(8, 5 + Math.floor((sector + (stage >= 10 ? 1 : 0)) / 3))
  const minimum = 7 + 2 * sector + Math.floor((stage + 1) / 4) + Number(stage === 19)
  const jumpCount = has('portal') ? (stage >= 12 ? 2 : 1) : 0
  const links = has('pair') ? count : 0
  const locks = has('lock') ? count : 0
  const checkpoints = has('checkpoint') ? count + 1 : 0
  const reversed = has('reverse') ? count : 0
  const level: Circuit = {
    cols, minimum, source: random(rows) * cols, target: -1, route: [], cells: [],
    solved: Array(cols * rows).fill(0), locked: [], reverse: [], checkpoints: [], pairs: [], portals: [],
  }
  const { route, solved, portals, pairs } = level

  // Lay a bridge between opposite edges, varying the height in each column.
  // Portals break the bridge into physically distant sections.
  const jumps = jumpCount === 2 ? [2, cols - 3] : jumpCount ? [2 + random(cols - 4)] : []
  let row = level.source / cols
  route.push(level.source)
  for (let x = 1; x < cols - 1; x++) {
    const end = random(rows)
    route.push(row * cols + x)
    while (row !== end) {
      row += Math.sign(end - row)
      route.push(row * cols + x)
    }
    if (jumps.includes(x)) {
      row = (end + 2 + random(rows - 3)) % rows
      portals.push([route[route.length - 1], row * cols + x + 1])
    }
  }
  level.target = row * cols + cols - 1
  route.push(level.target)

  // Replace random edges with three sides of a square. These bends allow
  // backtracking, preserve a simple path and never displace a portal jump.
  const length = Math.floor(minimum * .88) + locks + links + 2 * jumpCount + 5
  if (route.length > length + 4) return
  const used = new Set(route)
  while (route.length < length) {
    const moves: [number, number, number][] = []
    for (let k = 1; k < route.length - 2; k++) {
      const a = route[k], b = route[k + 1]
      if (Math.abs(b - a) !== 1 && Math.abs(b - a) !== cols) continue
      for (const side of Math.abs(b - a) === 1 ? [1, 4] : [2, 8]) {
        const c = step(a, side, cols), d = step(b, side, cols)
        if (c >= 0 && c < solved.length && d >= 0 && d < solved.length && !used.has(c) && !used.has(d)) {
          moves.push([k, c, d])
        }
      }
    }
    if (!moves.length) break
    const [k, c, d] = moves[random(moves.length)]
    route.splice(k + 1, 0, c, d)
    used.add(c).add(d)
  }

  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i]
    const side = [1, 2, 4, 8].find(s => step(a, s, cols) === b)
    if (side) {
      solved[a] |= side
      solved[b] |= rotate(side, 2)
    }
  }
  const available = route.filter(i => solved[i] & (solved[i] - 1))
  const bends = available.filter(i => elbow(solved[i]))
  if (bends.length < 2 * links + reversed || available.length < 2 * links + reversed + checkpoints + locks) return
  const take = (list: number[]) => list.splice(random(list.length), 1)[0]
  for (let i = 0; i < links; i++) {
    const a = take(bends)
    const b = take(bends)
    if (Math.abs(route.indexOf(a) - route.indexOf(b)) < 3) return
    pairs.push([a, b])
  }
  for (let i = 0; i < reversed; i++) level.reverse.push(take(bends))
  const plain = available.filter(i => !level.reverse.includes(i) && !pairs.some(p => p.includes(i)))
  for (let i = 0; i < locks; i++) level.locked.push(take(plain))
  for (let i = 0; i < checkpoints; i++) {
    const from = Math.floor(i * plain.length / checkpoints)
    const to = Math.floor((i + 1) * plain.length / checkpoints)
    level.checkpoints.push(plain[from + random(to - from)])
  }

  // Distribute a move budget, respecting the twofold symmetry of straights.
  // Reverse tiles and paired elbows always require at least one action.
  const cost = solved.map(() => 0)
  const controls = [...plain, ...level.reverse, ...pairs.map(([a]) => a)]
  for (const i of level.reverse) cost[i] = 1
  for (const [a] of pairs) cost[a] = 1
  for (let remaining = minimum - links - reversed; remaining > 0; remaining--) {
    if (!controls.length) return
    const p = random(controls.length), i = controls[p]
    if (++cost[i] === (elbow(solved[i]) ? 3 : 1)) controls.splice(p, 1)
  }
  for (const [a, b] of pairs) cost[b] = cost[a]
  const spares = [0, 0, 3, 5, 6, 9, 10, 12]
  for (let i = 0; i < solved.length; i++) {
    if (!used.has(i)) solved[i] = spares[random(spares.length)]
    level.cells[i] = rotate(solved[i], level.reverse.includes(i) ? cost[i] : -cost[i])
  }
  return level
}

// One row per sector. These seeds select varied boards with a unique path,
// checked exhaustively in tests so the browser never needs to run a solver.
const variants = [
  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1],
  [1, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 2, 0, 3, 0, 0, 2, 1, 0],
  [0, 0, 1, 0, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 2, 0, 0, 2, 1],
  [1, 4, 3, 1, 0, 1, 3, 0, 0, 1, 4, 0, 1, 1, 8, 3, 12, 2, 0, 4],
  [2, 0, 2, 0, 3, 1, 3, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 4, 6],
  [0, 1, 0, 1, 0, 7, 0, 1, 0, 1, 3, 0, 0, 0, 2, 0, 0, 0, 3, 0],
  [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 5, 0, 3, 0, 1, 6, 1, 1, 3, 0],
  [0, 0, 6, 12, 0, 13, 4, 5, 3, 0, 0, 1, 12, 1, 1, 2, 0, 15, 0, 2],
  [1, 2, 1, 4, 3, 0, 0, 0, 2, 3, 0, 0, 2, 1, 1, 4, 3, 2, 3, 2],
  [0, 3, 2, 5, 3, 14, 5, 16, 0, 0, 2, 7, 0, 1, 0, 1, 1, 0, 1, 1],
]

function puzzle(variant: number, index: number): Circuit {
  const level = generate(index, variant)
  if (!level) throw Error('Could not build circuit ' + (index + 5))
  return level
}

export const levels: Circuit[] = [
  intro(['Xa63', '39a9', '65cO'], ['Xac3', '3959', '653O']),
  intro(['X5a63', '035ca', '3a096', 'c95aO'], ['Xaac3', '06a9a', '35096', 'c3aaO']),
  intro(['cc56a9', 'X605c0', '39593O', '995a60'], ['c6aca9', 'X905c0', '36a96O', '93aa90']),
  intro(['X635a3', '3a595c', '9aa9a6', '533353', '6a095O'], ['Xc6aac', '3556a9', '9553ac', '5396a9', '6a03aO']),
  ...variants.flat().map(puzzle),
]
