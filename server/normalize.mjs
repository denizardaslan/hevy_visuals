// Convert Hevy API records into the player's row format (study/history.js).
// Only the fields the replay needs leave this module: no notes, titles of
// workouts, photos, user identifiers, body weight or profile details.

// Hevy measurement fields → sculpture regions. Unsuffixed Hevy fields are
// assumed to be centimetres like their _cm neighbours (verify, docs/M3.md).
export const measurementFields = {
  neck_cm: 'neck',
  shoulder_cm: 'shoulders',
  chest_cm: 'chest',
  right_bicep_cm: 'arm',
  left_bicep_cm: 'leftArm',
  right_forearm_cm: 'forearm',
  left_forearm_cm: 'leftForearm',
  abdomen: 'abdomen',
  waist: 'waist',
  hips: 'hips',
  left_thigh: 'thigh',
  right_thigh: 'rightThigh',
  right_calf: 'calf',
  left_calf: 'leftCalf',
}

// Hevy muscle groups → heat surfaces (study/heat.js). Groups without a
// matching surface add no light rather than guessing a neighbour.
export const muscleGroups = {
  abdominals: 'core',
  shoulders: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  quadriceps: 'quads',
  hamstrings: 'hamstrings',
  calves: 'calves',
  glutes: 'glutes',
  abductors: 'glutes',
  lats: 'lats',
  upper_back: 'back',
  traps: 'back',
  lower_back: 'back',
  chest: 'chest',
}

export function validTimeZone(zone) {
  if (typeof zone !== 'string' || zone.length > 64) return 'UTC'
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone })
    return zone
  } catch {
    return 'UTC'
  }
}

function calendarDate(iso, timeZone) {
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return null
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(time)
}

const positive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0

export function muscleShares(template) {
  if (!template) return null
  const shares = {}
  for (const group of template.secondary_muscle_groups ?? []) {
    const id = muscleGroups[group]
    if (id) shares[id] = Math.max(shares[id] ?? 0, 0.5)
  }
  const primary = muscleGroups[template.primary_muscle_group]
  if (primary) shares[primary] = 1
  return Object.keys(shares).length ? shares : null
}

function exercise(raw, templates) {
  const working = (raw?.sets ?? []).filter((s) => s && s.type !== 'warmup')
  if (!working.length) return null
  const weights = working.map((s) => s.weight_kg).filter(positive)
  const lift = String(raw.title ?? '').trim() || 'Exercise'
  const row = {
    lift,
    sets: working.length,
    reps: working.reduce((sum, s) => sum + (positive(s.reps) ? s.reps : 0), 0),
  }
  row.volumeKg = working.reduce((total, s) =>
    total + (positive(s.weight_kg) && positive(s.reps) ? s.weight_kg * s.reps : 0), 0)
  if (weights.length) row.kg = Math.max(...weights)
  const muscles = muscleShares(templates.get(raw.exercise_template_id))
  if (muscles) row.muscles = muscles
  return row
}

export function normalizeWorkouts(workouts, templates, timeZone) {
  const seen = new Set()
  const sorted = [...workouts]
    .filter((w) => w && Number.isFinite(Date.parse(w.start_time)))
    .sort(
      (a, b) =>
        Date.parse(a.start_time) - Date.parse(b.start_time) ||
        String(a.id).localeCompare(String(b.id)),
    )
  const rows = []
  for (const w of sorted) {
    // Pages can shift while they are read: keep the first copy of each id.
    if (w.id !== undefined) {
      if (seen.has(w.id)) continue
      seen.add(w.id)
    }
    const exercises = (w.exercises ?? [])
      .slice()
      .sort((a, b) => (a?.index ?? 0) - (b?.index ?? 0))
      .map((e) => exercise(e, templates))
      .filter(Boolean)
    const span = (Date.parse(w.end_time) - Date.parse(w.start_time)) / 60000
    const minutes = span > 0 && span < 24 * 60 ? Math.round(span) : 0
    const main = exercises[0]
    rows.push({
      date: calendarDate(w.start_time, timeZone),
      lift: main?.lift ?? 'Workout',
      ...(main?.kg ? { kg: main.kg } : {}),
      volumeKg: exercises.reduce((sum, e) => sum + e.volumeKg, 0),
      exercises: exercises.map(({ volumeKg, ...exercise }) => exercise),
      sets: exercises.reduce((sum, e) => sum + e.sets, 0),
      reps: exercises.reduce((sum, e) => sum + e.reps, 0),
      minutes,
    })
  }
  return rows
}

export function normalizeMeasurements(measurements) {
  const byDate = new Map()
  for (const m of measurements) {
    if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(m.date ?? '')) continue
    const readings = {}
    for (const [field, id] of Object.entries(measurementFields))
      // String() keeps the recorded precision, e.g. 35.5 or 36.
      if (positive(m[field])) readings[id] = String(m[field])
    if (!Object.keys(readings).length) continue
    // One record per date. A later duplicate replaces the earlier one.
    byDate.set(m.date, { date: m.date, readings })
  }
  return [...byDate.values()]
}

export function normalize({ workouts, measurements, templates }, timeZone) {
  const zone = validTimeZone(timeZone)
  const known = new Map((templates ?? []).map((t) => [t?.id, t]))
  const rows = [
    ...normalizeMeasurements(measurements ?? []),
    ...normalizeWorkouts(workouts ?? [], known, zone),
  ].sort((a, b) => a.date.localeCompare(b.date))
  const lifts = rows.flatMap((r) => r.exercises ?? [])
  return {
    rows,
    summary: {
      workouts: rows.filter((r) => r.lift).length,
      measurementDates: rows.filter((r) => r.readings).length,
      regions: [
        ...new Set(rows.flatMap((r) => Object.keys(r.readings ?? {}))),
      ].sort(),
      unmappedExercises: new Set(
        lifts.filter((e) => !e.muscles).map((e) => e.lift),
      ).size,
      timeZone: zone,
    },
  }
}
