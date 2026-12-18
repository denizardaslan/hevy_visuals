// Fictional dates, centimetres, working-set weights and workout durations.
// The long break and uneven check-ins exercise the same edit as dense weeks.
const readings = [
  {
    date: '2024-01-03',
    readings: {
      neck: '36',
      shoulders: '110',
      chest: '94',
      arm: '29.0',
      leftArm: '28.6',
      forearm: '25.2',
      leftForearm: '25.0',
      waist: '78',
      abdomen: '82',
      hips: '94',
      thigh: '50.0',
      rightThigh: '50.4',
      calf: '35.0',
      leftCalf: '34.6',
    },
  },
  { date: '2024-04-12', readings: { arm: '29.4', chest: '96' } },
  { date: '2024-09-22', readings: { chest: '97', arm: '31.2', waist: '77.5' } },
  { date: '2025-02-08', readings: { thigh: '50.5', waist: '76', arm: '31.6' } },
  {
    date: '2025-07-14',
    readings: { thigh: '52.0', calf: '35.4', chest: '99' },
  },
  {
    date: '2025-12-28',
    readings: {
      neck: '37.5',
      shoulders: '115',
      chest: '100',
      arm: '32.4',
      leftArm: '31.8',
      forearm: '27.1',
      leftForearm: '26.8',
      waist: '75.5',
      abdomen: '79',
      hips: '96',
      thigh: '53.5',
      rightThigh: '53.7',
      calf: '36.5',
      leftCalf: '36.3',
    },
  },
]

// Each block has a rotating main lift and two regular accessory slots.
// The overlap keeps a weekly pattern visible as individual sessions change.
const blocks = [
  [
    'Bench press',
    'Barbell curl',
    'Overhead press',
    'Cable crunch',
    'Bench press',
    'Squat',
  ],
  [
    'Squat',
    'Calf raise',
    'Romanian deadlift',
    'Squat',
    'Triceps extension',
    'Overhead press',
  ],
  [
    'Overhead press',
    'Cable row',
    'Lat pulldown',
    'Triceps extension',
    'Cable row',
    'Barbell curl',
  ],
  [
    'Lat pulldown',
    'Romanian deadlift',
    'Cable row',
    'Squat',
    'Calf raise',
    'Lat pulldown',
  ],
  [
    'Squat',
    'Romanian deadlift',
    'Calf raise',
    'Overhead press',
    'Squat',
    'Triceps extension',
  ],
  [
    'Bench press',
    'Barbell curl',
    'Cable crunch',
    'Squat',
    'Overhead press',
    'Barbell curl',
  ],
]
const loads = {
  'Barbell curl': 24,
  Squat: 85,
  'Bench press': 65,
  'Cable crunch': 30,
  'Lat pulldown': 50,
  'Overhead press': 35,
  'Calf raise': 60,
  'Romanian deadlift': 70,
  'Cable row': 45,
  'Triceps extension': 20,
}
function workouts() {
  const rows = []
  for (let day = 0; day < 720; day += 3) {
    if (day >= 280 && day < 337) continue
    const date = new Date(Date.UTC(2024, 0, 5 + day)).toISOString().slice(0, 10)
    const lift =
      day === 72
        ? 'Barbell curl'
        : day === 477
          ? 'Squat'
          : blocks[Math.floor(day / 120)][(day / 3) % 6]
    const block = blocks[Math.floor(day / 120)]
    const offset = Math.floor(day / 15) % block.length
    const lifts = [...new Set([lift, ...block.slice(offset), ...block])].slice(
      0,
      3,
    )
    const exercises = lifts.map((name, i) => ({
      lift: name,
      kg:
        i === 0 && day === 72 ? 32 : i === 0 && day === 477 ? 105 : loads[name],
      sets: i === 0 ? 3 + (day % 4) : 2 + ((day + i) % 3),
    }))
    const sets = exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
    rows.push({
      date,
      lift,
      kg: exercises[0].kg,
      exercises,
      sets,
      reps: sets * (8 + (day % 5)),
      // The fictional sessions use the same rep count for every set that day.
      volumeKg: exercises.reduce((sum, e) => sum + e.kg * e.sets * (8 + day % 5), 0),
      minutes: day === 201 ? 86 : 42 + (day % 23),
    })
  }
  return rows
}

export const history = [...readings, ...workouts()].sort((a, b) =>
  a.date.localeCompare(b.date),
)

// Check every workout before trimming the replay. A first observation and a
// tie never earn a record. Keep only the best record for each lift and time.
export function records(rows) {
  const best = new Map()
  const highlights = new Map()
  function check(key, value, row, kind, lift) {
    if (!Number.isFinite(value) || value <= 0) return
    const last = best.get(key)
    if (last !== undefined && value <= last) return
    best.set(key, value)
    if (last !== undefined) highlights.set(key, { row, kind, value, lift })
  }
  for (const row of rows) {
    if (!row.lift) continue
    for (const { lift, kg } of row.exercises ?? [row])
      if (lift) check('kg:' + lift, kg, row, 'weight', lift)
    check('duration', row.minutes, row, 'duration')
  }
  return highlights
}
