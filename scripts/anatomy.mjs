// Offline authoring only. See docs/ASSETS.md for attribution and rights.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import draco from 'draco3d'
import { heatWeights } from '../study/heat.js'
import { ease } from '../study/regions.js'

const file = readFileSync(process.argv[2] ?? '.local-tools/atlas/body.glb')
if (
  createHash('sha256').update(file).digest('hex') !==
  '055bba2878ddc9a4820f4d5e9d05c0ba6b3d64f22451245d1df216293ff1d1cb'
)
  throw Error('Use the pinned Muscle Atlas source from docs/ASSETS.md')
const end = 20 + file.readUInt32LE(12)
const gltf = JSON.parse(file.subarray(20, end))
const d = await draco.createDecoderModule()
function unpack(name) {
  const node = gltf.nodes.find((n) => n.name === name)
  const compression =
    gltf.meshes[node.mesh].primitives[0].extensions.KHR_draco_mesh_compression
  const { byteOffset = 0, byteLength } =
    gltf.bufferViews[compression.bufferView]
  const decoder = new d.Decoder(),
    mesh = new d.Mesh(),
    buffer = new d.DecoderBuffer()
  buffer.Init(
    file.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength),
    byteLength,
  )
  const status = decoder.DecodeBufferToMesh(buffer, mesh)
  if (!status.ok()) throw Error(status.error_msg())
  const coordinates = new d.DracoFloat32Array()
  const position = decoder.GetAttributeByUniqueId(
    mesh,
    compression.attributes.POSITION,
  )
  decoder.GetAttributeFloatForAllPoints(mesh, position, coordinates)
  const points = Array.from({ length: mesh.num_points() }, (_, i) =>
    [0, 1, 2].map((j) => coordinates.GetValue(i * 3 + j) * 100),
  )
  const face = new d.DracoInt32Array()
  const faces = Array.from({ length: mesh.num_faces() }, (_, i) => {
    decoder.GetFaceFromMesh(mesh, i, face)
    return [0, 1, 2].map((j) => points[face.GetValue(j)])
  })
  for (const value of [face, coordinates, mesh, buffer, decoder])
    d.destroy(value)
  return faces
}

// Slice the source meshes horizontally. At each slice keep the outermost
// triangle along every ray around the spine, upper limb or leg. This unwraps
// even the far side of a muscle, independent of the replay camera.
const width = 384,
  height = 1024
const depth = new Float32Array(width * height)
const part = new Uint8Array(depth.length)
const sections = [
  {
    top: 0,
    rows: 448,
    bottom: 83,
    ceiling: 154,
    names: ['abs', 'obliques', 'lats', 'traps', 'pecs', 'glutes', 'delts'],
    axis: (y) => [0, 0],
    angle: Math.PI,
    threshold: 7.3,
  },
  {
    top: 448,
    rows: 224,
    bottom: 86,
    ceiling: 144,
    names: ['forearms', 'biceps', 'triceps', 'delts'],
    axis: (y) => [20.3 - (y - 122) * 0.148, -3.9 + Math.max(0, 112 - y) * 0.16],
    angle: Math.PI * 2,
    threshold: 2.3,
  },
  {
    top: 672,
    rows: 352,
    bottom: 14,
    ceiling: 84,
    names: ['quads', 'hams', 'glutes', 'calves'],
    axis: (y) => [
      8.4 + Math.max(0, y - 52) * 0.044,
      -2.1 - Math.max(0, 46 - y) * 0.1,
    ],
    angle: Math.PI * 2,
    threshold: 3.2,
  },
]
const regions = [
  'biceps',
  'triceps',
  'forearms',
  'delts',
  'pecs',
  'abs',
  'traps',
  'lats',
  'quads',
  'hams',
  'glutes',
  'calves',
  'obliques',
]
for (const {
  top,
  rows,
  bottom,
  ceiling,
  names,
  axis,
  angle,
  threshold,
} of sections) {
  const step = (ceiling - bottom) / rows
  const rays = Array.from({ length: width }, (_, i) => {
    const a = ((i + 0.5) * angle) / width - (angle > Math.PI ? Math.PI : 0)
    return [Math.sin(a), Math.cos(a)]
  })
  for (const name of names) {
    const id = regions.indexOf(name) + 1
    for (const tri of unpack(name)) {
      if (tri.every((p) => p[0] < 0)) continue
      const ys = tri.map((p) => p[1])
      const start = Math.max(0, Math.floor((Math.min(...ys) - bottom) / step))
      const finish = Math.min(
        rows,
        Math.ceil((Math.max(...ys) - bottom) / step),
      )
      for (let j = start; j < finish; j++) {
        const y = bottom + (j + 0.5) * step
        const [cx, cz] = axis(y)
        const cut = []
        for (let k = 0; k < 3; k++) {
          const a = tri[k],
            b = tri[(k + 1) % 3]
          if (a[1] > y === b[1] > y) continue
          const t = (y - a[1]) / (b[1] - a[1])
          cut.push([
            a[0] + t * (b[0] - a[0]) - cx,
            a[2] + t * (b[2] - a[2]) - cz,
          ])
        }
        if (cut.length !== 2) continue
        const [[x, z], [x2, z2]] = cut
        const dx = x2 - x,
          dz = z2 - z
        for (let i = 0; i < width; i++) {
          const [u, v] = rays[i]
          const det = u * dz - v * dx
          const t = (x * v - z * u) / det
          if (t < 0 || t > 1) continue
          const r = (x * dz - z * dx) / det
          const pixel = (j + top) * width + i
          if (!(r > Math.max(depth[pixel], threshold))) continue
          if (name === 'delts' && top === 0 && (x + t * dx < 11 || y < 130))
            continue
          if (name === 'glutes' && v > 0.12) continue
          if (name === 'calves' && v > 0.4) continue
          depth[pixel] = r
          part[pixel] = id
        }
      }
    }
  }
}

// Project the atlas onto the posed rest mesh once. A small amount of
// surrounding muscle volume fills gaps where the poses differ.
const mesh = readFileSync('study/figure.bin')
const count = mesh.readUInt32LE(0)
const coords = new Int16Array(mesh.buffer, mesh.byteOffset + 4, count * 4)
const index = new Uint16Array(
  mesh.buffer,
  mesh.byteOffset + 4 + count * 8,
  (mesh.length - 4 - count * 8) / 2,
)
const neighbors = Array.from({ length: count }, () => new Set())
for (let j = 0; j < index.length; j += 3) {
  for (let k = 0; k < 3; k++) {
    const a = index[j + k],
      b = index[j + ((k + 1) % 3)]
    neighbors[a].add(b)
    neighbors[b].add(a)
  }
}
const fields = new Float32Array(count * 12)
for (let i = 0; i < count; i++) {
  const x = Math.abs(coords[i * 4] / 100),
    y = coords[i * 4 + 1] / 100,
    z = coords[i * 4 + 2] / 100,
    arm = coords[i * 4 + 3] / 1000
  if (y > 156 || y < 16 || (arm > 0.45 && y < 92)) continue
  let u, v
  if (arm > 0.45) {
    const cx = 24.5 - (y - 125) * 0.285,
      cz = -1 + Math.min(4, Math.max(0, (125 - y) * 0.124))
    u = 0.5 + Math.atan2(x - cx, z - cz) / (2 * Math.PI)
    v = 448 + 224 * Math.min(0.999, (y - 92) / 58)
  } else if (y < 83) {
    const cx = 11.7 - (y - 70) * 0.072,
      cz = Math.max(-3.4, Math.min(0.6, (y - 63) * 0.119))
    u = 0.5 + Math.atan2(x - cx, z - cz) / (2 * Math.PI)
    v = 672 + (352 * (y - 16)) / 67
  } else {
    u = Math.atan2(x, z) / Math.PI
    v = (448 * (y - 83)) / 76
  }
  const label =
    part[Math.floor(v) * width + Math.min(width - 1, Math.floor(u * width))]
  const group = label === 13 ? 5 : label - 1
  const volumes = heatWeights(x, y, z, arm)
  for (let m = 0; m < 12; m++) {
    const tissue = volumes[m]
    const source = group === m ? 1 : 0
    const fade =
      m === 5
        ? ease((y - 101) / 7)
        : m === 8
          ? ease((y - 50) / 6)
          : m === 7
            ? ease((y - 102) / 9)
            : 1
    fields[i * 12 + m] =
      fade * (0.65 * tissue + 0.35 * source * (0.35 + 0.65 * Math.sqrt(tissue)))
  }
}

// Diffuse along connected edges. Unlike a screen blur this cannot travel
// across the space between an arm and the chest or through the silhouette.
const scratch = new Float32Array(fields.length)
for (let pass = 0; pass < 7; pass++) {
  for (let i = 0; i < count; i++) {
    const adjacent = neighbors[i]
    if (!adjacent.size) continue
    for (let m = 0; m < 12; m++) {
      let sum = 0
      for (const j of adjacent) sum += fields[j * 12 + m]
      scratch[i * 12 + m] =
        0.38 * fields[i * 12 + m] + (0.62 * sum) / adjacent.size
    }
  }
  fields.set(scratch)
}
const out = Buffer.alloc(count * 12)
for (let i = 0; i < count; i++) {
  for (let m = 0; m < 12; m++) {
    const j = i * 12 + m
    out[j] = Math.round(255 * ease((fields[j] - 0.02) / 0.8))
  }
}
writeFileSync('study/anatomy.bin', out)
