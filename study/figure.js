import * as T from './vendor/three.module.min.js'
import { regions, displacement, ease, visualChange } from './regions.js'

// Build sparse displacement fields once. Only changed shapes need new normals.
// Sculpted circumference targets baked by scripts/morphs.py. Each entry has
// the fractional change in tape-band radius produced by unit weight.
export function readMorphs(data) {
  if (!data) return {}
  const length = new Uint32Array(data, 0, 1)[0]
  const manifest = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 4, length)),
  )
  const morphs = {}
  let offset = 4 + length
  for (const { id, direction, fraction, count } of manifest) {
    const ids = new Uint16Array(data, offset, count)
    const deltas = new Int16Array(data, offset + 2 * count, 3 * count)
    offset += 8 * count
    ;(morphs[id] ??= {})[direction] = { ids, deltas, fraction }
  }
  return morphs
}

export function figure(data, anatomy, morphData) {
  const morphs = readMorphs(morphData)
  const count = new Uint32Array(data, 0, 1)[0]
  const packed = new Int16Array(data, 4, 4 * count)
  const base = new Float32Array(count * 3)
  const zones = new Float32Array(count)
  const heat = new Uint8Array(anatomy)
  if (heat.length !== count * 12)
    throw Error('Anatomy does not match sculpture')
  const fields = Object.fromEntries(Object.keys(regions).map((id) => [id, []]))
  const regionMask = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const x = packed[i * 4] / 100,
      y = packed[i * 4 + 1] / 100,
      z = packed[i * 4 + 2] / 100,
      arm = packed[i * 4 + 3] / 1000
    base.set([x, y, z], 3 * i)
    for (const region of Object.values(regions)) {
      if (morphs[region.id]) continue
      const delta = displacement(region, x, y, z, arm)
      if (delta) fields[region.id].push(i, ...delta)
    }
    zones[i] = arm
  }
  // Highlight a sculpted region where its target moves the surface most.
  for (const [id, { incr }] of Object.entries(morphs)) {
    let peak = 0
    const size = (n) =>
      Math.hypot(incr.deltas[3 * n], incr.deltas[3 * n + 1], incr.deltas[3 * n + 2])
    for (let n = 0; n < incr.ids.length; n++) peak = Math.max(peak, size(n))
    for (let n = 0; n < incr.ids.length; n++) {
      const w = Math.min(1, size(n) / (0.4 * peak))
      if (w > 0.02) fields[id].push(incr.ids[n], 0, 0, w)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data, 4 + count * 8), 1))
  geo.setAttribute('position', new T.BufferAttribute(base.slice(), 3))
  geo.setAttribute('armMask', new T.BufferAttribute(zones, 1))
  const weights = new T.InterleavedBuffer(heat, 12)
  for (let i = 0; i < 3; i++)
    geo.setAttribute(
      'heat' + i,
      new T.InterleavedBufferAttribute(weights, 4, i * 4, true),
    )
  geo.setAttribute('regionMask', new T.BufferAttribute(regionMask, 1))
  geo.setAttribute('rest', new T.BufferAttribute(base, 3))
  geo.computeVertexNormals()
  const reference = geo.clone()
  reference.setAttribute('regionMask', geo.attributes.regionMask)
  let lastShape = '',
    lastMask = ''
  let lastReference = ''
  function update(shape, focus, done, priorShape = {}) {
    const baseline = done ? {} : priorShape
    const baselineKey = JSON.stringify(baseline)
    if ((focus || done) && baselineKey !== lastReference) {
      deform(reference, baseline)
      lastReference = baselineKey
    }
    const key = JSON.stringify(shape)
    const mask = done
      ? Object.keys(shape).filter((id) => shape[id])
      : focus
        ? [focus]
        : []
    if (mask.join() !== lastMask) {
      regionMask.fill(0)
      for (const id of mask) {
        const field = fields[id]
        for (let n = 0; n < field.length; n += 4) {
          const i = field[n]
          regionMask[i] = Math.max(regionMask[i], field[n + 3])
        }
      }
      geo.attributes.regionMask.needsUpdate = true
      lastMask = mask.join()
    }
    if (key === lastShape) return
    deform(geo, shape)
    lastShape = key
  }
  function deform(surface, shape) {
    const positions = surface.attributes.position.array
    positions.set(base)
    for (const [id, fraction] of Object.entries(shape)) {
      if (!fraction) continue
      const value = visualChange(fraction),
        field = fields[id]
      const sculpted = morphs[id]?.[value > 0 ? 'incr' : 'decr']
      if (sculpted) {
        // Unit weight produces sculpted.fraction, so scale to the reading.
        const { ids, deltas } = sculpted
        const weight = value / sculpted.fraction / 1000
        for (let n = 0; n < ids.length; n++) {
          const offset = ids[n] * 3
          positions[offset] += weight * deltas[3 * n]
          positions[offset + 1] += weight * deltas[3 * n + 1]
          positions[offset + 2] += weight * deltas[3 * n + 2]
        }
        continue
      }
      for (let n = 0; n < field.length; n += 4) {
        const offset = field[n] * 3
        positions[offset] += value * field[n + 1]
        positions[offset + 2] += value * field[n + 2]
      }
    }
    surface.attributes.position.needsUpdate = true
    surface.computeVertexNormals()
  }
  return { geo, reference, update }
}
