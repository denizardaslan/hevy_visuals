import { ease } from './regions.js'

// Each set contributes to the primary muscle and a smaller share to known
// secondary muscles. This illustrates recent training, never muscle growth.
const targets = {
  'Barbell curl': { biceps: 1, forearms: 0.5 },
  Squat: { quads: 1, glutes: 0.5, core: 0.5 },
  'Bench press': { chest: 1, triceps: 0.5, shoulders: 0.5 },
  'Overhead press': { shoulders: 1, triceps: 0.5 },
  'Cable row': { back: 1, lats: 0.5, biceps: 0.5 },
  'Lat pulldown': { lats: 1, back: 0.5, biceps: 0.5 },
  'Romanian deadlift': { hamstrings: 1, glutes: 0.5, back: 0.5 },
  'Calf raise': { calves: 1 },
  'Cable crunch': { core: 1 },
  'Triceps extension': { triceps: 1 },
}
export const muscles = [
  'biceps',
  'triceps',
  'forearms',
  'shoulders',
  'chest',
  'core',
  'back',
  'lats',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
]
// Unix day zero is Thursday. A week's reading becomes available on Sunday,
// or on the final date of the replay for an incomplete last week.
const sunday = (day) => day + ((3 - (day % 7) + 7) % 7)
const empty = new Float32Array(muscles.length)

export function weeklyHeat(workouts, finish) {
  const weeks = new Map()
  const baselines = new Map()
  for (const row of workouts) {
    const end = Math.min(sunday(row.day), finish)
    if (!weeks.has(end)) weeks.set(end, empty.slice())
    const heat = weeks.get(end)
    for (const { lift, sets, kg, muscles: shares } of row.exercises ?? [row]) {
      // Personal rows carry shares from Hevy's exercise metadata.
      const target =
        shares ?? (Object.hasOwn(targets, lift) ? targets[lift] : null)
      if (!target || !Number.isFinite(sets) || sets <= 0) continue
      const loaded = Number.isFinite(kg) && kg > 0
      if (loaded && !baselines.has(lift)) baselines.set(lift, kg)
      const load = loaded
        ? Math.max(0.5, Math.min(1.75, kg / baselines.get(lift)))
        : 1
      for (const [id, share] of Object.entries(target)) {
        const i = muscles.indexOf(id)
        if (i >= 0 && Number.isFinite(share)) heat[i] += sets * share * load
      }
    }
  }
  for (const heat of weeks.values())
    for (let i = 0; i < heat.length; i++) heat[i] = 1 - Math.exp(-heat[i] / 8)
  return weeks
}

// Crossfade once per week. Empty weeks are explicit rests even when there
// are no events in the timeline. Never read the coming week's activity.
export function heatAt(weeks, day, finish, reduced = false) {
  const lastSunday = 7 * Math.floor((Math.min(day, finish) - 3) / 7) + 3
  const current = weeks.get(lastSunday) ?? empty
  function blend(from, to, days) {
    const t = ease(days / 5.6)
    return from.map((value, i) => value + (to[i] - value) * t)
  }
  const previous = weeks.get(lastSunday - 7) ?? empty
  if (day >= finish && finish !== lastSunday) {
    const last = weeks.get(finish) ?? empty
    if (reduced) return last.slice()
    // An incomplete final week can begin while the prior blend is underway.
    const atFinish = blend(previous, current, finish - lastSunday)
    return blend(atFinish, last, day - finish)
  }
  return reduced ? current.slice() : blend(previous, current, day - lastSunday)
}

// Tapered volumes in the rest mesh. Separate front and rear surfaces using
// depth, and keep the arms independent where the hands pass the thighs.
export function heatWeights(x, y, z, arm) {
  x = Math.abs(x)
  const torso = 1 - arm
  function muscle(cx, cy, cz, rx, ry, rz) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2
    return ease((1 - d) / 0.82)
  }
  const armX = 24.5 - (y - 125) * 0.29
  const legX = 12 - (y - 70) * 0.08
  const front = ease((z - 0.5) / 5)
  const rear = ease((-z - 0.5) / 5)
  const midline = ease((x - 0.12) / 1.35)

  // Follow the clavicle, sternum and curved lower margin of the pectoral.
  const pec =
    front *
    midline *
    ease((19.5 - x - 0.08 * (y - 137) ** 2) / 3) *
    ease((y - 127.2 - 0.042 * (x - 7) ** 2) / 4.5) *
    ease((146 - 0.028 * (x - 5) ** 2 - y) / 5) *
    (0.92 + 0.08 * Math.cos((y - 138 + 0.16 * x) * 0.84))
  const abs =
    front *
    midline *
    ease(
      (7.8 + 0.08 * (y - 118) - x - 0.021 * Math.max(0, 115 - y) ** 2) / 2.6,
    ) *
    ease((y - 102 - 0.38 * x) / 5) *
    ease((129 - y) / 3) *
    (1 -
      0.56 *
        ease((y - 108) / 6) *
        Math.pow(Math.max(0, Math.cos((y - 0.19 * x - 110) * 1.08)), 2))
  const oblique =
    muscle(10.6 + 0.12 * (y - 116), 116, 7, 4.8, 13, 7) *
    ease((x - 6.2 - 0.08 * (y - 116)) / 2) *
    (0.85 + 0.15 * Math.sin(y * 1.2 + x))
  // Inverted kite at the spine, flanked by the two outward fans of the lats.
  const traps =
    rear *
    midline *
    ease((155.5 - y - x * 0.58) / 5) *
    ease((y - 116 - x * 1.32) / 5) *
    ease((19 - x) / 7)
  const lats =
    rear *
    midline *
    ease((x + 0.05 - 0.67 * (y - 118)) / 4) *
    ease((y - 103 - x * 0.78) / 9) *
    ease((145 - y) / 6) *
    (0.91 + 0.09 * Math.sin(y * 0.87 - x * 0.71))
  const shoulder =
    muscle(22.8, 141, -1.2, 8.6, 11.2, 9) *
    ease((x - 15.2 + 0.26 * (y - 142)) / 5)
  const elbow = ease((y - 115.2) / 4)
  const biceps =
    muscle(armX - 0.7, 126.8, 3.1, 5.9, 12.3, 5.6) * elbow * ease((z + 1.3) / 3)
  const triceps =
    muscle(armX + 0.6, 126.4, -4.8, 6.4, 13.6, 6.7) *
    elbow *
    ease((0.6 - z) / 3)
  const forearm =
    muscle(armX + 0.55, 107, 1, 6.5, 13.8, 7.4) *
    ease((116.3 - y) / 4) *
    ease((x - armX + 4.8 - 0.15 * (106 - y)) / 4)
  // Leave a shallow groove between the three heads of the quadriceps.
  const quad =
    Math.max(
      muscle(legX + 4.7 + 0.12 * (y - 70), 71, 4.2, 5.1, 20, 9),
      muscle(legX - 0.8 + 0.115 * (y - 70), 70, 7.5, 4.3, 21, 7.5),
      muscle(legX - 5 + 0.12 * (y - 66), 65, 5, 4.2, 16, 8),
    ) *
    ease((z + 1.5) / 4) *
    ease((85 + 0.45 * (x - 12) - y) / 6)
  const calf = Math.max(
    muscle(11.5, 38, -6.5, 5, 14.5, 8.5),
    muscle(17.2, 40, -6.8, 5.3, 12.5, 8.5),
  )
  return [
    arm * biceps,
    arm * triceps,
    arm * forearm,
    shoulder,
    torso * pec,
    torso * Math.max(abs, oblique),
    torso * traps,
    torso * lats,
    torso * quad,
    torso *
      Math.max(
        muscle(legX - 3, 70, -6, 6.2, 18, 9),
        muscle(legX + 3.5, 68, -6, 6.3, 20, 9),
      ) *
      ease((-z + 1) / 4) *
      ease((85 - y) / 4),
    torso *
      muscle(9.4, 91.5 + 0.24 * (x - 8), -11.5, 12.6, 12, 9) *
      midline *
      ease((100 - y) / 4) *
      ease((y - 83 + 0.14 * x) / 4),
    torso * calf,
  ]
}
