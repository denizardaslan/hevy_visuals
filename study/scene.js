import * as T from './vendor/three.module.min.js'
import { stone, referenceMaterial, palettes } from './material.js'
import { figure } from './figure.js'
import { regions, visualChange } from './regions.js'
import { shot } from './story.js'
import { createBloom } from './glow.js'

function stage(scene, turntable) {
  scene.add(new T.HemisphereLight(0xdce7fa, 0x796e68, 0.55))
  function lamp(x, y, z, color, power) {
    const source = new T.DirectionalLight(color, power)
    source.position.set(x, y, z)
    scene.add(source)
    return source
  }
  lamp(-6, 8, 4, 0xffecd0, 3.15)
  lamp(5, 3, -3, 0xb8d7ff, 5)
  lamp(-4, 2, -5, 0xc8ddff, 2.7)
  const plinth = new T.Mesh(
    new T.CylinderGeometry(36, 37, 4, 96),
    new T.MeshStandardMaterial({ color: 0x252a34, roughness: 0.84 }),
  )
  plinth.position.y = -2
  scene.add(plinth)
  for (const x of [-15, 15]) {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(32, 45),
      new T.ShaderMaterial({
        vertexShader:
          'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 p;void main(){gl_FragColor=vec4(.01,.015,.022,.87*exp(-dot(p,p)*20.));}',
        transparent: true,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(x, 0.08, 4)
    turntable.add(shadow)
  }
}

function measuringLine() {
  const ring = new T.Group()
  for (const width of [0.007, 0.022, 0.055, 0.105]) {
    ring.add(
      new T.Mesh(
        new T.TorusGeometry(1, width, 8, 128),
        new T.MeshBasicMaterial({
          color: width < 0.01 ? 0xfff5d6 : 0xffaa38,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
  }
  ring.rotation.x = Math.PI / 2 + 0.105
  return ring
}

export async function createScene(canvas) {
  async function read(url) {
    const response = await fetch(url)
    if (!response.ok) throw Error('Missing sculpture asset')
    return response.arrayBuffer()
  }
  const [mesh, anatomy, morphs] = await Promise.all([
    read(typeof SCULPT_MESH === 'undefined' ? './figure.bin' : SCULPT_MESH),
    read(
      typeof SCULPT_ANATOMY === 'undefined' ? './anatomy.bin' : SCULPT_ANATOMY,
    ),
    read(typeof SCULPT_MORPHS === 'undefined' ? './morphs.bin' : SCULPT_MORPHS),
  ])
  const model = figure(mesh, anatomy, morphs)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(24, 1, 1, 1600)
  const turntable = new T.Group()
  scene.add(turntable)
  stage(scene, turntable)
  const activity = new Float32Array(12),
    measurement = new T.Vector4()
  const glowOnly = { value: 0 }
  // Review switch: #blue shows the blue training light, anything else red.
  const choose = () => palettes[location.hash.slice(1)] ?? palettes.red
  const body = new T.Mesh(
    model.geo,
    stone(activity, measurement, glowOnly, choose()),
  )
  addEventListener('hashchange', () => {
    body.material.userData.setPalette(choose())
    lastView = undefined
  })
  // Layer 1 holds only the body, for the training light's bloom pass.
  body.layers.enable(1)
  const bloom = createBloom(renderer)
  const ghost = new T.Mesh(model.reference, referenceMaterial())
  ghost.renderOrder = 2
  const tape = measuringLine()
  const flare = await new T.TextureLoader().loadAsync(
    typeof SCULPT_GLINT === 'undefined' ? './glint.webp' : SCULPT_GLINT,
  )
  flare.repeat.set(0.25, 0.25)
  flare.colorSpace = T.SRGBColorSpace
  const glint = new T.Sprite(
    new T.SpriteMaterial({
      map: flare,
      alphaMap: flare,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  )
  glint.renderOrder = 3
  turntable.add(body, ghost, tape, glint)
  let lastView
  function resize() {
    lastView = undefined
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    bloom.resize()
  }
  resize()
  function draw(state, before, done) {
    const { shape, focus, cue, sweep, reduced, angle, heat } = state
    const view = shot(state, camera.aspect)
    const key = JSON.stringify([state.time, before, done, reduced, angle])
    if (key === lastView) return
    lastView = key
    model.update(before ? {} : shape, focus, done, state.priorShape)
    turntable.rotation.y = angle
    activity.set(heat)
    const distance =
      view.size / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
    camera.position.set(view.x, view.y, distance)
    const region = regions[focus]
    glint.visible = cue > 0 && !reduced && sweep > 0 && sweep < 1
    tape.visible = cue > 0
    ghost.visible = !before && (done || cue > 0)
    ghost.material.uniforms.strength.value = done ? 0.52 : cue * 0.84
    ghost.material.uniforms.contrast.value =
      !done && focus && shape[focus] > state.priorShape[focus]
        ? state.progress
        : 0
    measurement.set(0, 0, 0, 0)
    if (region) {
      const { center, radii, span } = region
      const gain = 1 + visualChange(shape[focus])
      const wave = center[1] + (sweep - 0.5) * span * 1.7
      measurement.set(
        cue,
        wave,
        reduced ? 0 : Math.sin(Math.PI * sweep),
        reduced ? 0 : Math.sin(Math.PI * sweep) ** 4,
      )
      tape.position.fromArray(center)
      tape.scale
        .set(radii[0], radii[1], Math.min(...radii))
        .multiplyScalar(gain)
      if (glint.visible) {
        const phase = (1 - sweep) * Math.PI
        const cell = Math.floor(state.elapsed * 20) % 16
        flare.offset.set((cell % 4) / 4, 0.75 - Math.floor(cell / 4) / 4)
        // Project the Rive light from the front arc of this region's 3D ring.
        tape.updateMatrix()
        glint.position
          .set(Math.cos(phase), Math.sin(phase), 0)
          .applyMatrix4(tape.matrix)
        glint.scale.setScalar(
          Math.min(10, radii[0] * 1.15) * (0.55 + 0.45 * Math.sin(phase)),
        )
        glint.material.opacity = 0.84 * cue * Math.sin(phase)
      }
      tape.children.forEach(
        (line, i) => (line.material.opacity = cue * [1, 0.18, 0.064, 0.026][i]),
      )
    }
    renderer.render(scene, camera)
    if (heat.some((v) => v > 0.01)) {
      bloom.render(() => {
        glowOnly.value = 1
        camera.layers.set(1)
        renderer.render(scene, camera)
        camera.layers.set(0)
        glowOnly.value = 0
      }, 0.45)
    }
  }
  return { resize, draw }
}
