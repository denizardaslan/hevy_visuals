import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shortDemo } from '../study/short-demo.js'
import { frame } from '../study/story.js'
import { trainingTotals, visibleStats } from '../study/statistics.js'

test('short demo keeps the 10-second heatmap, two readings and four totals', () => {
  assert.equal(shortDemo.turnEnd, 10)
  assert.equal(shortDemo.end, 22)
  assert.equal(frame(10, false, shortDemo.replay).focus, 'leftArm')
  assert.equal(frame(16, false, shortDemo.replay).focus, 'waist')
  assert.deepEqual(shortDemo.comparisons.map(({ first, last }) => [first.value, last.value]), [
    [31.5, 34.5], [88, 83],
  ])
  assert.ok(frame(10, false, shortDemo.replay).heat.every((value) => value === 0))
  assert.deepEqual(trainingTotals(shortDemo).map((stat) => stat.value), ['10', '112', '8h', '5'])
})

test('three distinct workout badges play separately and clear by the comparison', () => {
  assert.deepEqual(shortDemo.flights.map(({ label, value }) => [label, value]), [
    ['Session', '48 min'], ['Squat PR', '75 kg'], ['Workouts', '9'],
  ])
  for (const [id, flight] of shortDemo.flights.entries()) {
    assert.ok(flight.at + flight.life <= (shortDemo.flights[id + 1]?.at ?? shortDemo.turnEnd))
    assert.equal(visibleStats(shortDemo.flights, flight.at + flight.life / 2)[0].id, id)
    const [start] = visibleStats([flight], flight.at)
    const [later] = visibleStats([flight], flight.at + 1)
    const [normalStart] = visibleStats([{ at: 0, life: 6.3, id }], 0)
    const [normalLater] = visibleStats([{ at: 0, life: 6.3, id }], 1)
    assert.ok(Math.abs((start.y - later.y) - (normalStart.y - normalLater.y)) < 1e-10)
  }
  assert.deepEqual(visibleStats(shortDemo.flights, shortDemo.turnEnd), [])
})

test('the left-arm callout animates both measured arms in sync', () => {
  for (const reduced of [false, true]) {
    for (const time of [0, 7, 22, 11.5, 12.9, 14, 19, 0]) {
      const state = frame(time, reduced, shortDemo.replay)
      assert.equal(state.shape.arm, state.shape.leftArm)
    }
    const before = frame(11.5, reduced, shortDemo.replay)
    assert.equal(before.focus, 'leftArm')
    assert.equal(before.shape.arm, 0)
    const after = frame(14, reduced, shortDemo.replay)
    assert.equal(after.shape.arm, 34.5 / 31.5 - 1)
  }
})
