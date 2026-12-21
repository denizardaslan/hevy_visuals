import { records } from './history.js'
import { timeline } from './story.js'

// A compact fictional history with distinct push, leg and pull weeks and a break.
const sessions = [
  ['2025-02-03', 48, [['Bench press', 7, 55], ['Overhead press', 4, 30]]],
  ['2025-02-06', 39, [['Barbell curl', 4, 20], ['Triceps extension', 4, 20]]],
  ['2025-02-11', 56, [['Squat', 8, 65], ['Romanian deadlift', 5, 55]]],
  ['2025-02-14', 30, [['Calf raise', 6, 45]]],
  ['2025-02-18', 52, [['Cable row', 8, 40], ['Lat pulldown', 5, 40]]],
  ['2025-02-20', 48, [['Squat', 6, 75], ['Romanian deadlift', 4, 65]]],
  ['2025-03-04', 50, [['Bench press', 8, 60], ['Overhead press', 4, 35]]],
  ['2025-03-07', 61, [['Squat', 8, 75], ['Romanian deadlift', 5, 65]]],
  ['2025-03-11', 57, [['Cable row', 8, 48], ['Lat pulldown', 6, 50]]],
  ['2025-03-14', 51, [['Bench press', 7, 65], ['Triceps extension', 5, 25]]],
]
const workouts = sessions.map(([date, minutes, lifts]) => ({
  date,
  minutes,
  lift: lifts[0][0],
  sets: lifts.reduce((total, [, sets]) => total + sets, 0),
  exercises: lifts.map(([lift, sets, kg]) => ({ lift, sets, kg })),
}))
const rows = [
  { date: '2025-02-03', readings: { leftArm: 31.5, arm: 31.5, waist: 88 } },
  ...workouts,
  { date: '2025-03-14', readings: { leftArm: 34.5, arm: 34.5, waist: 83 } },
]

const replay = timeline(rows, { maxCalendar: 8 })
// Both arms use the same readings. Keep the tape and camera on the left.
const comparisons = replay.comparisons.map((comparison) =>
  comparison.id === 'arm' ? { ...comparison, id: 'leftArm', paired: 'arm' } : comparison,
)
const squat = records(rows).get('kg:Squat')
const countDate = '2025-03-11'
const highlights = [
  { date: workouts[0].date, icon: 'watch', label: 'Session', value: `${workouts[0].minutes} min` },
  { date: squat.row.date, icon: 'trophy', label: 'Squat PR', value: `${squat.value} kg`, record: true },
  { date: countDate, icon: 'flame', label: 'Workouts', value: String(workouts.filter((row) => row.date <= countDate).length) },
]
const flights = highlights.map(({ date, ...stat }, id) => {
  const event = replay.events.find((event) => event.day === date && event.lift)
  const at = Math.max(0.25, event.at)
  return {
    ...stat,
    id,
    at,
    day: date,
    life: Math.min(3.1, replay.turnEnd - at),
    rise: { start: 0.86, seconds: 6.3 },
  }
})

export const shortDemo = { ...replay, comparisons, replay: { ...replay.replay, comparisons }, flights }
