import * as T from './vendor/three.module.min.js'

// Object-space detail is anchored to the unmodified mesh. It follows the
// sculpture when turning and stretches with the surface during a change.
// Training light palettes, in linear light. Red is the default (D38).
// The same structure gives blue: a dark base under the glow, saturated
// light work and bright heavy work with near-white fibre cores.
export const palettes = {
  red: {
    dim: [0.26, 0.003, 0.013],
    hot: [0.8, 0.012, 0.021],
    ember: [0.45, 0.06, 0.03],
    under: [0.06, 0.004, 0.006],
  },
  // Blue reads darker than red at equal strength, so it starts brighter.
  blue: {
    dim: [0.008, 0.07, 0.6],
    hot: [0.035, 0.33, 1.15],
    ember: [0.14, 0.32, 0.6],
    under: [0.004, 0.01, 0.06],
  },
}

export function stone(
  activity,
  measurement,
  glowOnly = { value: 0 },
  palette = palettes.red,
) {
  const material = new T.MeshStandardMaterial({
    color: 0xaebbd3,
    roughness: 0.42,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.activity = { value: activity }
    shader.uniforms.tape = { value: measurement }
    shader.uniforms.glowOnly = glowOnly
    for (const [key, value] of Object.entries(palette))
      shader.uniforms[key] = { value: new T.Vector3(...value) }
    material.userData.shader = shader
    shader.vertexShader =
      `
      attribute float armMask;
      attribute vec4 heat0;
      attribute vec4 heat1;
      attribute vec4 heat2;
      uniform vec4 activity[3];
      attribute vec3 rest;
      attribute float regionMask;
      varying float vArm;
      varying vec4 vW0;
      varying vec4 vW1;
      varying vec4 vW2;
      varying float vVolume;
      varying vec3 vStone;
      varying float vMask;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vArm=armMask;
      // Pass every muscle weight on. The fragment shader cuts each plate at
      // its own half-weight contour, so edges stay crisp between vertices.
      vW0=heat0; vW1=heat1; vW2=heat2;
      vec4 weights=max(heat0,max(heat1,heat2));
      vVolume=max(max(weights.x,weights.y),max(weights.z,weights.w));
      vStone=rest;
      vMask=regionMask;
    `,
      )
    shader.fragmentShader =
      `
      uniform vec4 tape;
      uniform vec4 activity[3];
      uniform float glowOnly;
      uniform vec3 dim;
      uniform vec3 hot;
      uniform vec3 ember;
      uniform vec3 under;
      varying float vArm;
      varying vec4 vW0;
      varying vec4 vW1;
      varying vec4 vW2;
      varying float vVolume;
      varying vec3 vStone;
      varying float vMask;
      float oval(vec2 p,vec2 radius) {
        vec2 d=p/radius;
        return exp(-dot(d,d));
      }
      // Muscle heads and insertions that are finer than the base triangles.
      // The height is static. Lighting follows it as the measured mesh turns.
      float muscleRelief(vec3 p,float arm){
        float x=abs(p.x), y=p.y;
        float front=smoothstep(-1.,5.,p.z);
        float rear=smoothstep(.5,5.,-p.z);
        float leg=x-11.7+.075*(y-70.);
        float upper=x-24.5+.285*(y-125.);
        float q=.76*oval(vec2(leg+.65-.13*(y-68.),y-68.),vec2(2.8,12.))
          +.69*oval(vec2(leg-4.5-.1*(y-69.),y-67.),vec2(2.55,11.))
          +.64*oval(vec2(leg+4.6-.18*(y-61.),y-61.),vec2(2.65,7.));
        float ham=.74*oval(vec2(leg+2.5-.12*(y-70.),y-68.),vec2(2.9,12.))
          +.82*oval(vec2(leg-3.4+.12*(y-67.),y-66.),vec2(2.95,12.));
        float calf=.64*oval(vec2(x-11.6,y-37.),vec2(2.4,7.))
          +.52*oval(vec2(x-16.9,y-40.),vec2(2.5,6.5));
        float bicep=.53*oval(vec2(upper+.5,y-126.),vec2(3.1,7.8));
        float tricep=.55*oval(vec2(upper-.5,y-128.),vec2(3.8,8.2));
        float lower=.32*oval(vec2(upper-1.5+.13*(y-110.),y-108.),vec2(2.1,7.));
        float shoulder=.66*oval(vec2(x-23.7+.29*(y-141.),y-140.),vec2(4.3,6.3));
        float scapula=.67*oval(vec2(x-9.8-.53*(y-137.),y-137.),vec2(5.4,5.7));
        float lat=.78*oval(vec2(x-10.-.51*(y-122.),y-123.),vec2(4.3,10.));
        float serratus=.24*oval(vec2(x-12.8-.18*(y-122.),y-122.),vec2(3.5,6.))
          *(.55+.45*cos(1.47*y-.84*x));
        return shoulder
          +arm*(front*bicep+rear*tricep+lower)
          +(1.-arm)*(front*(q+serratus)+rear*(ham+calf+scapula+lat));
      }
      vec3 sculptNormal(vec3 n,vec3 pos,float height){
        // Surface-gradient bump mapping in view space needs no UV seams.
        vec3 dx=dFdx(pos),dy=dFdy(pos);
        vec3 u=cross(dy,n),v=cross(n,dx);
        float determinant=dot(dx,u);
        vec3 slope=dFdx(height)*u+dFdy(height)*v;
        return normalize(n-slope*sign(determinant)/max(abs(determinant),.00001));
      }
      float grain(vec3 p) {
        p=fract(p*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yxz+33.33);
        return fract((p.x+p.y)*p.z)-.5;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 V=normalize(vViewPosition);
      float facing=clamp(dot(normal,V),0.,1.);
      float edge=pow(1.-facing,2.);
      float seam=vStone.y+mix(.13,.045,smoothstep(83.,96.,vStone.y))*abs(vStone.x);
      float shorts=(1.-vArm)*smoothstep(78.8,79.1,seam)*(1.-smoothstep(100.,100.3,seam));
      float band=smoothstep(96.,96.2,seam);
      float hem=1.-smoothstep(.1,.35,abs(seam-80.8));

      normal=sculptNormal(normal,-vViewPosition,muscleRelief(vStone,vArm));
      // A single satin surface from the face to the feet. The key light
      // and reflected edge light stay continuous across trained regions.
      float diffuse=clamp(dot(normal,normalize(vec3(-.48,.68,.64))),0.,1.);
      float fill=clamp(dot(normal,normalize(vec3(.68,.34,.44))),0.,1.);
      float key=pow(max(0.,dot(normal,normalize(vec3(-.34,.54,.79)))),15.);
      float side=pow(max(0.,dot(normal,normalize(vec3(.86,.36,.29)))),9.);
      float light=clamp(dot(outgoingLight,vec3(.25,.55,.2)),0.,1.);
      // Keep the same illumination and surface detail on every muscle.
      // Only the diffuse pigment varies with the completed weekly totals.
      float relief=.104+.82*diffuse+.10*fill+.29*light;
      // Training is light, not paint. Each trained muscle glows from its
      // belly outward, carries striations along its real fibre direction and
      // wraps the silhouette. More weekly work is brighter, hotter red.
      float w[12]=float[12](vW0.x,vW0.y,vW0.z,vW0.w,vW1.x,vW1.y,vW1.z,vW1.w,
        vW2.x,vW2.y,vW2.z,vW2.w);
      float a[12]=float[12](activity[0].x,activity[0].y,activity[0].z,activity[0].w,
        activity[1].x,activity[1].y,activity[1].z,activity[1].w,
        activity[2].x,activity[2].y,activity[2].z,activity[2].w);
      float best=0.,glowSum=0.,loadSum=0.,weightSum=0.;
      int lead=-1;
      for(int i=0;i<12;i++){
        float v=w[i];
        if(v>best){best=v;lead=i;}
        float body=smoothstep(.18,.9,v);
        glowSum+=body*smoothstep(.03,.14,a[i])*(.3+.7*a[i]);
        loadSum+=body*a[i];
        weightSum+=body;
      }
      float glowAmt=clamp(glowSum,0.,1.2);
      float load=loadSum/max(weightSum,.001);
      vec3 fp=vec3(abs(vStone.x),vStone.y,vStone.z);
      float fibre=0.;
      if(lead==0||lead==1||lead==2){
        float ax=24.5-(fp.y-125.)*.29;
        fibre=atan(fp.x-ax,fp.z+.5)*5.2;
      } else if(lead==3) fibre=atan(fp.x-23.5,fp.z+.5)*6.5;
      else if(lead==4) fibre=atan(fp.y-139.,fp.x-19.5)*10.;
      else if(lead==5) fibre=fp.x*1.15;
      else if(lead==6) fibre=atan(fp.y-151.,fp.x-20.)*10.;
      else if(lead==7) fibre=atan(fp.y-133.,fp.x-18.)*12.;
      else if(lead==8||lead==9){
        float lx=12.-(fp.y-70.)*.08;
        fibre=atan(fp.x-lx,fp.z)*7.5;
      } else if(lead==10) fibre=dot(fp.xy,vec2(.66,.75));
      else if(lead==11) fibre=atan(fp.x-13.8,fp.z+3.4)*5.5;
      // Irregular, fine fibres: a slow wobble, per-fibre brightness and a
      // thin bright core over a softer sheath.
      float period=1.05;
      fibre+=.07*sin(fp.y*.47+fp.x*.31)+.035*sin(fp.y*1.3-fp.z*.7);
      float strand=floor(fibre/period);
      float jitter=fract(sin(strand*12.9898+float(lead)*78.233)*43758.5453);
      float wave=.5+.5*cos(6.2832*fibre/period);
      float stripe=(.25+.75*pow(wave,6.))*(.55+.45*jitter);
      // Fade striations that would alias to their average at small sizes.
      float tiny=smoothstep(.2,.45,fwidth(fibre)/period);
      stripe=mix(stripe,.3,tiny);
      float belly=smoothstep(.4,1.,best);
      // Crimson for light weeks, scarlet with near-white fibre cores for
      // heavy ones. Stays clear of the gold reserved for measurements.
      // Palette values are linear. On screen the red runs from about #8c0a1e
      // to #e61e28; extra green or blue would drift toward coral or pastel.
      vec3 glowColor=mix(dim,hot,smoothstep(.25,.8,load));
      float strength=glowAmt*(.55+.9*smoothstep(.15,.8,load));
      vec3 emission=glowColor*strength*(.3+.95*stripe)*(.6+.4*belly);
      // The hottest fibre cores bleach toward white like an ember.
      emission+=ember*strength*pow(stripe,4.)*smoothstep(.55,.9,load)*.35;
      emission*=mix(1.,.4,shorts);
      vec3 silver=vec3(.395,.403,.42);
      float falloff=.65+.34*vVolume;
      float fabric=mix(1.,.19-.075*band+.055*hem,shorts);
      // Lit muscle cools the stone beneath it so the light sits in the body.
      vec3 base=mix(silver,under,min(1.,glowAmt)*.85);
      vec3 surface=base*fabric*relief*falloff;
      float strip=pow(max(0.,dot(normal,normalize(vec3(-.88,.34,.34)))),18.);
      float crown=pow(max(0.,dot(normal,normalize(vec3(.14,.95,.23)))),12.);
      float gloss=.24*key+.12*side+.21*strip+.26*crown;
      // Lit muscle keeps a little satin sheen, but no cool white wash on top.
      float sheen=1.-.72*min(1.,glowAmt);
      surface+=vec3(.86,.92,1.)*gloss*(.58+.28*vVolume)*mix(1.,.35,shorts)*sheen;
      surface+=vec3(.46,.57,.71)*edge*(.27+.45*fill)*sheen;
      surface+=vec3(.6,.76,.94)*pow(1.-facing,5.)*.27*sheen;
      // Fine self-shadowing along the midline and lower pectoral fold.
      // Its coordinates stay fixed even while the torso changes size.
      float x=abs(vStone.x);
      float y=vStone.y;
      float front=(1.-vArm)*smoothstep(4.,9.,vStone.z);
      float back=(1.-vArm)*smoothstep(4.,9.,-vStone.z);
      float pec=smoothstep(124.,132.,y)*(1.-smoothstep(140.,147.,y));
      float core=smoothstep(103.,114.,y)*(1.-smoothstep(123.,130.,y));
      float midline=exp(-x*x*.79);
      float fold=y-128.7-.026*(x-8.)*(x-8.);
      float shadow=front*(midline*(.32*pec+.18*core)+.29*exp(-fold*fold*.8)*smoothstep(1.,5.,x));
      shadow+=back*exp(-x*x*.23)*smoothstep(98.,121.,y)*(1.-smoothstep(146.,157.,y))*.42;
      float contour=abs(x-7.25-.1*(y-116.));
      shadow+=front*core*exp(-contour*contour*.58)*.20;
      // Taper the fine occlusion at muscle insertions before each joint.
      float lateral=x-11.7+.075*(y-70.);
      float quad=oval(vec2(lateral-2.35-.112*(y-69.),y-68.),vec2(.99,10.))
        +oval(vec2(lateral+3.25-.21*(y-66.),y-64.),vec2(.92,7.5));
      float calf=oval(vec2(x-14.5+.15*(y-37.),y-38.),vec2(.88,7.));
      float ham=oval(vec2(lateral-.45-.14*(y-68.),y-67.),vec2(1.24,10.));
      shadow+=.29*(front*quad+back*(ham+calf));
      shadow+=.29*back*oval(vec2(y-119.-1.3*x,x-7.),vec2(1.65,6.5));
      float deltoid=y-132.5-.29*(x-24.)*(x-24.);
      shadow+=.24*oval(vec2(deltoid,x-23.),vec2(1.25,4.3))*smoothstep(16.,20.,x);
      shadow+=.19*front*core*pow(max(0.,cos((y+.018*(x-4.)*(x-4.)-.08*x-110.5)*1.105)),4.)*(1.-smoothstep(5.,7.,x));
      shadow+=.15*front*oval(vec2(y-143.+.19*x,x-9.),vec2(1.,7.5));
      surface*=1.-min(shadow,.65);
      outgoingLight=surface*(1.+.042*grain(floor(vStone*10.)));
      vec3 glowLight=emission*(.85+1.2*edge);
      outgoingLight+=glowLight*(1.-.6*tape.x);
      // A travelling ribbon of light wraps around the anatomy. Narrow lines
      // follow it like successive slices of the same measurement.
      float h=vStone.y-tape.y-.14*vStone.z;
      float trail=exp(-abs(h)*.35);
      float line=1.-smoothstep(.04,.11+fwidth(h),abs(h));
      float repeats=pow(.5+.5*cos(5.3*h),10.)*trail;
      float mask=tape.x*vMask;
      vec3 gold=vec3(1.,.50,.13);
      // Keep the surface readable during the change. Gold marks the region's
      // silhouette and the tape line; it never washes over the limb itself.
      outgoingLight*=1.-.28*tape.x*(1.-vMask);
      outgoingLight+=mask*(gold*(.02+edge*.85*smoothstep(.15,.6,edge)+tape.w*.16*edge)+tape.z*(
        gold*(.10*trail+.08*repeats)+vec3(1.,.91,.68)*line*1.3));
      // The bloom pass sees only the brightest fibre cores, never the sheath.
      if(glowOnly>.5) outgoingLight=emission*smoothstep(.45,1.,stripe)*.6*(1.-.6*tape.x);
      #include <opaque_fragment>
    `,
      )
  }
  material.userData.setPalette = (next) => {
    const uniforms = material.userData.shader?.uniforms
    if (uniforms)
      for (const [key, value] of Object.entries(next))
        uniforms[key].value.set(...value)
    palette = next
  }
  return material
}

// Render the previous surface at grazing angles only. Unlike a screen-space
// outline this follows the camera around the limb or torso.
export function referenceMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { strength: { value: 0 }, contrast: { value: 0 } },
    vertexShader: `
      attribute float regionMask;
      varying float facing;
      varying float mask;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        facing=dot(normalize(normalMatrix*normal),normalize(-view.xyz));
        mask=regionMask;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      varying float facing;
      varying float mask;
      uniform float strength;
      uniform float contrast;
      void main(){
        float alpha=1.-smoothstep(.07,.27+fwidth(facing),abs(facing));
        // Keep the previous edge legible against bright stone during growth.
        vec3 color=mix(vec3(1.,.84,.53),vec3(.18,.1,.05),contrast);
        gl_FragColor=vec4(color,alpha*sqrt(mask)*strength);
      }`,
  })
}
