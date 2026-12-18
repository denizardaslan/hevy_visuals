// Synthetic Hevy-shaped records only. Never paste account responses here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalize, validTimeZone } from '../server/normalize.mjs'
import { timeline, frame } from '../study/story.js'
import { muscles } from '../study/heat.js'

const templates = [
  { id: 'T-BENCH', title: 'Bench Press (Barbell)', primary_muscle_group: 'chest', secondary_muscle_groups: ['triceps', 'shoulders'] },
  { id: 'T-RUN', title: 'Running', primary_muscle_group: 'cardio', secondary_muscle_groups: [] },
  { id: 'T-ROW', title: 'Seated Row (Cable)', primary_muscle_group: 'upper_back', secondary_muscle_groups: ['lats', 'biceps', 'traps'] },
]
const set = (type, weight_kg, reps) => ({ type, weight_kg, reps, distance_meters: null, duration_seconds: null, rpe: null })
function workout(id, start, minutes, exercises) {
  return {
    id,
    title: 'Private title',
    description: 'Private description',
    start_time: start,
    end_time: new Date(Date.parse(start) + minutes * 60000).toISOString(),
    exercises,
  }
}
const bench = (sets) => ({ index: 0, title: 'Bench Press (Barbell)', notes: 'private note', exercise_template_id: 'T-BENCH', sets })

test('workouts keep working sets, top weight, mapped muscles and the local date', () => {
  const { rows, summary } = normalize(
    {
      workouts: [
        workout('w2', '2025-03-02T22:30:00Z', 50, [
          bench([set('warmup', 20, 10), set('normal', 60, 8), set('failure', 62.5, 5), set('dropset', 40, 12)]),
          { index: 1, title: 'Running', exercise_template_id: 'T-RUN', sets: [{ type: 'normal', distance_meters: 3000, duration_seconds: 900 }] },
          { index: 2, title: 'Mystery', exercise_template_id: 'T-NONE', sets: [set('normal', 10, 10)] },
          { index: 3, title: 'Warmup only', exercise_template_id: 'T-BENCH', sets: [set('warmup', 20, 5)] },
        ]),
        workout('w1', '2025-02-01T09:00:00Z', 30, []),
        // The same workout returned on two pages.
        workout('w2', '2025-03-02T22:30:00Z', 50, []),
        { id: 'bad', start_time: 'not a date', exercises: [] },
      ],
      measurements: [],
      templates,
    },
    'Europe/Istanbul',
  )
  assert.equal(rows.length, 2)
  assert.deepEqual(rows[0], { date: '2025-02-01', lift: 'Workout', volumeKg: 0, exercises: [], sets: 0, reps: 0, minutes: 30 })
  const [main, run, mystery] = rows[1].exercises
  // 22:30 UTC is the next calendar day in Istanbul.
  assert.equal(rows[1].date, '2025-03-03')
  assert.equal(rows[1].lift, 'Bench Press (Barbell)')
  assert.equal(rows[1].kg, 62.5)
  assert.deepEqual(main, { lift: 'Bench Press (Barbell)', sets: 3, reps: 25, kg: 62.5, muscles: { triceps: 0.5, shoulders: 0.5, chest: 1 } })
  assert.equal(run.muscles, undefined)
  assert.equal(mystery.muscles, undefined)
  assert.equal(rows[1].exercises.length, 3)
  assert.equal(rows[1].sets, 5)
  assert.equal(rows[1].volumeKg, 60 * 8 + 62.5 * 5 + 40 * 12 + 10 * 10)
  assert.equal(rows[1].minutes, 50)
  assert.equal(summary.unmappedExercises, 2)
  assert.equal(summary.timeZone, 'Europe/Istanbul')
})

test('measurements map sites and sides, keep precision and drop empty values', () => {
  const { rows, summary } = normalize({
    workouts: [],
    measurements: [
      { date: '2025-01-05', weight_kg: 80, fat_percent: 18, picture_url: 'https://example.invalid/p.jpg' },
      { date: '2025-01-10', right_bicep_cm: 33.5, left_bicep_cm: 33, waist: 81, neck_cm: null, chest_cm: 0, hips: -2, left_thigh: '55' },
      { date: '2025-02-10', left_thigh: 56.25, right_calf: 37, left_calf: 36.9 },
      { date: '2025-02-10', left_thigh: 56.5 },
      { date: '2025-13', waist: 80 },
    ],
  })
  assert.deepEqual(rows, [
    { date: '2025-01-10', readings: { arm: '33.5', leftArm: '33', waist: '81' } },
    { date: '2025-02-10', readings: { thigh: '56.5' } },
  ])
  assert.deepEqual(summary.regions, ['arm', 'leftArm', 'thigh', 'waist'])
  assert.equal(JSON.stringify(rows).includes('picture'), false)
  assert.equal(JSON.stringify(rows).includes('80'), false)
})

test('the payload omits private fields', () => {
  const { rows } = normalize({
    workouts: [workout('w9', '2025-05-01T10:00:00Z', 40, [bench([set('normal', 50, 5)])])],
    measurements: [{ date: '2025-05-01', weight_kg: 91, chest_cm: 100, picture_url: 'https://example.invalid/x' }],
    templates,
  })
  const text = JSON.stringify(rows)
  for (const banned of ['Private', 'private', 'w9', 'example.invalid', 'T-BENCH', '91', 'weight_kg', 'description'])
    assert.equal(text.includes(banned), false, banned)
})

test('an unknown time zone falls back to UTC', () => {
  assert.equal(validTimeZone('Mars/Olympus'), 'UTC')
  assert.equal(validTimeZone(undefined), 'UTC')
  assert.equal(validTimeZone('America/New_York'), 'America/New_York')
})

const chest = muscles.indexOf('chest')
const bodyRows = (measurements, workouts = []) =>
  normalize({ workouts, measurements, templates }, 'UTC').rows

test('workouts alone light the figure without changing its shape', () => {
  const t = timeline(
    bodyRows([], [
      workout('a', '2025-01-06T10:00:00Z', 45, [bench([set('normal', 60, 8), set('normal', 60, 8)])]),
      workout('b', '2025-01-20T10:00:00Z', 45, [bench([set('normal', 60, 8)])]),
    ]),
  )
  assert.deepEqual(t.comparisons, [])
  assert.equal(t.end, t.turnEnd)
  const lit = Array.from({ length: 40 }, (_, i) => frame((i / 40) * t.calendarEnd, false, t))
  assert.ok(lit.some((f) => f.heat[chest] > 0.05))
  assert.ok(lit.every((f) => Object.keys(f.shape).length === 0))
})

test('weight-only and single readings never change shape', () => {
  assert.deepEqual(bodyRows([{ date: '2025-01-01', weight_kg: 70 }, { date: '2025-02-01', weight_kg: 72 }]), [])
  const t = timeline(bodyRows([{ date: '2025-01-01', waist: 80 }]))
  assert.deepEqual(t.comparisons, [])
  assert.equal(frame(t.end, false, t).shape.waist, 0)
})

test('regions measured on different dates are compared independently', () => {
  const t = timeline(
    bodyRows([
      { date: '2025-01-01', right_bicep_cm: 30 },
      { date: '2025-02-01', left_thigh: 50 },
      { date: '2025-04-01', right_bicep_cm: 31.5 },
      { date: '2025-06-01', left_thigh: 49 },
    ]),
  )
  assert.deepEqual(
    t.comparisons.map((c) => [c.id, c.first.value, c.last.value]),
    [
      ['arm', '30', '31.5'],
      ['thigh', '50', '49'],
    ],
  )
  // Before its first reading the thigh is absent, not zero-filled.
  assert.equal(frame(0, false, t).shape.thigh, undefined)
})

test('personal records use Hevy titles without equipment brackets', () => {
  const t = timeline(
    bodyRows([], [
      workout('a', '2025-01-06T10:00:00Z', 45, [bench([set('normal', 60, 8)])]),
      workout('b', '2025-01-13T10:00:00Z', 45, [bench([set('normal', 65, 5)])]),
      // Medals clear before the finale, so the record needs later dates.
      workout('c', '2025-04-14T10:00:00Z', 45, [bench([set('normal', 60, 5)])]),
    ]),
  )
  assert.ok(t.flights.some((f) => f.label === 'Bench Press PR' && f.value === '65 kg'))
})

import { personalReplay } from '../study/personal.js'

test('personal name matches provide heat without adding readings', () => {
  const rows = ['2025-01-01', '2025-01-29'].map(date => ({
    date, lift: 'Bench Press (Barbell)', exercises: [{ lift: 'Bench Press (Barbell)', sets: 5 }],
  }))
  const actual = personalReplay(rows)
  assert.ok(actual.matched)
  const t = timeline(actual.rows)
  assert.equal(t.comparisons.length, 0)
  assert.deepEqual(t.series, {})
  for (const reduced of [false, true]) {
    const active = frame(t.end - 1, reduced, t).heat
    assert.ok(active[chest] > 0)
    const fading = frame(t.end - 0.425, reduced, t).heat[chest]
    assert.ok(fading > 0 && fading < active[chest])
    assert.ok(frame(t.end, reduced, t).heat.every(v => v === 0))
    assert.deepEqual(frame(t.end - 1, reduced, t).heat, active)
  }
  assert.equal(rows[0].exercises[0].muscles, undefined)
  assert.deepEqual(personalReplay([]).rows, [])
})

test('one-day workouts light immediately, supplied shares win and demo names do not leak', () => {
  const single = (exercise) => timeline(personalReplay([{
    date: '2025-01-12', lift: exercise.lift, exercises: [{ sets: 4, ...exercise }],
  }]).rows)
  const t = single({ lift: 'Bench Press (Barbell)', muscles: { shoulders: 1 } })
  for (const reduced of [true, false]) {
    const heat = frame(0, reduced, t).heat
    assert.ok(heat[muscles.indexOf('shoulders')] > 0)
    assert.equal(heat[chest], 0)
    assert.ok(frame(t.end, reduced, t).heat.every(v => v === 0))
    assert.ok(frame(0, reduced, single({lift: 'Bench press'})).heat.every(v => v === 0))
  }
})

test('short replay preserves all weeks and restores the same frame after seeking', () => {
  const rows = ['2025-01-01', '2025-07-01', '2026-01-01'].map(date => ({
    date, lift: 'Bench Press (Barbell)', exercises: [{ lift: 'Bench Press (Barbell)', sets: 5 }],
  }))
  const data = personalReplay(rows).rows
  const full = timeline(data)
  const short = timeline(data, { short: true })
  assert.equal(short.end, 50)
  assert.equal(short.rotations, 3)
  assert.ok(full.end > short.end)
  assert.deepEqual(short.weeks, full.weeks)
  assert.deepEqual(short.workouts, full.workouts)
  for (const reduced of [false, true]) {
    const first = frame(0, reduced, short)
    const mid = frame(24, reduced, short)
    assert.equal(mid.exactDate, frame(full.calendarEnd / 2, reduced, full).exactDate)
    assert.equal(frame(50, reduced, short).exactDate, frame(full.end, reduced, full).exactDate)
    assert.deepEqual(frame(24, reduced, short), mid)
    assert.deepEqual(frame(0, reduced, short), first)
  }
  assert.equal(timeline(data.slice(0, 1), { short: true }).end, 14)
})
