import { regions, ease, clamp } from './regions.js'
import { planStats } from './statistics.js'
import { weeklyHeat, heatAt } from './heat.js'
import { history, records } from './history.js'

const dayMs = 86400000
const dayOf = (date) => Date.parse(date) / dayMs
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthFormat = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const groups = [
  ['arm', 'leftArm', 'forearm', 'leftForearm'],
  ['chest', 'waist', 'abdomen', 'hips', 'shoulders', 'neck'],
  ['thigh', 'rightThigh', 'calf', 'leftCalf'],
]
export const compareSeconds = 6

// Calendar time drives both the turn and the training window. Only actual
// readings anchor a curve, independently for every site and side.
export function plan(rows, duration, { short = false, maxCalendar = short ? 48 : Infinity, startDate } = {}) {
  const start = dayOf(startDate ?? rows[0]?.date) || 0
  const finish = dayOf(rows.at(-1)?.date) || start
  // The short trial compresses the calendar, preserving the two-second final hold.
  const fullCalendar = Math.max(12, Math.ceil(((finish - start) / 7) * 1.25))
  const calendarEnd = duration ?? Math.min(maxCalendar, fullCalendar)
  const turnEnd = duration ?? calendarEnd + 2
  const series = {},
    workouts = [],
    events = []
  const medals = new Map()
  for (const { row, kind, value, lift } of records(rows).values())
    medals.set(row, { kind, value, lift })
  for (const row of rows) {
    const day = dayOf(row.date)
    const at = ((day - start) / Math.max(1, finish - start)) * calendarEnd
    if (row.lift) workouts.push({ ...row, day })
    for (const [id, value] of Object.entries(row.readings ?? {})) {
      if (
        !Object.hasOwn(regions, id) ||
        !['number', 'string'].includes(typeof value) ||
        !Number.isFinite(+value) ||
        +value <= 0
      )
        continue
      const samples = (series[id] ??= [])
      if (samples.at(-1)?.day === day) samples.pop()
      samples.push({ day, value })
    }
    if (day < start) continue
    events.push({
      ...row,
      day: row.date,
      date: dateFormat.format(day * dayMs),
      at,
      medal: medals.get(row),
    })
  }
  const comparisons = []
  for (const group of groups) {
    const candidates = []
    for (const id of group) {
      const samples = series[id]
      if (!samples || samples.length < 2) continue
      const first = samples[0],
        last = samples.at(-1)
      const delta = last.value - first.value
      if (delta) candidates.push({ id, first, last, delta })
    }
    const best = candidates.sort(
      (a, b) => Math.abs(b.delta) - Math.abs(a.delta),
    )[0]
    if (best)
      comparisons.push({
        ...best,
        at: turnEnd + compareSeconds * comparisons.length,
      })
  }
  return {
    start,
    finish,
    series,
    events,
    workouts,
    weeks: weeklyHeat(workouts, finish),
    calendarEnd,
    comparisons,
    turnEnd,
    // About 14.9 seconds per turn (1.75× the earlier 26 s, D39), rounded
    // to whole turns so the figure always ends facing forward.
    rotations: Math.max(1, Math.round(turnEnd / (26 / 1.75))),
    end: turnEnd + comparisons.length * compareSeconds,
  }
}

// One timeline per source. Demo and personal rows are never combined.
export function timeline(rows, options) {
  const replay = plan(rows, undefined, options)
  return { ...replay, replay, flights: planStats(replay.events, replay.turnEnd) }
}
export const demo = timeline(history)
export const { replay, flights } = demo
export const { events, turnEnd, end, comparisons } = replay

function readShape(series, day, reduced) {
  const shape = {}
  for (const [id, samples] of Object.entries(series)) {
    const previous = samples.findLast((s) => s.day <= day)
    if (!previous) continue
    const next = samples.find((s) => s.day > day)
    let value = +previous.value
    if (next && !reduced)
      value +=
        (next.value - value) *
        ease((day - previous.day) / (next.day - previous.day))
    shape[id] = value / samples[0].value - 1
  }
  return shape
}

// Short acceleration and deceleration with constant angular speed between.
function turn(t) {
  const ramp = 0.022
  if (t < ramp) return (t * t) / (2 * ramp * (1 - ramp))
  if (t > 1 - ramp) return 1 - turn(1 - t)
  return (t - ramp / 2) / (1 - ramp)
}

export function frame(time, reduced = false, timeline = replay) {
  const {
    start,
    finish,
    series,
    turnEnd,
    comparisons,
    weeks,
    calendarEnd,
    end,
  } = timeline
  const t = clamp(time / turnEnd)
  const calendarDay =
    start === finish ? finish + 5.6 : time < calendarEnd
      ? start + (time / calendarEnd) * (finish - start)
      : finish + (time - calendarEnd) * 5.6
  const day = Math.min(finish, calendarDay)
  const shape = readShape(series, day, reduced)
  const angle = reduced ? 0 : 2 * Math.PI * timeline.rotations * turn(t)
  const heat = heatAt(weeks, calendarDay, finish, reduced)
  const cooling = ease((turnEnd - time) / 0.85)
  for (let i = 0; i < heat.length; i++) heat[i] *= cooling
  const index = Math.floor((time - turnEnd) / compareSeconds)
  const comparison = comparisons[index]
  const elapsed = comparison ? time - comparison.at : 0
  const focus = comparison?.id ?? null
  const progress = reduced
    ? Number(elapsed >= 2.8)
    : ease((elapsed - 2.2) / 1.35)
  const priorShape = { ...shape }
  if (focus) {
    // Return the measured regions to their initial sizes during the glide.
    const reset = reduced ? 1 : ease(elapsed / 0.95)
    const scale = 1 - reset * (1 - progress)
    priorShape[focus] = 0
    shape[focus] *= scale
    if (comparison.paired) {
      priorShape[comparison.paired] = 0
      shape[comparison.paired] *= scale
    }
  }
  const cue = focus
    ? reduced
      ? 0.75
      : ease((elapsed - 0.75) / 0.55) * ease((5.22 - elapsed) / 0.55)
    : 0
  const sweep = reduced ? 0.5 : ease((elapsed - 2) / 1.9)
  const date = dayMs * Math.floor(day + 1e-8)
  return {
    time,
    day,
    shape,
    priorShape,
    angle,
    heat,
    comparison,
    focus,
    elapsed,
    progress,
    cue,
    sweep,
    reduced,
    date: monthFormat.format(date),
    exactDate: dateFormat.format(date),
    previousFocus: comparisons[index - 1]?.id,
    finalShot: index === comparisons.length - 1,
    done: time >= end,
  }
}

export function shot(
  { focus, previousFocus, elapsed, finalShot, reduced },
  aspect,
) {
  const home = { x: 0, y: 90, size: Math.max(201, 130 / aspect) }
  if (!focus || reduced) return home
  function close(id) {
    if (!id) return home
    const {
      center: [x, y],
      height,
      width,
    } = regions[id]
    return { x, y, size: Math.max(height, width / aspect) }
  }
  function glide(a, b, p) {
    return {
      x: a.x + (b.x - a.x) * p,
      y: a.y + (b.y - a.y) * p,
      size: a.size * (b.size / a.size) ** p,
    }
  }
  const target = close(focus)
  if (finalShot && elapsed > 4.85)
    return glide(target, home, ease((elapsed - 4.85) / 1.15))
  return glide(close(previousFocus), target, ease(elapsed / 1.15))
}
