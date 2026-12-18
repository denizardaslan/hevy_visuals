import * as T from './vendor/three.module.min.js'

// A small bloom for the training light only. The body is drawn a second
// time at half resolution with its emission alone, blurred at two scales and
// added over the finished frame. Stone highlights never bloom.
export function createBloom(renderer) {
  const target = () =>
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: true })
  const glow = target()
  const half = [target(), target()]
  const quarter = [target(), target()]
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const stage = new T.Scene()
  stage.add(quad)
  const vertexShader =
    'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const blur = new T.ShaderMaterial({
    uniforms: { map: { value: null }, step: { value: new T.Vector2() } },
    vertexShader,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec2 step;
      varying vec2 vUv;
      void main(){
        vec3 sum=texture2D(map,vUv).rgb*.227;
        sum+=(texture2D(map,vUv+step*1.385).rgb+texture2D(map,vUv-step*1.385).rgb)*.316;
        sum+=(texture2D(map,vUv+step*3.231).rgb+texture2D(map,vUv-step*3.231).rgb)*.070;
        gl_FragColor=vec4(sum,1.);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const combine = new T.ShaderMaterial({
    uniforms: {
      near: { value: null },
      far: { value: null },
      strength: { value: 1 },
    },
    vertexShader,
    fragmentShader: `
      uniform sampler2D near;
      uniform sampler2D far;
      uniform float strength;
      varying vec2 vUv;
      void main(){
        vec3 g=(texture2D(near,vUv).rgb*.9+texture2D(far,vUv).rgb*1.5)*strength;
        // Premultiplied output keeps the halo visible over the page.
        gl_FragColor=vec4(g,min(1.,max(g.r,max(g.g,g.b))));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneFactor,
    depthTest: false,
    depthWrite: false,
  })
  const size = new T.Vector2()
  function pass(material, output) {
    quad.material = material
    renderer.setRenderTarget(output)
    renderer.render(stage, camera)
  }
  function smear(input, pair) {
    blur.uniforms.map.value = input.texture
    blur.uniforms.step.value.set(1 / pair[0].width, 0)
    pass(blur, pair[0])
    blur.uniforms.map.value = pair[0].texture
    blur.uniforms.step.value.set(0, 1 / pair[0].height)
    pass(blur, pair[1])
  }
  return {
    resize() {
      renderer.getDrawingBufferSize(size)
      const w = Math.max(1, size.x >> 1),
        h = Math.max(1, size.y >> 1)
      glow.setSize(w, h)
      half.forEach((t) => t.setSize(w, h))
      quarter.forEach((t) => t.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)))
    },
    // drawGlow renders the emission-only scene into the bound target.
    render(drawGlow, strength = 1) {
      const clear = renderer.getClearAlpha()
      const autoClear = renderer.autoClear
      renderer.setRenderTarget(glow)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      drawGlow()
      smear(glow, half)
      smear(half[1], quarter)
      smear(quarter[1], quarter)
      combine.uniforms.near.value = half[1].texture
      combine.uniforms.far.value = quarter[1].texture
      combine.uniforms.strength.value = strength
      renderer.autoClear = false
      pass(combine, null)
      renderer.autoClear = autoClear
      renderer.setClearAlpha(clear)
    },
  }
}
