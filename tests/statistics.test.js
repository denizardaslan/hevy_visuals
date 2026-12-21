import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flights, turnEnd, end, plan } from '../study/story.js'
import { planStats, visibleStats, trainingTotals } from '../study/statistics.js'

test('multiple simultaneous statistics, without duplicating records', () => {
  assert.ok(flights.length >= 18)
  assert.deepEqual(
    flights.filter((f) => f.record).map((f) => [f.label, f.value]),
    [
      ['Curl PR', '32 kg'],
      ['Longest', '86 min'],
      ['Squat PR', '105 kg'],
    ],
  )
  const stats = visibleStats(flights, 5.4)
  assert.deepEqual(
    stats.map((f) => f.label),
    ['Session', 'Workouts', 'Total sets', 'Gym time'],
  )
  assert.ok(stats.every((f) => f.alpha > 0))
  assert.deepEqual(visibleStats(flights, 5.4), stats)
  for (let t = turnEnd; t <= end; t += 0.2)
    assert.deepEqual(visibleStats(flights, t), [])
  assert.deepEqual(visibleStats(flights, end), [])
})

test('rise continuously and fade progressively through the upper third before removal', () => {
  for (const f of flights) {
    const at = (t) => visibleStats([f], f.at + t * f.life)[0]
    const samples = [0.53, 0.65, 0.75, 0.85, 0.94].map(at)
    assert.equal(samples[0].alpha, 1)
    assert.equal(samples.at(-1).alpha, 0)
    for (let i = 1; i < samples.length; i++) {
      assert.ok(samples[i].y < samples[i - 1].y)
      assert.ok(samples[i].alpha < samples[i - 1].alpha)
    }
    assert.equal(at(1), undefined)
    assert.notEqual(at(0.3).cell, at(0.4).cell)
  }
})

test('stats come from completed workouts and exclude missing totals and later dates', () => {
  const rows = [
    { date: '2025-01-10', lift: 'Squat', minutes: 31, sets: 2, reps: 16 },
    { date: '2025-02-05', lift: 'Squat', minutes: 42, sets: 4, reps: 20 },
    { date: '2025-03-05', lift: 'Squat', minutes: 99, sets: 7, reps: 100 },
  ]
  const schedule = (history) => planStats(plan(history, 42).events, 42)
  const early = schedule(rows)
  assert.equal(early[0].value, '31 min')
  assert.equal(early[1].label, 'Workouts')
  assert.equal(early[1].value, '2')
  assert.deepEqual(schedule([]), [])
  const missing = schedule([{ date: rows[0].date, lift: 'Curl' }])
  assert.ok(
    !missing.some((f) => ['bar', 'bolt', 'watch', 'clock'].includes(f.icon)),
  )
  const changed = rows.map((r, i) =>
    i === 2 ? { ...r, minutes: 70, sets: 99 } : r,
  )
  assert.deepEqual(early, schedule(changed))
})

test('reduced motion freezes the illustration and shows at most two stats', () => {
  for (let time = 0; time < end; time += 0.2) {
    const cards = visibleStats(flights, time, true)
    assert.ok(cards.length <= 2)
    assert.ok(
      cards.every(
        (f) =>
          f.y === 0.43 &&
          f.alpha === 1 &&
          f.scale === 1 &&
          f.gleam === 0 &&
          f.drift === 0 &&
          f.cell === 0,
      ),
    )
  }
})

test('closing medals count the last workout and preserve time across hours and days', () => {
  const values = rows => trainingTotals(plan(rows.map(row => ({
    date: '2026-01-01', lift: 'Curl', ...row,
  })))).map(s => s.value)
  assert.deepEqual(values([]), ['0', '0', '—', '0'])
  assert.deepEqual(values([{ sets: 3, minutes: 45 }]), ['1', '3', '1h', '1'])
  assert.deepEqual(values([{ sets: 2, minutes: 60 }, { sets: 5, minutes: 0 }]), ['2', '7', '1h+', '1'])
  assert.deepEqual(values([{ sets: 1000, minutes: 1199 }, { sets: 5, minutes: 310 }]), ['2', '1,005', '25h', '1'])
})

test('summary counts up with consistent units and exact endpoints', () => {
  const totals = trainingTotals(plan([{ date: '2026-01-01', lift: 'Curl', sets: 8, minutes: 121 }]))
  assert.deepEqual(totals.map(t => t.at(0)), ['0', '0', '0h', '0'])
  assert.deepEqual(totals.map(t => t.at(0.5)), ['0', '4', '1h', '0'])
  assert.deepEqual(totals.map(t => t.at(1)), ['1', '8', '2h', '1'])

})

test('active weeks include unmapped workouts, cross years and skip measurement-only weeks', () => {
  const workout = date => ({ date, lift: 'Unmapped', exercises: [] })
  const totals = trainingTotals(plan([
    workout('2025-12-29'), workout('2026-01-04'), workout('2026-01-05'),
    { date: '2026-01-13', readings: { arm: 30 } },
    workout('2026-01-21'),
  ]))
  assert.equal(totals[3].label, 'Active weeks')
  assert.equal(totals[3].value, '3')
})

test('dense records share the replay with attendance, volume and time', () => {
  const events = Array.from({ length: 60 }, (_, i) => ({
    day: '2026-01-01', date: '1 Jan 2026', at: i * 0.5,
    lift: 'Lift ' + i, minutes: 45, sets: 8, reps: 80,
    medal: { kind: 'weight', lift: 'Lift ' + i, value: 75 },
  }))
  const schedule = planStats(events, 34)
  assert.equal(schedule.length, 20)
  assert.equal(schedule.filter(f => f.record).length, 8)
  for (const [i, f] of schedule.entries()) {
    if (i) assert.ok(f.at - schedule[i - 1].at >= 1.27)
    assert.ok(schedule.slice(i, i + 5).filter(s => s.record).length <= 2)
  }
  for (const label of ['Workouts', 'Jan visits', 'Total sets', 'Total reps', 'Session', 'Gym time'])
    assert.ok(schedule.some(f => f.label === label), label)
  assert.deepEqual(planStats(events, 34), schedule)
  const later = visibleStats(schedule, 23)
  visibleStats(schedule, 3)
  assert.deepEqual(visibleStats(schedule, 23), later)
  const sparse = planStats(events.map(({ minutes, sets, reps, ...row }) => row), 34)
  assert.ok(sparse.every(f => f.record || ['flame', 'calendar'].includes(f.icon)))
})

test('crossed milestones use the actual totals at the next available workouts', () => {
  const events = Array.from({ length: 53 }, (_, i) => ({
    day: '2026-01-01', date: '1 Jan 2026', at: i, lift: 'Curl', sets: 20, minutes: 30,
  }))
  const schedule = planStats(events, 56)
  assert.deepEqual(schedule.slice(-2).map(f => [f.at, f.label, f.value]), [
    [50, 'Workouts', '51'], [52, 'Total sets', '1060'],
  ])
})
