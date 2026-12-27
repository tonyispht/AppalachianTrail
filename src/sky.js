// Sky dome, day/night colours, lights and the shared atmosphere (aerial haze + mist).
import * as THREE from 'three';
import { clamp, lerp, smooth, rng } from './util.js';

const C = (h) => new THREE.Color(h);
// value noise read from a small texture: one lookup where the shaders used to run four sine hashes (a big saving on phones)
function noiseTex() {
  const n = 256, d = new Uint8Array(n * n), r = rng(99); for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const ATM = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(1, 0.5, 0) }, uLitDir: { value: new THREE.Vector3(1, 0.5, 0) },     // uLitDir: whichever is casting the shadows, sun or moon
  uSunCol: { value: C(0xffe2b0) },
  uHorizon: { value: C(0xbfd4e4) }, uZenith: { value: C(0x4f84c4) }, uAir: { value: C(0x6f93bd) },
  uHaze: { value: 1 / 17000 }, uMist: { value: 0.001 }, uMistY: { value: 0 }, uNight: { value: 0 },
  uWet: { value: 0 }, uPool: { value: 0 }, uRain: { value: 0 },
  uFall: { value: 0 }, uFresh: { value: 0 }, uBare: { value: 0 }, uSnow: { value: 0 }, uBloom: { value: 0 }, uCloud: { value: 1 },
  // wind (strength 0..1, direction on the ground plane), lightning flash, rainbow, cloud shadows, valley cloud sea, leaf-gap light
  uWind: { value: 0.3 }, uWindDir: { value: new THREE.Vector2(0.8, 0.6) }, uFlash: { value: 0 }, uRainbow: { value: 0 },
  uCloudSh: { value: 0 }, uInv: { value: 0 }, uInvY: { value: -9999 }, uDapple: { value: 0 },
  // detail: 0 low .. 1 .. 2 Ultra; how far the detail levels stretch; where the sun's shadow map ends; 1 in the woods, 0 in the open; shared noise
  uDet: { value: 1 }, uLodK: { value: 1 }, uShR: { value: 32 }, uForest: { value: 1 }, uGlow: { value: 0 }, tNoise: { value: noiseTex() },
  uUltra: { value: 0 }       // 1 on the Ultra graphics setting: richer leaf light, sharper detail
};

export const SKY_GLSL = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uAir; uniform float uHaze, uMist, uMistY, uNight, uTime, uWet, uPool, uRain, uFall, uFresh, uBare, uSnow, uBloom, uCloud;
uniform float uWind, uFlash, uRainbow, uCloudSh, uInv, uInvY, uDapple, uUltra, uDet, uForest, uShR, uGlow; uniform vec2 uWindDir; uniform highp sampler2D tNoise;
float cs_h(vec2 p){ return textureLod(tNoise, (floor(p)+0.5)/256.0, 0.0).r; }
float cs_n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); i=mod(i,256.); return textureLod(tNoise, (i+f+0.5)/256.0, 0.0).r; }
float cloudField(vec2 p){ return cs_n(p)*0.62 + cs_n(p*2.3+7.1)*0.38; }
vec3 skyBase(vec3 d){
  float up = clamp(d.y,0.0,1.0);
  vec3 c = mix(uHorizon, uZenith, pow(up,0.55));
  float s = max(dot(d,uSunDir),0.0);
  float low = 1.0 - smoothstep(0.0,0.45,abs(uSunDir.y));
  vec3 flat_ = normalize(vec3(uSunDir.x,0.0,uSunDir.z)+1e-4);
  float side = max(dot(normalize(vec3(d.x,0.0,d.z)+1e-4),flat_),0.0);
  c = mix(c, uSunCol*1.15, low*(1.0-uNight)*pow(side,2.5)*pow(1.0-up,3.0)*0.85);
  c += uSunCol*(pow(s,8.0)*0.22 + pow(s,120.0)*0.5)*(1.0-uNight);
  return c;
}
vec3 atmosphere(vec3 col, vec3 wp, vec3 cam){
  vec3 v = wp - cam; float dist = length(v); vec3 d = v/max(dist,1e-3);
  if (uCloudSh > 0.001 && dist > 50.0) {                       // drifting cloud shadows on the far hills
    float cf = cloudField(wp.xz/1100.0 + uWindDir*uTime*0.0016);
    col *= 1.0 - uCloudSh*smoothstep(0.5,0.72,cf)*smoothstep(50.0,450.0,dist)*0.55;
  }
  float h = 1.0 - exp(-dist*uHaze);
  vec3 far = skyBase(normalize(vec3(d.x, max(d.y,0.015), d.z)));
  vec3 air = mix(uAir, far, smoothstep(0.25,0.95,h));
  col = mix(col, air, clamp(h*1.05,0.0,0.97));
  float low = exp(-max((wp.y+cam.y)*0.5 - uMistY, 0.0)/130.0);
  float m = 1.0 - exp(-dist*uMist*low);
  vec3 mc = mix(uHorizon, vec3(1.0)*dot(uHorizon,vec3(0.33)), 0.5)*1.08 + uSunCol*pow(max(dot(d,uSunDir),0.0),6.0)*0.6*(1.0-uNight);
  col = mix(col, mc, m);
  if (uInv > 0.001) {                                          // sea of cloud filling the valleys below the ridge
    float top = uInvY + (cs_n(wp.xz/260.0 + uWindDir*uTime*0.004) - 0.5)*34.0;
    float below = smoothstep(top + 6.0, top - 26.0, wp.y);
    float thick = clamp(dist/320.0, 0.0, 1.0);
    float tex = 0.86 + 0.14*cs_n(wp.xz/90.0 + 3.0);
    vec3 cc = mix(uHorizon, vec3(1.0)*dot(uHorizon,vec3(0.34)), 0.55)*1.18*tex + uSunCol*pow(max(dot(d,uSunDir),0.0),5.0)*0.5*(1.0-uNight);
    col = mix(col, cc, uInv*below*thick);
  }
  return col;
}`;

// patch a built-in material: replace three's fog with our atmosphere
// see-through foliage: anything between the camera and the hiker, or hugging the lens, is dithered away
export const SEE = { uSeeP: { value: new THREE.Vector3() }, uSee: { value: 0 } };
export function atmo(mat, key, extra) {
  mat.fog = false;
  const seeThru = /^(leaf|solid)/.test(key);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, ATM);
    if (seeThru) Object.assign(sh.uniforms, SEE);
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix*wp;
        #endif
        vW = (modelMatrix*wp).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = atmosphere(gl_FragColor.rgb, vW, cameraPosition);');
    // People and packs take the shade of the woods but not of themselves: the lookup starts a little way towards the sun or moon.
    // (The shadow map is a few frames old while they walk; their own stale shadow used to flicker across their backs.)
    if (/^(person|pack|gear|net|band|hair|strand)/.test(key)) sh.vertexShader = 'uniform vec3 uLitDir;\n' + sh.vertexShader.replace('#include <shadowmap_vertex>', '#if defined(USE_SHADOWMAP)\n worldPosition.xyz += uLitDir*1.25;\n#endif\n#include <shadowmap_vertex>');
    // a soft edge of sky light on people and gear, which lifts them off the background the way it does in a photo
    if (/^(person|pack|gear|net|band|hair|strand)/.test(key)) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { vec3 wnR = normalize((vec4(normal,0.0)*viewMatrix).xyz); float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.5); reflectedLight.indirectSpecular += mix(uHorizon, uZenith, 0.3)*fr*(0.35+0.65*clamp(wnR.y*0.6+0.5,0.0,1.0))*0.16; }');
    if (seeThru) sh.fragmentShader = 'uniform vec3 uSeeP; uniform float uSee;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 ab = uSeeP - cameraPosition; float L = length(ab); vec3 dn = ab/max(L,0.001);
        float t = dot(vW - cameraPosition, dn);
        float a = 1.0 - smoothstep(0.45, 0.8, length(vW - cameraPosition));
        if (uSee > 0.5 && L > 1.5 && t > 0.3 && t < L - 0.5*uSee) {          // uSee above 1 = a wider hole, for a whole camp
          float dist = length(vW - (cameraPosition + dn*t));
          a = max(a, min(1.0, 0.85*uSee)*(1.0 - smoothstep(0.4*uSee, 0.85*uSee, dist)));
        }
        if (uSee < -0.5) a = 0.0;
        if (a > 0.01 && fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))) < a) discard; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 - 0.3*uWet;')     // wet things are darker
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= 1.0 - 0.42*uWet;');   // and glossier
    if (extra) extra(sh);
    sh.fragmentShader = 'varying vec3 vW;\n' + SKY_GLSL + '\n' + sh.fragmentShader;
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function makeSky(late = false) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: late, uniforms: ATM, ...(late ? { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc } : {}),       // late: painted last, and only where neither the woods (depth) nor the far hills (stencil) are
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `${SKY_GLSL}
    varying vec3 d;
    #define n2 cs_n
    float fbm(vec2 p){ float a=0.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+7.1; a*=0.5; } return s; }
    void main(){
      vec3 v = normalize(d);
      vec3 c = skyBase(v);
      if(uNight>0.01 && v.y>0.0){
        vec3 q = v*260.0; vec3 i = floor(q); float s = fract(sin(dot(i,vec3(12.9,78.2,37.7)))*43758.5);
        float st = step(0.985,s)*smoothstep(0.5,0.1,length(fract(q)-0.5));
        c += st*uNight*(0.5+0.5*sin(uTime*2.0+s*400.0))*1.6*smoothstep(0.0,0.2,v.y);
        float mw = exp(-pow(dot(v,normalize(vec3(0.5,0.3,0.8))),2.0)*30.0);
        c += mw*fbm(v.xz*14.0+v.y*9.0)*uNight*vec3(0.05,0.06,0.09);
        vec3 moon = normalize(vec3(-uSunDir.x, abs(uSunDir.y)*0.8+0.25, -uSunDir.z+0.3));
        float m = dot(v,moon);
        c += uNight*(smoothstep(0.99984,0.99991,m)*vec3(1.5,1.55,1.6)*(0.7+0.5*n2(v.xz*240.0)) + pow(max(m,0.0),900.0)*0.18);
      }
      float s = dot(v,uSunDir);
      c += uSunCol*smoothstep(0.99975,0.99988,s)*14.0*(1.0-uNight)*(1.0-uRain);
      if(v.y>0.0){
        vec2 p = v.xz/(v.y+0.12)*1.3 + uWindDir*uTime*0.005;
        float f = fbm(p + fbm(p*1.7)*0.9);
        float cl = mix(smoothstep(0.46,0.78,f)*smoothstep(0.0,0.1,v.y), 1.0, uRain*0.9);
        // second sample leaning toward the sun: the sun-facing side of each cloud is lit, the far side and the base are in shade
        vec2 toSun = normalize(uSunDir.xz+1e-4)*0.09;
        float f2 = fbm(p + toSun + fbm((p+toSun)*1.7)*0.9);
        float lit01 = clamp(0.5 + (f - f2)*6.0, 0.0, 1.0);
        float low = 1.0 - smoothstep(0.0,0.45,abs(uSunDir.y));
        vec3 lit = mix(uHorizon*1.05, uSunCol*1.3, 0.35+0.5*pow(max(s,0.0),3.0));
        lit += uSunCol*low*0.5*(1.0-uNight);                                  // gold and pink underlit at sunrise and sunset
        float edge = smoothstep(0.46,0.62,f)*(1.0-smoothstep(0.62,0.8,f));    // thin cloud edges glow when the sun is behind them
        lit += uSunCol*edge*pow(max(s,0.0),6.0)*1.6*(1.0-uNight);
        vec3 shade = uZenith*0.75+uHorizon*0.25;
        vec3 cc = mix(lit, shade, smoothstep(0.55,0.9,f)*0.8);
        cc = mix(cc*0.72, cc*1.08, lit01);
        cc = mix(cc, vec3(0.025,0.032,0.055), uNight*0.92);
        cc = mix(cc, (uHorizon*0.55+uZenith*0.25)*(0.55+0.7*f), uRain);
        c = mix(c, cc, cl*mix(0.82*uCloud,1.0,uRain));
        // high, thin wisps
        vec2 q = vec2(v.x*0.7, v.z*2.6)/(v.y+0.3)*2.2 + uWindDir*uTime*0.008;
        float wisp = smoothstep(0.55,0.95,fbm(q))*smoothstep(0.05,0.3,v.y)*(1.0-uRain)*(1.0-uNight)*0.32*uCloud;
        c = mix(c, mix(lit, vec3(1.0), 0.4), wisp);
      }
      if(uRainbow > 0.001){                                                   // a rainbow opposite the sun after a shower
        float ang = degrees(acos(clamp(dot(v, -uSunDir), -1.0, 1.0)));
        float band = smoothstep(39.0,40.2,ang)*(1.0-smoothstep(42.6,43.8,ang));
        float k = clamp((ang-40.0)/2.6, 0.0, 1.0);                            // 0 violet inside .. 1 red outside
        vec3 rb = clamp(vec3(abs(k*6.0-3.0)-1.0, 2.0-abs(k*6.0-2.0), 2.0-abs(k*6.0-4.0)), 0.0, 1.0);
        rb = mix(rb, vec3(1.0,0.2,0.1), smoothstep(0.78,1.0,k)*0.8);
        c += rb*band*uRainbow*0.38*smoothstep(-0.02,0.12,v.y)*(1.0-uNight);
        c += vec3(0.05,0.05,0.06)*uRainbow*smoothstep(38.0,42.0,ang)*(1.0-smoothstep(42.0,52.0,ang))*(1.0-uNight);
      }
      c = mix(c, atmosphere(c, cameraPosition+v*400.0, cameraPosition), 0.75*exp(-max(v.y,0.0)*9.0));
      c += vec3(0.7,0.78,1.0)*uFlash*(0.25+0.5*fbm(v.xz*3.0/(v.y+0.4)));       // lightning lights the cloud deck
      { float day = 1.0-uNight, l = dot(c,vec3(0.3,0.59,0.11)); float bl = smoothstep(0.0,0.5,v.y)*(1.0-uRain); c = max(mix(vec3(l), c, 1.0 + 0.42*day*bl), 0.0)*mix(1.0, 0.78, day*(0.35+0.65*bl)); }
      gl_FragColor = vec4(c,1.0);
    }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), mat);
  m.frustumCulled = false; m.renderOrder = late ? 900 : -10;
  return m;
}

const KEYS = [ // sun height -> horizon, zenith, air, sun colour, sun power, sky light
  [-0.3, 0x0d1830, 0x040916, 0x0c1426, 0x8899cc, 0.0, 4.6],
  [-0.08, 0x41395c, 0x121c3f, 0x2a2e50, 0xff7a5a, 0.0, 0.2],
  [0.02, 0xf2a071, 0x45609a, 0x6c6a94, 0xff8840, 1.6, 0.5],
  [0.16, 0xf6d3a4, 0x5b8cc8, 0x7b94b8, 0xffbd72, 3.9, 0.85],
  [0.45, 0xc4daea, 0x4a82c8, 0x6d95c2, 0xffe9c8, 5.0, 1.15],
  [1.0, 0xb8d3ea, 0x3d76c2, 0x6791c4, 0xfff1dc, 5.2, 1.25]
];
const A = C(0), B = C(0);
const mixc = (out, a, b, t) => out.set(a).lerp(B.set(b), t);

export function makeLights(scene) {
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x3a2c14, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

// sun shadow box + filtering per graphics level (Ultra: a wider box with a 4K map = finer texels, softer clean edges)
export function tuneShadow(L, q) {
  const sh = L.sun.shadow, e = q.shadowExt || 32;
  Object.assign(sh.camera, { left: -e, right: e, top: e, bottom: -e });
  sh.camera.updateProjectionMatrix();
  sh.radius = q.ultra ? 1.7 : 2.2; sh.normalBias = q.ultra ? 0.032 : 0.05; sh.bias = q.ultra ? -0.0002 : -0.0004;
}

// hour 0..24, weather 0 (clear) .. 1 (fog)
export function applyTime(hour, fog, L, farL, rain = 0, sunT = { rise: 6.1, set: 20.4, high: 0.92 }) {
  const len = sunT.set - sunT.rise, day = (hour - sunT.rise) / len, up = day >= 0 && day <= 1;
  const ang = up ? day * Math.PI : Math.PI + ((hour - sunT.set + 24) % 24) / (24 - len) * Math.PI;
  const sy = Math.sin(ang) * (up ? sunT.high : 0.5);
  const h = Math.sqrt(Math.max(0, 1 - sy * sy));
  ATM.uSunDir.value.set(Math.cos(ang) * h, sy, Math.abs(Math.sin(ang)) * h * 0.85 + 0.1).normalize();
  const y = ATM.uSunDir.value.y;
  let i = 0; while (i < KEYS.length - 2 && y > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  mixc(ATM.uHorizon.value, a[1], b[1], t); mixc(ATM.uZenith.value, a[2], b[2], t);
  mixc(ATM.uAir.value, a[3], b[3], t); mixc(ATM.uSunCol.value, a[4], b[4], t);
  const night = 1 - smooth(-0.14, 0.04, y);
  ATM.uNight.value = night;
  const power = lerp(a[5], b[5], t) * (1 - fog * 0.7) * (1 - rain * 0.88), sky = lerp(a[6], b[6], t);
  const grey = A.copy(ATM.uHorizon.value); const lum = grey.r * 0.3 + grey.g * 0.55 + grey.b * 0.15;
  const dull = Math.max(fog * 0.75, rain * 0.85);
  ATM.uZenith.value.lerp(B.setRGB(lum * 0.85, lum * 0.9, lum * 0.95), dull);
  ATM.uHorizon.value.lerp(B.setRGB(lum, lum * 1.02, lum * 1.03), Math.max(fog * 0.6, rain * 0.8));
  ATM.uHorizon.value.multiplyScalar(1 - rain * 0.3); ATM.uAir.value.lerp(ATM.uHorizon.value, rain * 0.6);
  for (const l of [L, farL]) {
    if (night > 0.5) { // moonlight
      l.sun.color.set(0x8ea8e0); l.sun.intensity = 0.8 * (night - 0.5) * 2 * (1 - fog * 0.6);
      l.dir = l.dir || new THREE.Vector3();
      l.dir.set(-ATM.uSunDir.value.x, Math.abs(y) * 0.8 + 0.3, -ATM.uSunDir.value.z + 0.3).normalize();
    } else {
      l.sun.color.copy(ATM.uSunCol.value); l.sun.intensity = power * (1 - night * 2);
      l.dir = l.dir || new THREE.Vector3();
      l.dir.copy(ATM.uSunDir.value); l.dir.y = Math.max(0.06, l.dir.y); l.dir.normalize();
    }
    l.hemi.color.copy(ATM.uHorizon.value).lerp(ATM.uZenith.value, 0.4).lerp(B.set(0xffffff), 0.35 * (1 - night));
    l.hemi.groundColor.set(0x6f6450).multiplyScalar((0.4 + sky * 0.8) * 0.62 * (1 - night)).lerp(B.set(0x222b3a), night);     // by night the ground throws back almost nothing, and what it does is cool
    l.hemi.intensity = sky * (1.95 + fog * 0.5 + rain * 0.35) + 0.12 + 0.55 * smooth(-0.1, 0.05, y) * (1 - smooth(0.1, 0.45, y));
  }
  ATM.uLitDir.value.copy(L.dir);
  return { night, sunUp: y };
}

// Cloth: folds and creases, fabric grain, wear and trail dirt, all worked out per pixel from where the point sits on the garment
export function clothFx(sh, { size = 1, depth = 1, dirt = 0, grain = 1 } = {}) {
  sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = position;');
  sh.fragmentShader = `varying vec3 vBP;
    float cl3(vec3 p){ float z = floor(p.z), f = p.z - z; f = f*f*(3.0-2.0*f); return mix(cs_n(p.xy + z*vec2(37.0,17.0)), cs_n(p.xy + (z+1.0)*vec2(37.0,17.0)), f); }
    float folds(vec3 p){ p = mat3(0.36,0.48,-0.8, -0.8,0.6,0.0, 0.48,0.64,0.6)*p; p *= ${size.toFixed(2)}; vec3 q = p*vec3(7.0,11.0,8.0); q += vec3(cl3(p*6.0+3.0), cl3(p*6.0+19.0), cl3(p*5.0+31.0))*3.4; float a = 1.0 - abs(cl3(q)*2.0-1.0), b = cl3(p*vec3(21.0,30.0,21.0)+a*1.5); return a*a*0.72 + b*0.28; }
  ` + sh.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
      float fdH = folds(vBP), fdD = distance(vW, cameraPosition), fdK = 1.0 - smoothstep(9.0, 22.0, fdD);
      diffuseColor.rgb *= mix(1.0, 0.76 + 0.34*smoothstep(0.1,0.75,fdH), fdK*${Math.min(1, depth).toFixed(2)});
      diffuseColor.rgb *= 1.0 + (cs_n(vBP.xy*620.0+vBP.z*410.0)-0.5)*${(0.22 * grain).toFixed(2)}*(1.0-smoothstep(1.5,5.0,fdD));
      { float worn = cl3(vBP*4.3+11.0); vec3 g3 = vec3(dot(diffuseColor.rgb, vec3(0.3,0.59,0.11))); diffuseColor.rgb = mix(diffuseColor.rgb, g3*1.12, 0.07 + 0.13*worn); }
      ${dirt ? `{ float dk = smoothstep(-0.38, -0.86, vBP.y)*${dirt.toFixed(2)}; dk *= smoothstep(0.3,0.75, cl3(vBP*13.0)*0.6 + cl3(vBP*41.0)*0.4 + dk*0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085,0.055,0.034), dk); }` : ''}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (fdK > 0.01) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hh = fdH*${(0.011 * depth / size).toFixed(4)}*fdK; vec2 dh = vec2(dFdx(hh), dFdy(hh)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
        vec3 gr = sign(dt)*(dh.x*r1 + dh.y*r2); float gl = length(gr)/max(abs(dt),1e-9); gr *= min(1.0, 0.75/max(gl,1e-4)); normal = normalize(abs(dt)*normal - gr); }`);
}
