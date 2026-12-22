import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clearReplay, loadReplay, saveReplay } from '../study/replay-cache.js'

function memory() {
  const map = new Map()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
    map,
  }
}
const rows = [{ date: '2025-01-05', readings: { waist: '82' } }]
const copy = { tag: 'a', zone: 'UTC' }

test('a saved replay returns only for the same connection, zone and 15 minutes', () => {
  for (const [query, now, expected] of [
    [copy, 1000, rows],
    [copy, 15 * 60 * 1000 - 1, rows],
    [copy, 15 * 60 * 1000, null],
    [copy, -1, null],
    [{ ...copy, tag: 'b' }, 1000, null],
    [{ ...copy, tag: undefined }, 1000, null],
    [{ ...copy, zone: 'Asia/Tokyo' }, 1000, null],
  ]) {
    const storage = memory()
    saveReplay({ ...copy, rows }, storage, 0)
    assert.deepEqual(loadReplay(query, storage, now), expected)
    assert.equal(storage.map.size, expected ? 1 : 0, 'unusable copies are removed')
  }
})

test('blocked, full, corrupt and cleared storage fall back to Hevy', () => {
  const full = memory()
  saveReplay({ ...copy, rows }, full, 0)
  full.setItem = () => { throw Error('Quota') }
  saveReplay({ ...copy, rows }, full, 0)
  assert.equal(loadReplay(copy, full, 1), null)
  const corrupt = memory()
  corrupt.setItem('sculpt:replay', '{')
  assert.equal(loadReplay(copy, corrupt, 1), null)
  const blocked = { getItem() { throw Error() }, setItem() { throw Error() }, removeItem() { throw Error() } }
  saveReplay({ ...copy, rows }, blocked)
  assert.equal(loadReplay(copy, blocked), null)
  const cleared = memory()
  saveReplay({ ...copy, rows }, cleared, 0)
  clearReplay(cleared)
  assert.equal(loadReplay(copy, cleared, 1), null)
  const untagged = memory()
  saveReplay({ zone: 'UTC', rows }, untagged, 0)
  assert.equal(untagged.map.size, 0)
})
