// Lakes and rivers near by: a water sheet wherever the map says water, at the level the survey measured (lidar shows the water surface, not the bed).
// groundH sinks the bed under it (LAND.waterK follows the mapped shoreline), so the bank itself draws the shore. Clear at the edge, deep blue further out,
// and close to you the living ripples of waves.js run over it.
import * as THREE from 'three';
import { ATM, SKY_GLSL } from './sky.js';
import * as LAND from './land.js';
import { RIP, RIP_GLSL } from './waves.js';
import { smooth } from './util.js';

const VERT = 'attribute float aDeep; varying float vDeep; varying vec3 vW; void main(){ vDeep = aDeep; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }';
const FRAG = `${SKY_GLSL}
${RIP_GLSL}
varying vec3 vW; varying float vDeep; uniform vec3 uLitDir;
float wv(vec2 p){ return cs_n(p*0.9 + vec2(uTime*0.55,uTime*0.2))*0.5 + cs_n(p*2.3 - vec2(uTime*0.5,-uTime*0.7))*0.3 + cs_n(p*5.1 + vec2(-uTime*0.9,uTime*0.8))*0.2; }
void main(){
  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
  vec2 p = vW.xz; float k = 1.0/(1.0 + dist*0.012);                       // ripples smooth out with distance
  float a = wv(p), b = wv(p + vec2(0.18,0.0)), c = wv(p + vec2(0.0,0.18)), calm = 0.18 + 0.82*smoothstep(0.35,0.65,cs_n(p*0.013 + uWindDir*uTime*0.02)) , am = (0.35 + 1.5*uWind)*calm;
  vec2 sl = vec2(a-b, a-c)*1.5*k*am; float foam = 0.0;
  { vec2 u; float w = ripIn(p, u); if (w > 0.001) { vec4 r = ripAt(u); sl += r.xy*w; foam = smoothstep(0.35,1.0,r.z)*w; } }
  vec3 N = normalize(vec3(sl.x, 1.0, sl.y)); float F = 0.02 + 0.98*pow(1.0 - max(dot(N,V),0.0), 5.0); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.01;
  float day = (0.05 + 0.95*(1.0-uNight))*(1.0-0.45*uRain); vec3 sky = skyBase(normalize(R));
  float far = smoothstep(900.0, 60.0, dist), bank = smoothstep(0.22, 0.05, R.y + (cs_n(R.xz*7.0)-0.5)*0.12)*far;                   // the dark woods opposite, low in the mirror
  vec3 refl = mix(sky, sky*vec3(0.2,0.26,0.22), bank*0.6);
  float d = max(vDeep, 0.0), ab = 1.0 - exp(-d*(0.55 + 0.6*(1.0-V.y)));                                    // light lost on the way down and back
  vec3 deep = mix(vec3(0.022,0.075,0.075), vec3(0.008,0.035,0.06), smoothstep(0.8,3.2,d))*day;
  float al = 1.0 - (1.0-F)*(1.0-ab); vec3 col = (refl*F + deep*ab*(1.0-F))/max(al, 0.03);
  float sg = max(dot(normalize(R), uSunDir), 0.0), gl = (pow(sg, 420.0)*10.0 + pow(sg, 60.0)*0.35)*(1.0-uNight)*(1.0-uRain); col += uSunCol*gl/max(al, 0.15);
  float mo = max(dot(normalize(R), normalize(uLitDir)), 0.0), mg = (pow(mo, 260.0)*1.6 + pow(mo, 30.0)*0.05)*uNight; col += vec3(0.75,0.82,1.0)*mg/max(al, 0.15); gl = max(gl, mg);      // moon on the water
  al = max(al, min(1.0, gl));
  if (uRain > 0.01) { vec2 q = p*2.4, id = floor(q), f = fract(q)-0.5; float t = fract(uTime*1.4 + cs_h(id)), r = length(f); col += vec3(0.25)*day*smoothstep(0.05,0.0,abs(r - t*0.45))*(1.0-t)*uRain*k; }
  col = mix(col, vec3(0.8)*day, foam*0.7); al = max(al, foam*0.7);
  if (uSnow > 0.6) { float ice = smoothstep(0.6,0.9,uSnow)*smoothstep(0.35,0.5, uSnow + (cs_n(p*0.05)-0.5)*0.5); col = mix(col, vec3(0.72,0.78,0.84)*day*(0.85+0.2*cs_n(p*0.4)), ice); al = mix(al, 1.0, ice); }       // frozen over
  gl_FragColor = vec4(atmosphere(col, vW, cameraPosition), al*smoothstep(-0.02, 0.06, vDeep));
}`;
export const lakeMaterial = () => new THREE.ShaderMaterial({ uniforms: { ...ATM, ...RIP }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

const R = 840, C = 14, N = Math.round(R * 2 / C) + 1;                 // half width, cell and vertices a side
// level of the water round a point: the mean over the water cells beside it, NaN on dry land
export function waterLevel(D, x, z) {
  const la = D.latOf(z), lo = D.lonOf(x), a = LAND.MLA, o = LAND.MLO, i = Math.floor(lo / o), j = Math.floor(la / a); let s = 0, w = 0;
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const lo1 = (i + u + 0.5) * o, la1 = (j + v + 0.5) * a; if (LAND.waterK(la1, lo1) < 0.6) continue; let h = D.demFine(la1, lo1); if (h !== h) h = LAND.midH(la1, lo1); if (h !== h) continue; const k = 1 / (0.3 + Math.hypot((lo1 - lo) / o, (la1 - la) / a)); s += h * k; w += k; }
  return w ? s / w - 0.12 : NaN;
}
export function makeWater({ scene, D, groundH }) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), lakeMaterial()); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; scene.add(mesh);
  let cx = 1e9, cz = 1e9, id = -1, loads = -1, job = null;
  // measured a slice at a time and swapped in whole, like the rest of the wide land
  function* draw(px, pz) {
    const X = Math.round(px / C) * C, Z = Math.round(pz / C) * C, Y = new Float32Array(N * N).fill(NaN), at = new Int32Array(N * N).fill(-1), P = [], A = [], I = [], x0 = X - (N - 1) / 2 * C, z0 = Z - (N - 1) / 2 * C; let any = 0;
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const x = x0 + i * C, z = z0 + j * C, la = D.latOf(z), lo = D.lonOf(x); if (LAND.waterK(la, lo) > 0 || LAND.waterK(la + 0.00013, lo) > 0 || LAND.waterK(la - 0.00013, lo) > 0 || LAND.waterK(la, lo + 0.00017) > 0 || LAND.waterK(la, lo - 0.00017) > 0) { const y = waterLevel(D, x, z); if (y === y) { Y[j * N + i] = y; any++; } } } if (j % 10 === 9) yield; }
    if (any) {
      const v = (i, j) => { const k = j * N + i; if (at[k] < 0) { at[k] = P.length / 3; const x = x0 + i * C, z = z0 + j * C; P.push(x, Y[k], z); A.push(Y[k] - groundH(x, z)); } return at[k]; };
      for (let j = 0; j < N - 1; j++) { for (let i = 0; i < N - 1; i++) {
        const k = j * N + i, q = [Y[k], Y[k + 1], Y[k + N], Y[k + N + 1]], lo = Math.min(...q), hi = Math.max(...q); if (!(hi - lo < 2.5)) continue;      // dry corner, or a step at a dam
        const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d);
      } if (j % 10 === 9) yield; }
    }
    mesh.geometry.dispose(); const g = mesh.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); mesh.visible = I.length > 0; mesh.userData.cells = I.length / 6; cx = X; cz = Z;
  }
  return {
    mesh, reset() { id = -1; job = null; mesh.visible = false; },
    get at() { return mesh.visible ? [cx, cz, R - C] : null; },
    tick(px, pz, mi) {
      if (mi > 160 && mi < 173) { mesh.visible = false; id = -1; job = null; return; }         // Fontana Lake is built by hand
      if (id !== D.frame.id || loads !== LAND.land.count || Math.hypot(px - cx, pz - cz) > 170) { if (id !== D.frame.id) job = null; if (!job) { id = D.frame.id; loads = LAND.land.count; cx = px; cz = pz; job = draw(px, pz); } }
      if (job) { const t = performance.now(); while (performance.now() - t < 1.5) if (job.next().done) { job = null; break; } }
    }
  };
}
