// Centre, tape radii, deformation span and minimum shot dimensions in
// the lean model's coordinate system. Tape radii are illustrative.
export const regions = {}
function region(id, label, center, radii, span, height, width, side = 0) {
  regions[id] = { id, label, center, radii, span, height, width, side }
}
region('neck', 'Neck', [0, 154, 1], [7, 8], 4, 64, 43)
region('shoulders', 'Shoulders', [0, 142, 0], [27, 14], 10, 70, 68)
region('chest', 'Chest', [0, 135, 0], [20, 14], 13, 71, 56)
region('waist', 'Waist', [0, 111, 1], [15, 11], 13, 62, 46)
region('abdomen', 'Abdomen', [0, 104, 0], [16, 13], 10, 65, 48)
region('hips', 'Hips', [0, 93, 0], [20, 15], 12, 68, 56)
for (const s of [-1, 1]) {
  const label = s < 0 ? 'Right' : 'Left'
  region(
    s < 0 ? 'arm' : 'leftArm',
    label + ' upper arm',
    [24.6 * s, 125, -0.5],
    [5.4, 6.2],
    11,
    52,
    32,
    s,
  )
  region(
    s < 0 ? 'forearm' : 'leftForearm',
    label + ' forearm',
    [29.5 * s, 107, 1],
    [5, 5.4],
    11,
    50,
    32,
    s,
  )
  region(
    s < 0 ? 'rightThigh' : 'thigh',
    label + ' thigh',
    [11.6 * s, 70, 0.4],
    [8.6, 9.5],
    16,
    64,
    40,
    s,
  )
  region(
    s < 0 ? 'calf' : 'leftCalf',
    label + ' calf',
    [13.8 * s, 36, -3.4],
    [6.5, 7],
    16,
    58,
    35,
    s,
  )
}

export const clamp = (x) => Math.max(0, Math.min(1, x))
export function ease(x) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
export function visualChange(fraction) {
  return Math.max(-0.18, Math.min(0.18, fraction))
}

// Evaluate once per vertex at load. Masks taper to zero before the next
// joint. Arm membership was captured before posing, so a hand next to a hip
// or an upper arm in front of the chest cannot inherit a torso reading.
export function displacement(region, x, y, z, arm) {
  const {
    id,
    side,
    center: [cx, cy, cz],
    span,
  } = region
  const dy = y - cy
  if (Math.abs(dy) >= span || side * x < 0) return null
  const limb =
    id === 'arm' || id === 'leftArm' || id === 'forearm' || id === 'leftForearm'
  let w = ease((span - Math.abs(dy)) / (span * 0.8))
  if (id !== 'shoulders')
    w *= limb ? ease((arm - 0.18) / 0.72) : 1 - ease(arm / 0.55)
  if (id === 'neck') w *= ease((10 - Math.abs(x)) / 3)
  if (id === 'shoulders') w *= ease((Math.abs(x) - 5) / 15)
  if (id === 'chest') w *= ease((21 - Math.abs(x)) / 4)
  if (id === 'thigh' || id === 'rightThigh') w *= ease(Math.abs(x) / 3)
  if (!w) return null
  let dx = x - cx,
    dz = z - cz
  if (limb) dx += side * dy * 0.28
  if (id === 'chest') {
    dx *= 0.85
  }
  if (id === 'shoulders') dx *= 0.52
  return [dx * w, dz * w, w]
}
