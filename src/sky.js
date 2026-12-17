// Sky dome, day/night colours, lights and the shared atmosphere (aerial haze + mist).
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const C = (h) => new THREE.Color(h);
export const ATM = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(1, 0.5, 0) }, uSunCol: { value: C(0xffe2b0) },
  uHorizon: { value: C(0xbfd4e4) }, uZenith: { value: C(0x4f84c4) }, uAir: { value: C(0x6f93bd) },
  uHaze: { value: 1 / 17000 }, uMist: { value: 0.001 }, uMistY: { value: 0 }, uNight: { value: 0 },
  uWet: { value: 0 }, uPool: { value: 0 }, uRain: { value: 0 },
  uFall: { value: 0 }, uFresh: { value: 0 }, uBare: { value: 0 }, uSnow: { value: 0 }, uBloom: { value: 0 }, uCloud: { value: 1 },
  // wind (strength 0..1, direction on the ground plane), lightning flash, rainbow, cloud shadows, valley cloud sea, leaf-gap light
  uWind: { value: 0.3 }, uWindDir: { value: new THREE.Vector2(0.8, 0.6) }, uFlash: { value: 0 }, uRainbow: { value: 0 },
  uCloudSh: { value: 0 }, uInv: { value: 0 }, uInvY: { value: -9999 }, uDapple: { value: 0 },
  uUltra: { value: 0 }       // 1 on the Ultra graphics setting: richer leaf light, sharper detail
};

export const SKY_GLSL = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uAir; uniform float uHaze, uMist, uMistY, uNight, uTime, uWet, uPool, uRain, uFall, uFresh, uBare, uSnow, uBloom, uCloud;
uniform float uWind, uFlash, uRainbow, uCloudSh, uInv, uInvY, uDapple, uUltra; uniform vec2 uWindDir;
float cs_h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
float cs_n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cs_h(i),cs_h(i+vec2(1,0)),f.x),mix(cs_h(i+vec2(0,1)),cs_h(i+vec2(1,1)),f.x),f.y); }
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
    sh.fragmentShader = 'varying vec3 vW;\n' + SKY_GLSL + '\n' + sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = atmosphere(gl_FragColor.rgb, vW, cameraPosition);');
    if (seeThru) sh.fragmentShader = 'uniform vec3 uSeeP; uniform float uSee;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 ab = uSeeP - cameraPosition; float L = length(ab); vec3 dn = ab/max(L,0.001);
        float t = dot(vW - cameraPosition, dn);
        float a = 0.85*(1.0 - smoothstep(0.35, 1.7, length(vW - cameraPosition)));
        if (uSee > 0.5 && L > 1.5 && t > 0.3 && t < L - 0.5) {
          float dist = length(vW - (cameraPosition + dn*t));
          a = max(a, 0.8*(1.0 - smoothstep(0.35, 1.25, dist)));
        }
        if (uSee < -0.5) a = 0.0;
        if (a > 0.01 && fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))) < a) discard; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 - 0.3*uWet;')     // wet things are darker
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= 1.0 - 0.42*uWet;');   // and glossier
    if (extra) extra(sh);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: ATM,
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `${SKY_GLSL}
    varying vec3 d;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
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
      gl_FragColor = vec4(c,1.0);
    }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

const KEYS = [ // sun height -> horizon, zenith, air, sun colour, sun power, sky light
  [-0.3, 0x0a1226, 0x02050f, 0x0a1020, 0x8899cc, 0.0, 0.10],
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
      l.sun.color.set(0x8ea8e0); l.sun.intensity = 0.55 * (night - 0.5) * 2 * (1 - fog * 0.6);
      l.dir = l.dir || new THREE.Vector3();
      l.dir.set(-ATM.uSunDir.value.x, Math.abs(y) * 0.8 + 0.3, -ATM.uSunDir.value.z + 0.3).normalize();
    } else {
      l.sun.color.copy(ATM.uSunCol.value); l.sun.intensity = power * (1 - night * 2);
      l.dir = l.dir || new THREE.Vector3();
      l.dir.copy(ATM.uSunDir.value); l.dir.y = Math.max(0.06, l.dir.y); l.dir.normalize();
    }
    l.hemi.color.copy(ATM.uHorizon.value).lerp(ATM.uZenith.value, 0.4).lerp(B.set(0xffffff), 0.35 * (1 - night));
    l.hemi.groundColor.set(0x807866).multiplyScalar(0.4 + sky * 0.8);
    l.hemi.intensity = sky * (1.75 + fog * 0.5 + rain * 0.35) + 0.12 + 0.55 * smooth(-0.1, 0.05, y) * (1 - smooth(0.1, 0.45, y));
  }
  return { night, sunUp: y };
}
