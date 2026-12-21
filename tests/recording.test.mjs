import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recordingRows } from '../server/recording.mjs'
import { frame } from '../study/story.js'
import { recordingTimeline } from '../study/recording-file.js'

const setup = {
  date: '2024-01-01',
  baseline: { leftArm: 30, waist: 82 },
  fictional: { leftArm: 33, waist: 80, rightThigh: 54 },
}

test('a recording uses the actual workout calendar and only the chosen preview sites', () => {
  const first = { date: '2024-01-02', lift: 'Curl' }
  const recent = { date: '2024-04-02', lift: 'Curl' }
  const last = { date: '2024-05-01', lift: 'Squat' }
  const rows = [first, { date: '2024-02-03', readings: { chest: 100 } }, recent, last]
  const preview = recordingRows(rows, setup)
  assert.deepEqual(preview, [
    { date: setup.date, readings: setup.baseline }, recent, last,
    { date: last.date, readings: { leftArm: 33, waist: 80 } },
  ])
  const replay = recordingTimeline(preview)
  assert.equal(replay.events[0].day, recent.date)
  assert.equal(replay.comparisons[0].first.value, 30)
  assert.equal(replay.turnEnd, 10)
  assert.equal(replay.end, 22)
  assert.equal(frame(10, false, replay.replay).focus, 'leftArm')
  assert.ok(frame(10, false, replay.replay).heat.every((value) => value === 0))
  assert.equal(frame(16, false, replay.replay).focus, 'waist')
  assert.deepEqual(replay.comparisons.map(({ id }) => id), ['leftArm', 'waist'])
  assert.equal(rows[1].readings.chest, 100)
})

test('recording needs a workout after the baseline and valid readings for both dates', () => {
  assert.equal(recordingRows([{ date: setup.date, lift: 'Curl' }], setup), null)
  assert.equal(recordingRows([{ date: '2024-03-01', lift: 'Curl' }], { ...setup, fictional: {} }), null)
})
