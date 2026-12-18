import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  events,
  frame,
  end,
  turnEnd,
  comparisons,
  shot,
  plan,
  replay,
} from '../study/story.js'
import { records, history } from '../study/history.js'
import { weeklyHeat, heatAt, heatWeights, muscles } from '../study/heat.js'
import { visualChange } from '../study/regions.js'

const day = (n, readings) => ({
  date: '2024-01-' + String(n).padStart(2, '0'),
  readings,
})

test('nine continuous turns keep a stable wide frame and settle facing forward', () => {
  assert.equal(replay.workouts.length, 221)
  assert.equal(events.length, history.length)
  assert.equal(frame(0).angle, 0)
  assert.equal(replay.rotations, 9)
  assert.equal(frame(turnEnd / 2).angle, 9 * Math.PI)
  assert.equal(frame(turnEnd).angle, 18 * Math.PI)
  const home = shot(frame(0), 0.6)
  for (let t = 0.25; t < turnEnd; t += 0.25) {
    const degreesPerSecond =
      ((frame(t).angle - frame(t - 0.25).angle) * 720) / Math.PI
    // Nine turns peak near 25°/s, about 1.75× the earlier five (D39).
    assert.ok(degreesPerSecond > 0 && degreesPerSecond < 26)
    assert.equal(frame(t).focus, null)
    assert.deepEqual(shot(frame(t), 0.6), home)
  }
  assert.equal(frame(0).exactDate, '3 Jan 2024')
  assert.equal(frame(turnEnd).exactDate, '28 Dec 2025')
  assert.deepEqual(shot(frame(end), 0.6), home)
})

test('interpolate separately between readings, skip gaps and hold endpoints', () => {
  const timeline = plan(
    [
      day(1, { arm: '30.0', waist: '80' }),
      day(3, { leftArm: 31, waist: null }),
      day(5, { arm: 33, waist: 78 }),
      day(9, { arm: -1, leftArm: 32, weight: 77 }),
    ],
    8,
  )
  const at = (t) => frame(t, false, timeline)
  assert.equal(at(1).shape.leftArm, undefined)
  assert.equal(at(2).shape.arm, 31.5 / 30 - 1)
  assert.equal(at(2).shape.waist, 79 / 80 - 1)
  assert.equal(at(2).shape.leftArm, 0)
  assert.equal(at(5).shape.leftArm, 31.5 / 31 - 1)
  assert.equal(at(7).shape.arm, 33 / 30 - 1)
  assert.ok(!Object.hasOwn(at(7).shape, 'weight'))
  assert.deepEqual(at(1), frame(1, false, timeline))
  assert.equal(frame(2, true, timeline).shape.arm, 0)
})

test('one gradual blend per completed calendar week, including rest weeks', () => {
  // Day 3 is Sunday. These two rows in the first week must combine.
  const bench = { lift: 'Bench press', sets: 4, kg: 50 }
  const rows = [
    { day: 0, ...bench },
    { day: 3, ...bench },
    { day: 4, lift: 'Squat', sets: 8 },
  ]
  const weeks = weeklyHeat(rows, 31)
  const chest = muscles.indexOf('chest')
  const quads = muscles.indexOf('quads')
  const at = (t) => heatAt(weeks, t, 31)
  assert.deepEqual(
    weeks.get(3),
    weeklyHeat([{ ...bench, sets: 8, day: 1 }], 31).get(3),
  )
  assert.equal(at(2.99)[chest], 0)
  assert.equal(at(3)[chest], 0)
  assert.ok(at(6)[chest] > 0 && at(6)[chest] < at(9)[chest])
  assert.ok(at(9)[chest] > at(9)[muscles.indexOf('triceps')])
  assert.equal(at(9)[quads], 0)
  assert.deepEqual(at(9), at(10))
  assert.ok(at(13)[quads] > 0 && at(13)[chest] > 0)
  assert.deepEqual(at(16), weeks.get(10))
  assert.ok(at(23).every((v) => v === 0))
  assert.deepEqual(heatAt(weeks, 4, 31, true), weeks.get(3))
  assert.deepEqual(at(7), heatAt(weeklyHeat(rows.slice(0, 2), 31), 7, 31))
  assert.ok(frame(58).heat.every((v) => v === 0))
  assert.ok(frame(66).heat.some((v) => v > 0.5))
  const noTraining = plan(history.filter((r) => r.readings))
  for (const t of [1, 7, 32, 68, 103, 128])
    assert.deepEqual(frame(t).shape, frame(t, false, noTraining).shape)
  const last = weeklyHeat(rows, 4)
  const sample = (t) => heatAt(last, t, 4)
  assert.ok(Math.abs(sample(3.9999)[chest] - sample(4)[chest]) < 0.001)
  assert.deepEqual(sample(10), last.get(4))
})

test('weekly totals respect load on the same lift, missing inputs and accessory sets', () => {
  const previous = { day: 0, lift: 'Bench press', sets: 4, kg: 50 }
  const newer = { day: 9, lift: 'Bench press', sets: 4, kg: 65 }
  const chest = (rows) => weeklyHeat(rows, 31).get(10)[muscles.indexOf('chest')]
  const value = chest([previous, newer])
  assert.ok(value > chest([previous, { ...newer, sets: 2 }]))
  assert.ok(value > chest([previous, { ...newer, kg: 35 }]))
  assert.equal(chest([newer]), chest([{ ...newer, kg: undefined }]))
  assert.equal(chest([{ ...newer, sets: 0 }]), 0)
  assert.equal(chest([{ ...newer, lift: 'Unknown' }]), 0)
  const session = {
    day: 9,
    exercises: [newer, { lift: 'Squat', sets: 5, kg: 120 }],
  }
  const both = weeklyHeat([previous, session], 31).get(10)
  assert.equal(both[muscles.indexOf('chest')], value)
  assert.ok(both[muscles.indexOf('quads')] > 0)
  assert.equal(both[muscles.indexOf('calves')], 0)
  for (const workout of replay.workouts) {
    assert.equal(
      workout.sets,
      workout.exercises.reduce((total, e) => total + e.sets, 0),
    )
  }
})

test('the heatmap separates opposing surfaces and does not spill onto hands', () => {
  const score = (id, x, y, z, arm = 0) =>
    heatWeights(x, y, z, arm)[muscles.indexOf(id)]
  assert.ok(score('chest', 8, 136, 11) > 0.9)
  assert.equal(score('chest', 8, 136, -11), 0)
  assert.ok(score('back', 6, 140, -11) > 0.9)
  assert.equal(score('back', 6, 140, 10), 0)
  assert.ok(score('biceps', 24, 126, 4, 1) > 0.9)
  assert.equal(score('triceps', 24, 126, 4, 1), 0)
  assert.ok(heatWeights(34, 83, 5, 1).every((v) => v === 0))
  assert.ok(heatWeights(0, 170, 0, 0).every((v) => v === 0))
})

test('first and latest comparisons cover three groups and hold a stable frame', () => {
  assert.deepEqual(
    comparisons.map((c) => [c.id, c.first.value, c.last.value]),
    [
      ['arm', '29.0', '32.4'],
      ['chest', '94', '100'],
      ['thigh', '50.0', '53.5'],
    ],
  )
  assert.equal(end, 150)
  for (const { at, id, first, last } of comparisons) {
    const before = frame(at + 1.5),
      after = frame(at + 4)
    assert.equal(before.shape[id], 0)
    assert.equal(after.shape[id], last.value / first.value - 1)
    assert.ok(before.heat.every((n) => n === 0))
    assert.equal(before.angle, 18 * Math.PI)
    assert.equal(before.focus, id)
    assert.deepEqual(before.shape, after.priorShape)
    for (const aspect of [0.64, 2]) {
      assert.deepEqual(shot(before, aspect), shot(after, aspect))
      assert.ok(shot(before, aspect).size < shot(frame(0), aspect).size)
    }
    const mid = frame(at + 2.9)
    assert.ok(mid.progress > 0 && mid.progress < 1)
    assert.deepEqual(shot(mid, 0.64), shot(before, 0.64))
    assert.deepEqual(frame(at + 1.5), before)
  }
  assert.deepEqual(frame(end).shape, frame(turnEnd).shape)
})

test('avoid fabricated comparisons and select one largest change per group', () => {
  assert.equal(plan([]).comparisons.length, 0)
  const one = plan([
    day(1, { arm: 30 }),
    day(2, { arm: '30.0', thigh: 55 }),
    day(3, { arm: NaN }),
  ])
  assert.equal(one.comparisons.length, 0)
  const sparse = plan([
    day(1, { arm: 28, waist: 95, chest: 96 }),
    day(2, { waist: 93, chest: 98 }),
    day(3, { arm: 28, waist: 90 }),
  ])
  assert.deepEqual(
    sparse.comparisons.map((c) => [c.id, c.delta]),
    [['waist', -5]],
  )
  assert.equal(
    frame(sparse.turnEnd + 4, false, sparse).shape.waist,
    90 / 95 - 1,
  )
})

test('reduced motion stays frontal with discrete before and after readings', () => {
  for (let t = 0; t <= end; t += 0.5) {
    const f = frame(t, true)
    assert.equal(f.angle, 0)
    assert.deepEqual(shot(f, 0.6), shot(frame(0), 0.6))
    assert.ok([0, 1].includes(f.progress))
    assert.equal(f.sweep, 0.5)
  }
  assert.equal(frame(turnEnd + 1, true).shape.arm, 0)
  assert.equal(frame(turnEnd + 4, true).shape.arm, 32.4 / 29 - 1)
})

test('records need a comparable workout and ties do not repeat', () => {
  const rows = [
    { lift: 'Squat', kg: 90, minutes: 51 },
    { lift: 'Curl', kg: 20, minutes: 50 },
    { lift: 'Squat', kg: 90, minutes: 51 },
    { lift: 'Curl', kg: NaN, minutes: null },
  ]
  assert.equal(records(rows).size, 0)
  rows.push(
    { lift: 'Curl', kg: 24, minutes: 48 },
    { lift: 'Squat', kg: 89, minutes: 45 },
  )
  assert.equal(records(rows).size, 1)
  assert.equal(records(rows).get('kg:Curl').value, 24)
})

test('normal changes track recorded ratios without amplification', () => {
  for (const ratio of [-0.04, 0, 0.025, 0.12])
    assert.equal(visualChange(ratio), ratio)
  assert.equal(visualChange(2), 0.18)
  assert.equal(visualChange(-0.5), -0.18)
})

test('normal playback eases between weekly totals without workout flashes', () => {
  assert.equal(replay.weeks.size, 96)
  const dt = 1 / 30
  let last = frame(0)
  for (let step = 1; step <= replay.calendarEnd * 30; step++) {
    const now = frame(step * dt)
    for (let i = 0; i < muscles.length; i++)
      assert.ok(Math.abs(now.heat[i] - last.heat[i]) < 0.051)
    last = now
  }
  assert.deepEqual(frame(67.25), frame(67.25, false, plan(history)))
})

test('camera pace is independent of weekly training and size interpolation', () => {
  const medium = plan(history)
  for (const rotations of [3, 5, 7]) {
    for (const time of [0, 2.8, 26.8, 39.5, 66, 103, 130, 132, 135]) {
      const changed = frame(time, false, { ...medium, rotations })
      assert.deepEqual(changed.heat, frame(time).heat)
      assert.deepEqual(changed.shape, frame(time).shape)
      if (time >= turnEnd) assert.equal(changed.angle, 2 * Math.PI * rotations)
    }
  }
  assert.equal(plan([]).rotations, 1)
})
