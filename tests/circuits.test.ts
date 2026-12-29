import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { levels, nextHint, rotate, stateOf, type Circuit } from '../src/circuits.ts'

function zeros(level: Circuit): number[] {
  return level.cells.map(() => 0)
}

test('four original boards and ten distinct 20-board sectors', () => {
  assert.equal(levels.length, 204)
  assert.deepEqual(levels.slice(0, 4).map(l => [l.cols, l.cells.map(c => c.toString(16)).join(''), l.minimum]), [
    [4, '2a6339a965c8', 4],
    [5, '25a63035ca3a096c95a8', 8],
    [6, 'cc56a92605c0395938995a60', 15],
    [6, '2635a33a595c9aa9a65333536a0958', 24],
  ])
  assert.equal(new Set(levels.map(l => l.cols + ':' + l.cells)).size, 204)
  assert.equal(new Set(levels.map(l => l.cols + ':' + l.route)).size, 204)
  const sectors = ['L', 'R', 'C', 'P', 'T', 'LRC', 'LCP', 'RPT', 'LRCT', 'LRCPT']
  for (const [index, l] of levels.entries()) {
    const rows = l.cells.length / l.cols
    assert.ok(l.cols >= 4 && l.cols <= 8 && Number.isInteger(rows) && rows >= 3 && rows <= 8)
    assert.equal(l.route[0], l.source)
    assert.equal(l.route.at(-1), l.target)
    assert.equal(l.cells[l.source], 2)
    assert.equal(l.cells[l.target], 8)
    assert.equal(new Set(l.route).size, l.route.length)
    const { locked: L, reverse: R, checkpoints: C, pairs: P, portals: T } = l
    const mechanics = Object.entries({ L, R, C, P, T }).filter(([, tiles]) => tiles.length).map(([k]) => k).join('')
    assert.equal(mechanics, index < 4 ? '' : sectors[Math.floor((index - 4) / 20)])
    const special = [l.source, l.target, ...L, ...R, ...C, ...P.flat(), ...T.flat()]
    assert.equal(new Set(special).size, special.length)
    assert.ok(special.every(i => l.route.includes(i)))
    assert.ok(C.length <= 4 && P.length <= 3 && T.length <= 2)
    assert.ok(T.flat().every(i => [1, 2, 4, 8].includes(l.cells[i])))
    assert.ok(P.flat().every(i => [3, 6, 9, 12].includes(l.cells[i])))
    if (index >= 4) {
      assert.ok(l.cells.includes(0))
      assert.ok(l.cells.filter(Boolean).length >= l.route.length + 2)
      if ((index - 4) % 20 !== 0) assert.ok(l.minimum >= levels[index - 1].minimum)
    }
  }
})

// Independently enumerate feasible paths without consulting the intended
// route, solved masks, hints or simulation. A wire has two sockets, so after
// entering one we only have to branch on its distinct legal orientations.
function pathCosts(level: Circuit) {
  const { cells, cols, source, target, locked, reverse, checkpoints, pairs, portals } = level
  const costs: number[] = []
  const seen = new Set([source])
  const spin = new Map<number, number>()
  function walk(i: number, entry: number, passed: number, cost: number) {
    if (!cells[i] || seen.has(i)) return
    if (i === target) {
      if (entry === 8 && passed === checkpoints.length) costs.push(cost)
      return
    }
    if (checkpoints.includes(i)) {
      if (checkpoints[passed] !== i) return
      passed++
    }
    const transfer = portals.find(p => p.includes(i))?.find(k => k !== i)
    const partner = pairs.find(p => p.includes(i))?.find(k => k !== i)
    const forced = partner === undefined ? undefined : spin.get(partner)
    const exit = transfer ?? i
    seen.add(i).add(exit)
    const fixed = transfer !== undefined || locked.includes(i)
    const turns = fixed ? 1 : cells[i] === 5 || cells[i] === 10 ? 2 : 4
    for (let n = 0; n < turns; n++) {
      if (forced !== undefined && forced !== n) continue
      const mask = rotate(cells[i], reverse.includes(i) ? -n : n)
      if (!(mask & entry)) continue
      const out = transfer === undefined ? mask ^ entry : cells[transfer]
      if ((exit % cols === 0 && out === 8) || (exit % cols === cols - 1 && out === 2)) continue
      spin.set(i, n)
      const next = exit + (out === 1 ? -cols : out === 2 ? 1 : out === 4 ? cols : -1)
      walk(next, rotate(out, 2), passed, cost + (forced === undefined ? n : 0))
      spin.delete(i)
    }
    seen.delete(i)
    seen.delete(exit)
  }
  walk(source + 1, 8, 0, 0)
  return costs
}

test('every board has exactly one feasible path, at the advertised minimum', () => {
  for (const [index, level] of levels.entries()) {
    assert.deepEqual(pathCosts(level), [level.minimum], 'Board ' + (index + 1))
  }
})

function finish(level: Circuit, clicks: number[], usePartner = false) {
  for (let count = 0; count <= 3 * level.route.length; count++) {
    const hint = nextHint(level, clicks)
    if (hint === undefined) {
      assert.ok(stateOf(level, clicks).won)
      return count
    }
    const partner = usePartner ? level.pairs.find(p => p.includes(hint))?.find(k => k !== hint) : undefined
    clicks[partner ?? hint]++
  }
  assert.fail('Hints did not converge')
}

test('fresh hints match the minimum, pass every gate in order and use every portal', () => {
  for (const l of levels) {
    const clicks = zeros(l)
    assert.equal(stateOf(l, clicks).won, false)
    assert.equal(finish(l, clicks), l.minimum)
    const { current, live } = stateOf(l, clicks)
    assert.deepEqual(current, l.solved)
    assert.deepEqual([...live], l.route)
    if (l.checkpoints.length) {
      const checkpoints = [...l.checkpoints].reverse()
      const wrong = stateOf({ ...l, checkpoints }, clicks)
      assert.ok(!wrong.won && !wrong.live.has(l.checkpoints[0]))
    }
    for (const pair of l.portals) {
      const portals = l.portals.filter(p => p !== pair)
      assert.ok(!stateOf({ ...l, portals }, clicks).won)
      portals.push([pair[1], pair[0]])
      assert.ok(stateOf({ ...l, portals }, clicks).won)
    }
  }
})

test('fixed tiles ignore clicks, reverse corners turn left and either partner drives both', () => {
  assert.deepEqual([0, 1, 2, 3, 4, -1].map(n => rotate(3, n)), [3, 6, 12, 9, 3, 9])
  for (const l of levels) {
    const fixed = new Set([l.source, l.target, ...l.locked, ...l.portals.flat()])
    const { current } = stateOf(l, l.cells.map(() => 1))
    for (const [i, mask] of l.cells.entries()) {
      const turns = fixed.has(i) ? 0 : l.reverse.includes(i) ? -1 : l.pairs.some(p => p.includes(i)) ? 2 : 1
      assert.equal(current[i], rotate(mask, turns))
    }
    for (const [a, b] of l.pairs) {
      const left = zeros(l), right = zeros(l)
      left[a] = right[b] = 1
      assert.deepEqual(stateOf(l, left), stateOf(l, right))
      assert.equal(stateOf(l, left).current[b], rotate(l.cells[b], 1))
    }
  }
})

test('hints recover from arbitrary previous clicks, even using the opposite partner', () => {
  let seed = 8543
  for (const l of levels) {
    for (let n = 0; n < 16; n++) {
      const clicks = l.cells.map(() => {
        seed = Math.imul(1664525, seed) + 1013904223
        return seed >>> 26
      })
      finish(l, clicks, n % 2 === 0)
    }
  }
})
