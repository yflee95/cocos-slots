import { test } from 'node:test'
import assert from 'node:assert/strict'
import { draw, games, opening, score } from '../src/rules'
import { createPinia, setActivePinia } from 'pinia'
import { useArcade } from '../src/store'

test('Neko pays only left-anchored runs and allows simultaneous scatters', () => {
  const b = [1, 1, 1, 2, 4, 0, 4, 0, 4, 2, 0, 1, 2, 2, 2]
  assert.equal(score(0, b).multiple, 3)
  assert.equal(score(0, b).free, 3)
  assert.equal(score(0, Array(15).fill(1)).multiple, 75)
})
test('Chests lock once and only the respin pays', () => {
  const b = [4, 4, ...Array(13).fill(1)]
  const a = score(1, b)
  assert.deepEqual(a.lock, [0, 1])
  assert.equal(a.multiple, 0)
  assert.equal(a.free, 1)
  const c = draw(1, b, a.lock, () => 0.1)
  assert.deepEqual(c.slice(0, 2), [4, 4])
  assert.deepEqual(score(1, c, true), {
    multiple: 1,
    hits: [0, 1],
    free: 0,
    lock: [],
  })
  assert.equal(score(1, Array(15).fill(4), true).multiple, 16)
})
test('Temple counts every way only at its longest length', () => {
  assert.equal(score(2, Array(15).fill(2)).multiple, 243 * 2)
  assert.equal(
    score(2, [1, 1, 1, 3, 4, 1, 1, 1, 3, 4, 2, 0, 2, 3, 4]).multiple,
    4,
  )
})
test('Cherry Drive holds a column and pays five bell lines', () => {
  assert.equal(score(3, Array(9).fill(4)).multiple, 60)
  assert.deepEqual(
    draw(3, Array(9).fill(2), [0, 3, 6], () => 0),
    [2, 0, 0, 2, 0, 0, 2, 0, 0],
  )
})
test('Star Drift never wraps the board or connects diagonals', () => {
  const b = [0, 1, 2, 3, 0, 0, 2, 3, 0, 1, 1, 3, 0, 1, 2, 3, 0, 1, 2, 3]
  assert.equal(score(4, b).multiple, 0)
  assert.equal(
    score(4, [0, 0, 1, 2, 3, 0, 0, 2, 3, 4, 1, 2, 3, 4, 4, 2, 3, 4, 4, 4])
      .multiple,
    5,
  )
})
test('All games return valid boards, hit indexes and whole credits', () => {
  let seed = 151
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  games.forEach(({ cols, rows }, id) => {
    for (let i = 0; i < 1000; i++) {
      const b = draw(id, opening, [], rng)
      const result = score(id, b)
      assert.equal(b.length, cols * rows)
      assert.ok(b.every((x) => x >= 0 && x < 5))
      assert.ok(result.hits.every((n) => n >= 0 && n < b.length))
      assert.ok(Number.isSafeInteger(result.multiple * 2))
    }
  })
})
test('Only one spin can be active and bonus spins cannot cost credits', () => {
  setActivePinia(createPinia())
  const s = useArcade()
  s.free = 1
  const roll = s.spin()!
  assert.equal(s.credits, 10000)
  assert.equal(s.spin(), undefined)
  s.choose(2)
  assert.equal(s.id, 0)
  roll.finish()
  assert.equal(s.credits, 10000 + s.win)
  assert.equal(s.busy, false)
})
