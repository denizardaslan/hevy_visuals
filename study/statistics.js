import { ease } from './regions.js'

// Use only workouts available when this date appears. A medal earned earlier
// can finish travelling on the next date, but it never appears in advance.
function statsFor(event, workouts) {
  const total = (key) => workouts.reduce((sum, row) => sum + row[key], 0)
  const stats = []
  function add(icon, label, value, unit = '', record = false) {
    if (Number.isFinite(value) && value > 0)
      stats.push({
        icon,
        label,
        value: String(value) + (unit ? ' ' + unit : ''),
        record,
      })
  }
  if (event.medal?.kind === 'weight')
    add(
      'trophy',
      // Hevy titles name equipment in brackets: "Bench Press (Barbell)".
      event.medal.lift.replace('Barbell curl', 'Curl').replace(/\s*\(.*\)$/, '') +
        ' PR',
      event.medal.value,
      'kg',
      true,
    )
  if (event.medal?.kind === 'duration')
    add('watch', 'Longest', event.medal.value, 'min', true)
  if (event.lift && event.medal?.kind !== 'duration')
    add('watch', 'Session', event.minutes, 'min')
  if (!workouts.length) return stats
  add('flame', 'Workouts', workouts.length)
  add('bar', 'Total sets', total('sets'))
  add('clock', 'Gym time', Math.floor(total('minutes') / 60), 'h')
  add('bolt', 'Total reps', total('reps'))
  add(
    'calendar',
    event.date.split(' ')[1] + ' visits',
    workouts.filter((w) => w.day.slice(0, 7) === event.day.slice(0, 7)).length,
  )
  add(
    'watch',
    'Avg time',
    Math.round(total('minutes') / workouts.length),
    'min',
  )
  return stats
}

// Choose actual workout dates about 1.3 seconds apart. Reserve space for
// records and let previous flights clear during a break in training.
export function planStats(events, turnEnd) {
  const flights = []
  const workouts = []
  const records = events.filter((e) => e.medal)
  for (const event of events) {
    if (!event.lift) continue
    workouts.push(event)
    if (event.at > turnEnd - 4) break
    if (
      !event.medal &&
      (event.at - (flights.at(-1)?.at ?? -2) < 1.27 ||
        records.some((r) => r.at > event.at && r.at - event.at < 1.27))
    )
      continue
    const options = statsFor(event, workouts)
    const stat = options.find(
      (s) => s.record || !flights.slice(-5).some((f) => f.label === s.label),
    )
    if (stat)
      flights.push({
        ...stat,
        at: event.at,
        day: event.day,
        life: Math.min(6.3, turnEnd - event.at),
        id: flights.length,
      })
  }
  return flights
}

export function visibleStats(flights, time, reduced = false) {
  const active = flights.filter((f) => time >= f.at && time < f.at + f.life)
  // Each side holds a fixed value until the next card on that side.
  const cards = reduced ? active.slice(-2) : active
  return cards.map((f) => {
    const elapsed = time - f.at
    const t = elapsed / f.life
    // Short flights can traverse just part of the regular medal path.
    const motion = f.rise ? elapsed / f.rise.seconds : t
    const gleam = reduced ? 0 : Math.pow(Math.max(0, Math.cos(motion * 12 - 4.4)), 6)
    const y = reduced ? 0.43 : (f.rise?.start ?? 1.04) - 1.11 * motion
    const fade = f.rise ? ease((1 - t) / 0.25) : ease(y / 0.44)
    const alpha = reduced ? 1 : ease(t / 0.14) * fade
    const depth = f.record ? 1 : [0.8, 0.91, 0.76, 0.87][f.id % 4]
    const phase = motion * 2 * Math.PI + f.id * 2.4
    const scale = reduced
      ? 1
      : depth *
        (0.84 + 0.16 * ease(motion / 0.22)) *
        (1 - 0.17 * ease((motion - 0.55) / 0.4))
    const drift = reduced ? 0 : Math.sin(phase)
    const cell = reduced ? 0 : Math.floor(elapsed * 20 + f.id * 13) % 64
    return { ...f, gleam, y, alpha, scale, drift, cell }
  })
}

// Count complete workout rows, including sessions too late for a rising medal.
export function trainingTotals({ workouts, weeks }) {
  let sets = 0, minutes = 0, timed = 0
  for (const workout of workouts) {
    if (Number.isFinite(workout.sets) && workout.sets > 0) sets += workout.sets
    if (Number.isFinite(workout.minutes) && workout.minutes > 0) {
      minutes += workout.minutes
      timed++
    }
  }
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
  const count = n => number.format(n)
  const duration = n => {
    if (!timed) return '—'
    return count(n) + 'h' + (timed < workouts.length ? '+' : '')
  }
  function stat(icon, label, total, format) {
    const at = progress => format(progress >= 1 ? total : Math.floor(total * progress))
    return { icon, label, value: at(1), at }
  }
  return [
    stat('flame', 'Workouts', workouts.length, count),
    stat('bar', 'Sets', sets, count),
    stat('clock', 'Gym time', Math.round(minutes / 60), duration),
    // weeklyHeat creates a bucket for every workout week, even without mapped sets.
    stat('calendar', 'Active weeks', weeks.size, count),
  ]
}
