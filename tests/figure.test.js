import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { figure, readMorphs } from '../study/figure.js'
import { regions } from '../study/regions.js'
import { frame, end, comparisons } from '../study/story.js'

const file = readFileSync(new URL('../study/figure.bin', import.meta.url))
const anatomy = readFileSync(new URL('../study/anatomy.bin', import.meta.url))
const morphFile = readFileSync(new URL('../study/morphs.bin', import.meta.url))
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
const morphs = readMorphs(buffer(morphFile))
const model = figure(buffer(file), anatomy, buffer(morphFile))
// The procedural field remains the fallback and covers unsculpted regions.
const procedural = figure(buffer(file), anatomy)
const { position, normal, rest, armMask } = model.geo.attributes

const moved = (geo, i) =>
  ['getX', 'getY', 'getZ'].some(
    (axis) => geo.attributes.position[axis](i) !== geo.attributes.rest[axis](i),
  )

test('each supported field moves the intended surface and respects laterality', () => {
  for (const { id, side, center, span } of Object.values(regions)) {
    for (const [name, m] of [
      ['procedural', procedural],
      ['sculpted', model],
    ]) {
      m.update({ [id]: 0.04 }, id, false)
      const sculpted = name === 'sculpted' && morphs[id]
      let changed = 0
      for (let i = 0; i < position.count; i++) {
        if (!moved(m.geo, i)) continue
        changed++
        const x = rest.getX(i),
          y = rest.getY(i)
        assert.ok(side * x >= 0, id)
        // MakeHuman targets taper into the joints, beyond the old span.
        if (!sculpted) assert.ok(Math.abs(y - center[1]) <= span, id)
        if (['waist', 'chest', 'thigh', 'hips', 'abdomen'].includes(id))
          assert.ok(armMask.getX(i) < 0.55, id)
        assert.ok(Number.isFinite(m.geo.attributes.normal.getX(i)))
      }
      assert.ok(changed > 25, id)
      m.update({}, null, false)
    }
  }
})

test('sculpted targets reproduce the recorded fraction at the tape', () => {
  for (const id of Object.keys(morphs)) {
    const {
      side,
      center: [cx, cy],
    } = regions[id]
    const limb = id === 'arm' || id === 'leftArm'
    const band = []
    for (let i = 0; i < rest.count; i++) {
      const x = rest.getX(i)
      if (Math.abs(rest.getY(i) - cy) >= 1.2) continue
      if (side && (side * x <= 0 || Math.abs(x - cx) >= 14)) continue
      if (limb ? armMask.getX(i) <= 0.5 : armMask.getX(i) >= 0.5) continue
      band.push(i)
    }
    const radius = (attr) => {
      let mx = 0,
        mz = 0
      for (const i of band) (mx += attr.getX(i)), (mz += attr.getZ(i))
      ;(mx /= band.length), (mz /= band.length)
      let r = 0
      for (const i of band)
        r += Math.hypot(attr.getX(i) - mx, attr.getZ(i) - mz)
      return r / band.length
    }
    for (const fraction of [0.1, -0.08]) {
      model.update({ [id]: fraction }, id, false)
      const shown = radius(position) / radius(rest) - 1
      assert.ok(
        Math.abs(shown - fraction) < 0.15 * Math.abs(fraction),
        id + ' shows ' + shown.toFixed(4) + ' for ' + fraction,
      )
    }
  }
  model.update({}, null, false)
})

test('sculpted torso and leg readings leave the hands and feet alone', () => {
  for (const id of Object.keys(morphs)) {
    model.update({ [id]: 0.18 }, id, false)
    for (let i = 0; i < position.count; i++) {
      const hand = armMask.getX(i) > 0.9 && rest.getY(i) < 96
      const foot = rest.getY(i) < 9
      if (!hand && !foot) continue
      const shift = Math.hypot(
        position.getX(i) - rest.getX(i),
        position.getY(i) - rest.getY(i),
        position.getZ(i) - rest.getZ(i),
      )
      assert.ok(shift < 0.05, id + ' moves an extremity by ' + shift)
    }
  }
  model.update({}, null, false)
})

test('combined changes, comparison and replay reconstruct identical geometry', () => {
  const state = frame(end)
  model.update(state.shape, null, true)
  const latest = position.array.slice()
  assert.notDeepEqual(latest, rest.array)
  model.update({}, null, true)
  assert.deepEqual(position.array, rest.array)
  model.update(state.shape, null, true)
  assert.deepEqual(position.array, latest)
  model.update(frame(0).shape, null, false)
  assert.deepEqual(position.array, rest.array)
})

test('a forearm reading tapers before the wrist and hand', () => {
  model.update({ forearm: 0.08 }, 'forearm', false)
  let sampled = 0
  for (let i = 0; i < position.count; i++) {
    if (armMask.getX(i) < 0.9 || rest.getY(i) > 96 || rest.getX(i) > 0) continue
    sampled++
    assert.equal(position.getX(i), rest.getX(i))
    assert.equal(position.getZ(i), rest.getZ(i))
  }
  assert.ok(sampled > 100)
})

test('the finale compares each selected region with its first reading', () => {
  const now = frame(136)
  model.update(frame(133.6).shape, null, false)
  const previous = position.array.slice()
  model.update(now.shape, now.focus, false, now.priorShape)
  assert.deepEqual(model.reference.attributes.position.array, previous)
  model.update(frame(end).shape, null, true)
  assert.deepEqual(model.reference.attributes.position.array, rest.array)
})

test('baked muscle fields have graduated shoulder, chest, rib and back edges', () => {
  assert.equal(anatomy.length, position.count * 12)
  const { index } = model.geo
  for (const group of [3, 4, 5, 6, 7]) {
    let peak = 0,
      transition = 0,
      largestJump = 0
    for (let i = 0; i < index.count; i += 3) {
      for (let corner = 0; corner < 3; corner++) {
        const a = index.getX(i + corner),
          b = index.getX(i + ((corner + 1) % 3))
        const strength = anatomy[12 * a + group]
        const difference = Math.abs(strength - anatomy[12 * b + group])
        peak = Math.max(peak, strength)
        if (strength > 40 && strength < 215) transition++
        largestJump = Math.max(largestJump, difference)
        if (armMask.getX(a) > 0.95 && rest.getY(a) < 90)
          assert.equal(strength, 0)
      }
    }
    assert.equal(peak, 255)
    assert.ok(transition > 100)
    // A single triangle must not switch directly from untrained to saturated.
    assert.ok(largestJump < 150, group + ' jumps by ' + largestJump)
  }
})


test('the full demo comparison includes every measured site beyond the three close-ups', () => {
  assert.deepEqual(comparisons.map(c => c.id), ['arm', 'chest', 'thigh'])
  const { shape } = frame(end)
  assert.deepEqual(Object.keys(shape).sort(), Object.keys(regions).sort())
  assert.deepEqual(frame(end, true).shape, shape)
  model.update(shape, null, true)
  const latest = position.array.slice()
  for (const id of Object.keys(regions)) {
    assert.ok(shape[id] !== 0, id)
    model.update({ ...shape, [id]: 0 }, null, true)
    assert.ok(position.array.some((v, i) => Math.abs(v - latest[i]) > 0.01), id)
  }
  model.update({}, null, true)
  assert.deepEqual(position.array, rest.array)
  model.update(shape, null, true)
  assert.deepEqual(position.array, latest)
})
