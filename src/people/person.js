// One hiker: a skinned body shaped from a "look", dressed in clothes cut from the body surface,
// with hair, hat, eyes, pack and poles. Every figure faces its own +z with its feet at y = 0.
import * as THREE from 'three';
import { people, shapePoints, bodyNormals, pivot, point } from './body.js';
import { Physics } from './physics.js';
import * as W from './wear.js';
import { paint, canvasTex, detail } from './paint.js';
import { dressPack, buildPack, buildPoles, buildStraps, packLayout, buildHipKit } from './pack.js';
import { buildHair } from './hair.js';
import { Gait } from './anim.js';
import { atmo, clothFx } from '../sky.js';
import { modernise, classic, ADULT_KEYS } from './looks.js';
import { buildShoes } from './shoes.js';
import * as Wd from './wardrobe.js';
import * as Dr from './dress.js';
import { skinPictures, photoSkin, eyePicture } from './skin.js';
import { eyeFactor } from './sculpt.js';
import { paintSkin, fineSkin, fineEye } from './fineskin.js';
import { hairColor, overlayPainter } from './wear.js';
import { refine } from './refine.js';

export const FACES = [[0.06, 0.04, 0.9], [0.1, 0.55, 0.35], [0.8, 0.05, 0.15], [0.33, 0.33, 0.34], [0.2, 0.1, 0.7], [0.05, 0.85, 0.1], [0.92, 0.04, 0.04], [0.45, 0.1, 0.45]];
export function shapeOf(look) {
  const kid = (look.age ?? 30) < 18, B = !kid && look.body && (look.body.sex >= 0.5) === (look.sex !== 'f') ? look.body : null;      // an exact build from Born To Live; the size and muscle sliders still move it
  const fx = { ...look.fx, smile: Math.max(-1, Math.min(1, (look.fx?.smile || 0) * 0.75 + 0.4)) };   // 0 is a relaxed, friendly face
  if (B) return { ...B, body: B, sex: B.sex, age: look.age ?? 30, muscle: Math.max(0, Math.min(1, B.m + ((look.muscle ?? B.m0) - B.m0) * 0.55)), size: Math.max(0, B.w + ((look.size ?? B.w0) - B.w0) * 1.4), height: 0.5, face: B.mix.some((x) => x > 0) ? B.mix : FACES[3], cm: look.cm, sculpt: look.sculpt || {}, fx: look.fx,
    detail: { bicep: (look.bicep || 0) * 1.6, legs: (look.legs || 0) * 1.4, chest: look.sex === 'f' ? look.chest || 0 : 0, butt: look.sex === 'f' ? look.butt || 0 : 0 } };
  return { sculpt: look.sculpt, kid, sex: look.sex === 'f' ? 0.03 : 0.97, age: look.age ?? 30, muscle: 0.25 + (look.muscle ?? 0.5) * 0.55, size: 0.15 + (look.size ?? 0.5) * 1.4,
    // detail sliders; chest and buttocks are for adult women only
    detail: { bicep: (look.bicep || 0) * 1.6, legs: (look.legs || 0) * 1.4, chest: look.sex === 'f' && (look.age ?? 30) >= 18 ? look.chest || 0 : 0, butt: look.sex === 'f' && (look.age ?? 30) >= 18 ? look.butt || 0 : 0 },
    fx: (look.age ?? 30) >= 18 ? fx : Object.fromEntries(Object.entries(fx).filter(([k]) => !ADULT_KEYS.includes(k))),
    height: look.cm ? 0.5 : 0.33 + (look.height ?? 0.5) * 0.32, face: FACES[look.face ?? 0] || FACES[0] };
}

/* ---------- materials ---------- */
const DETAIL_REPEAT = { skin: 70, ripstop: 60, twill: 220, knit: 200, fleece: 90, mesh: 160, leather: 90, hair: 40 };
function detailMap(kind) { const t = detail(kind); t.repeat.set(DETAIL_REPEAT[kind] || 100, DETAIL_REPEAT[kind] || 100); return t; }
function cutShader(sh) {
  sh.vertexShader = 'attribute float aCut;\nvarying float vCut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = aCut;');
  sh.fragmentShader = 'varying float vCut;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vCut < 0.0) discard;');
}
function hideShader(sh) {
  sh.vertexShader = 'attribute float aHide;\nvarying float vHide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHide = aHide;');
  sh.fragmentShader = 'varying float vHide;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vHide > 0.995) discard;');
}
// light passing through skin: softer terminator, warmer shadow edge
function skinShader(sh) {
  hideShader(sh);
  // living skin is never one colour: blood under the surface, freckles, sun on the parts that face up
  sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = position;');
  sh.fragmentShader = 'varying vec3 vBP;\nfloat sk3(vec3 p){ float z = floor(p.z), f = p.z - z; return mix(cs_n(p.xy + z*vec2(37.0,17.0)), cs_n(p.xy + (z+1.0)*vec2(37.0,17.0)), f); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { float b1 = sk3(vBP*38.0), b2 = sk3(vBP*120.0+5.0), b3 = sk3(vBP*420.0+9.0); diffuseColor.rgb *= vec3(1.0+0.10*(b1-0.5), 1.0-0.16*(b1-0.5), 1.0-0.20*(b1-0.5)); diffuseColor.rgb *= 0.90 + 0.12*b2 + 0.08*b3; diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72,0.55,0.45), smoothstep(0.80,0.92,b2)*0.35); }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    { float nl = dot(normal, directLight.direction); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(0.34,0.09,0.045)*smoothstep(-0.38,0.08,nl)*(1.0-smoothstep(0.1,0.6,nl))*0.55; }     // light bleeding round into the shadow side
    #endif
    { float wrapL = clamp(dot(normal, normalize(vec3(0.3,0.8,0.4))) * 0.5 + 0.5, 0.0, 1.0);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.10, 0.035, 0.02) * wrapL; }`);
}
function mat(kind, opts, extra, key) {
  const m = kind === 'physical' ? new THREE.MeshPhysicalMaterial(opts) : new THREE.MeshStandardMaterial(opts);
  return atmo(m, 'person-' + key, extra);
}

// how each garment folds: loose shirts and trousers crease, socks and gloves barely
const CLOTH_FX = { top: { depth: 0.85 }, bottom: { depth: 1, size: 0.9, dirt: 0.75 }, socks: { depth: 0.25, size: 2, dirt: 0.9 }, gloves: { depth: 0.3, size: 2 }, gaiters: { depth: 0.6, size: 1.2, dirt: 1 }, bandana: { depth: 0.7, size: 1.6 } };

/* ---------- geometry from the body surface ---------- */
function skinAttrs(geo, D, verts) {
  const si = new Uint16Array(verts.length * 4), sw = new Float32Array(verts.length * 4);
  verts.forEach((b, k) => { for (let j = 0; j < 4; j++) { si[k * 4 + j] = D.skinI[b * 4 + j]; sw[k * 4 + j] = D.skinW[b * 4 + j] / 255; } });
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}
// a layer laid over part of the skin: offset along the normals, smoothed so it reads as cloth, with a rim at its edges
function shell(D, P, N, val, thick, o = {}) {
  const NB = D.NB, inside = new Uint8Array(NB);
  const grow = o.grow || 0; for (let i = 0; i < NB; i++) inside[i] = val[i] > -grow ? 1 : 0;   // grow: keep a ring past the edge, cut by texture alpha
  if (o.cut) for (let t = 0; t < D.btri.length; t += 3) { const a = D.btri[t], b = D.btri[t + 1], c = D.btri[t + 2]; if (val[a] > 0 || val[b] > 0 || val[c] > 0) inside[a] = inside[b] = inside[c] = 1; }   // every triangle the edge crosses stays, and the shader trims it
  const Q = new Float32Array(NB * 3), T = new Float32Array(NB);
  // cloth bridges hollows: thicker where the skin curves inward
  const cav = (i) => { let n = 0, x = 0, y = 0, z = 0; for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; for (let q = D.adjStart[j]; q < D.adjStart[j + 1]; q++) { const m = D.adj[q]; x += P[m * 3]; y += P[m * 3 + 1]; z += P[m * 3 + 2]; n++; } } return n ? (x / n - P[i * 3]) * N[i * 3] + (y / n - P[i * 3 + 1]) * N[i * 3 + 1] + (z / n - P[i * 3 + 2]) * N[i * 3 + 2] : 0; };
  for (let i = 0; i < NB; i++) if (inside[i]) { const t = T[i] = thick(i, val[i]) + (o.bridge ? Math.min(0.02, Math.max(0, cav(i)) * o.bridge) : 0); for (let k = 0; k < 3; k++) Q[i * 3 + k] = P[i * 3 + k] + N[i * 3 + k] * t; }
  const tmp = new Float32Array(NB * 3), its = (o.smooth ?? 4) * 2;
  for (let it = 0; it < its; it++) {
    const lam = it % 2 ? (it < its * 0.5 ? -0.2 : -0.53) : 0.55;     // early passes shrink a little: cloth bridges hollows instead of following them
    for (let i = 0; i < NB; i++) {
      if (!inside[i]) continue;
      let n = 0, x = 0, y = 0, z = 0;
      for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; if (!inside[j]) continue; x += Q[j * 3]; y += Q[j * 3 + 1]; z += Q[j * 3 + 2]; n++; }
      if (!n) { tmp[i * 3] = Q[i * 3]; tmp[i * 3 + 1] = Q[i * 3 + 1]; tmp[i * 3 + 2] = Q[i * 3 + 2]; continue; }
      for (let c = 0; c < 3; c++) tmp[i * 3 + c] = Q[i * 3 + c] + lam * ([x, y, z][c] / n - Q[i * 3 + c]);
    }
    for (let i = 0; i < NB; i++) if (inside[i]) { Q[i * 3] = tmp[i * 3]; Q[i * 3 + 1] = tmp[i * 3 + 1]; Q[i * 3 + 2] = tmp[i * 3 + 2]; }
  }
  // never sink below the skin
  for (let i = 0; i < NB; i++) if (inside[i]) {
    const dx = Q[i * 3] - P[i * 3], dy = Q[i * 3 + 1] - P[i * 3 + 1], dz = Q[i * 3 + 2] - P[i * 3 + 2], d = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2], want = T[i] * 0.7;
    if (d < want) for (let k = 0; k < 3; k++) Q[i * 3 + k] += N[i * 3 + k] * (want - d);
  }
  if (o.drape) drape(D, P, Q, inside, o.drape);
  // folds are added after smoothing, so they survive it
  if (o.fold) for (let i = 0; i < NB; i++) if (inside[i]) { const f = o.fold(i); for (let k = 0; k < 3; k++) Q[i * 3 + k] += N[i * 3 + k] * f; }
  // near an edge the real skin still shows, so there the cloth must clear it whatever smoothing and drape did
  if (o.skin) for (let i = 0; i < NB; i++) if (inside[i] && val[i] < 0.09) {
    const [S, SN] = o.skin, d = (Q[i * 3] - S[i * 3]) * SN[i * 3] + (Q[i * 3 + 1] - S[i * 3 + 1]) * SN[i * 3 + 1] + (Q[i * 3 + 2] - S[i * 3 + 2]) * SN[i * 3 + 2], want = o.clear ? o.clear(i, T[i]) : Math.min(0.006, Math.max(0.0015, T[i] * 0.7));
    if (d < want) for (let k = 0; k < 3; k++) Q[i * 3 + k] += SN[i * 3 + k] * (want - d);
  }
  // triangles and render vertices
  const tri = [], rmap = new Map(), verts = [], rverts = [], edges = new Map();
  for (let t = 0; t < D.tri.length; t += 3) {
    const a = D.btri[t], b = D.btri[t + 1], c = D.btri[t + 2];
    if (!inside[a] || !inside[b] || !inside[c]) continue;
    if (o.cut && val[a] <= 0 && val[b] <= 0 && val[c] <= 0) continue;
    for (let k = 0; k < 3; k++) { const r = D.tri[t + k]; if (!rmap.has(r)) { rmap.set(r, verts.length); verts.push(D.map[r]); rverts.push(r); } tri.push(rmap.get(r)); }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const key = u < v ? u * NB + v : v * NB + u; const e = edges.get(key); if (e) e.n++; else edges.set(key, { n: 1, u, v, t: tri.length - 3 }); }
  }
  // rim: a band from the cloth edge down to the skin
  const firstR = new Map(); verts.forEach((b, k) => { if (!firstR.has(b)) firstR.set(b, k); });
  const inner = new Map(), rimV = [];
  const innerOf = (b) => { if (!inner.has(b)) { inner.set(b, verts.length + rimV.length); rimV.push(b); } return inner.get(b); };
  if (o.rim !== false) for (const e of edges.values()) if (e.n === 1) { const A = firstR.get(e.u), B = firstR.get(e.v), a2 = innerOf(e.u), b2 = innerOf(e.v); tri.push(A, a2, b2, A, b2, B); }
  const n = verts.length + rimV.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), all = verts.concat(rimV);
  verts.forEach((b, k) => { pos.set(Q.subarray(b * 3, b * 3 + 3), k * 3); uv[k * 2] = D.uv[rverts[k] * 2]; uv[k * 2 + 1] = D.uv[rverts[k] * 2 + 1]; });
  rimV.forEach((b, j) => { const k = verts.length + j, r = rverts[firstR.get(b)]; for (let c = 0; c < 3; c++) pos[k * 3 + c] = P[b * 3 + c] + N[b * 3 + c] * T[b] * 0.12; uv[k * 2] = D.uv[r * 2]; uv[k * 2 + 1] = D.uv[r * 2 + 1]; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(tri); geo.computeVertexNormals();
  if (o.cut) geo.setAttribute('aCut', new THREE.BufferAttribute(Float32Array.from(all, (b) => Math.max(-0.08, val[b])), 1));
  // smooth normals across UV seams
  const acc = new Float32Array(NB * 3), nn = geo.attributes.normal.array;
  verts.forEach((b, k) => { for (let c = 0; c < 3; c++) acc[b * 3 + c] += nn[k * 3 + c]; });
  verts.forEach((b, k) => { const l = Math.hypot(acc[b * 3], acc[b * 3 + 1], acc[b * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nn[k * 3 + c] = acc[b * 3 + c] / l; });
  rimV.forEach((b, j) => { const k = verts.length + j, src = firstR.get(b); for (let c = 0; c < 3; c++) nn[k * 3 + c] = nn[src * 3 + c]; });
  skinAttrs(geo, D, all);
  return { geo, inside, Q };
}

// smooth away the nipples: a band across the chest at their height, fading out at its edges
const CHEST_Y = 0.39;                                             // nipple height on the neutral body
function chestWeight(i) {
  const NP0 = people().neutral;
  if (people().feat.chain[i] === 1 || NP0[i * 3 + 2] < 0) return 0;
  const dx = Math.max(0, Math.abs(NP0[i * 3]) - 0.15), dy = Math.max(0, Math.abs(NP0[i * 3 + 1] - CHEST_Y) - 0.07);
  return Math.max(0, Math.min(1, (0.09 - Math.hypot(dx, dy)) / 0.08)) * Math.min(1, NP0[i * 3 + 2] / 0.04);
}
// even out the surface direction over the chest, so clothes laid over it stay smooth
function braWeight(i) {
  const NP0 = people().neutral; if (NP0[i * 3 + 2] < 0.03) return 0;
  return Math.hypot(Math.abs(NP0[i * 3]) - NIPPLE[0], NP0[i * 3 + 1] - NIPPLE[1], NP0[i * 3 + 2] - NIPPLE[2]) < 0.07 ? 1 : 0;
}
function smoothNormals(D, N, weight = chestWeight) {   // returns nothing new: N is changed in place
  const tmp = new Float32Array(N.length), w = new Float32Array(D.NB);
  for (let i = 0; i < D.NB; i++) w[i] = weight(i) > 0 ? 1 : 0;
  for (let it = 0; it < 20; it++) {
    for (let i = 0; i < D.NB; i++) {
      if (!w[i]) continue;
      let x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2];
      for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; }
      const l = Math.hypot(x, y, z) || 1; tmp[i * 3] = x / l; tmp[i * 3 + 1] = y / l; tmp[i * 3 + 2] = z / l;
    }
    for (let i = 0; i < D.NB; i++) if (w[i]) { N[i * 3] = tmp[i * 3]; N[i * 3 + 1] = tmp[i * 3 + 1]; N[i * 3 + 2] = tmp[i * 3 + 2]; }
  }
}
// a bra smooths the nipples away and keeps the shape of the chest
const NIPPLE = [0.104, 0.392, 0.148];                               // on the neutral body
function smoothNipples(D, P) {
  // Taubin smoothing (shrink, then grow back) over each breast: fine detail goes, the round shape stays
  const NP0 = D.neutral, w = new Float32Array(D.NB), tmp = new Float32Array(D.NB * 3);
  for (let i = 0; i < D.NB; i++) {
    if (NP0[i * 3 + 2] < 0.03) continue;
    const d = Math.hypot(Math.abs(NP0[i * 3]) - NIPPLE[0], (NP0[i * 3 + 1] - NIPPLE[1]) * 0.9, NP0[i * 3 + 2] - NIPPLE[2]);
    const t = Math.max(0, Math.min(1, (0.085 - d) / 0.04)); w[i] = t * t * (3 - 2 * t);
  }
  // first press the tip down with plain smoothing, then Taubin to round over what is left
  const tip = new Float32Array(D.NB);
  for (let i = 0; i < D.NB; i++) if (w[i]) { const d = Math.hypot(Math.abs(NP0[i * 3]) - NIPPLE[0], NP0[i * 3 + 1] - NIPPLE[1], NP0[i * 3 + 2] - NIPPLE[2]); tip[i] = Math.max(0, Math.min(1, (0.045 - d) / 0.02)); }
  for (let it = 0; it < 380; it++) {
    const plain = it < 80, lam = plain ? 0.5 : it % 2 ? -0.53 : 0.5, wt = plain ? tip : w;
    for (let i = 0; i < D.NB; i++) {
      if (!wt[i]) continue;
      let n = 0, x = 0, y = 0, z = 0;
      for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; n++; }
      tmp[i * 3] = x / n; tmp[i * 3 + 1] = y / n; tmp[i * 3 + 2] = z / n;
    }
    for (let i = 0; i < D.NB; i++) if (wt[i]) for (let c = 0; c < 3; c++) P[i * 3 + c] += (tmp[i * 3 + c] - P[i * 3 + c]) * lam * wt[i];
  }
}
// the packed child shapes carry small dents in cheeks and brow: smooth skin there, with eyes, lips, nostrils and ears left as they are
let faceW = null;
function smoothFace(D, P, amount) {
  if (!faceW) {
    const NP0 = D.neutral, L = D.feat.L, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, w = new Float32Array(D.NB), ids = [];
    for (let i = 0; i < D.NB; i++) {
      if (D.feat.chain[i] !== 1) continue; const x = NP0[i * 3], y = NP0[i * 3 + 1], z = NP0[i * 3 + 2], ax = Math.abs(x);
      const eye = Math.hypot((ax - L.eyeL.x) / 1.35, y - L.eyeL.y), lips = Math.hypot(ax / 1.9, y - L.mouth.y), nose = Math.hypot(ax, y - L.nose.y + 0.006, z - L.nose.z), ear = ax > 0.066 && y < L.eyeL.y + 0.02 && y > L.nose.y - 0.02 ? 0 : 1;
      w[i] = sm(0.011, 0.017, eye) * (0.3 + 0.7 * sm(0.007, 0.013, lips)) * sm(0.012, 0.022, nose) * ear * sm(L.neck.y - 0.01, L.neck.y + 0.03, y); if (w[i] > 0.01) ids.push(i);
    }
    faceW = { w, ids };
  }
  const { w, ids } = faceW, tmp = new Float32Array(P.length);
  for (let it = 0; it < 90; it++) {
    const lam = it % 2 ? -0.51 : 0.5;
    for (const i of ids) { let n = 0, x = 0, y = 0, z = 0; for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; n++; } tmp[i * 3] = x / n; tmp[i * 3 + 1] = y / n; tmp[i * 3 + 2] = z / n; }
    for (const i of ids) for (let c = 0; c < 3; c++) P[i * 3 + c] += (tmp[i * 3 + c] - P[i * 3 + c]) * lam * w[i] * amount;
  }
}
function smoothChest(D, P) {
  // nothing on the chest may stand out past a gently curved surface through the breastbone
  const NP0 = D.neutral, bins = new Map(), key = (y) => Math.round(y * 200);
  for (let i = 0; i < D.NB; i++) if (Math.abs(NP0[i * 3]) < 0.012 && NP0[i * 3 + 2] > 0) { const k = key(NP0[i * 3 + 1]); bins.set(k, Math.max(bins.get(k) ?? -9, P[i * 3 + 2])); }
  const R = 0.2;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < D.NB; i++) {
    const w = chestWeight(i); if (!w) continue;
    let zs = -9; for (let d = -2; d <= 2; d++) zs = Math.max(zs, bins.get(key(NP0[i * 3 + 1]) + d) ?? -9);
    if (zs < -1) continue;
    const x = Math.min(R * 0.98, Math.abs(P[i * 3])), cap = zs - (R - Math.sqrt(R * R - x * x));
    if (P[i * 3 + 2] > cap) P[i * 3 + 2] -= (P[i * 3 + 2] - cap) * w;
  }
  // then soften the edge of what was trimmed
  const tmp = new Float32Array(D.NB * 3);
  for (let it = 0; it < 30; it++) {
    for (let i = 0; i < D.NB; i++) {
      if (!chestWeight(i)) continue;
      let n = 0, x = 0, y = 0, z = 0;
      for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; n++; }
      tmp[i * 3] = x / n; tmp[i * 3 + 1] = y / n; tmp[i * 3 + 2] = z / n;
    }
    for (let i = 0; i < D.NB; i++) { const w = chestWeight(i); if (w) for (let c = 0; c < 3; c++) P[i * 3 + c] += (tmp[i * 3 + c] - P[i * 3 + c]) * 0.5 * w; }
  }
}

// cloth hangs from its widest point instead of following every hollow of the body underneath
function drape(D, P, Q, inside, strength) {
  const F = D.feat, ids = [];
  for (let i = 0; i < D.NB; i++) if (inside[i] && (F.chain[i] === 0 || F.chain[i] >= 4) && D.neutral[i * 3 + 1] < F.L.chest.y + 0.05) ids.push(i);
  if (ids.length < 20) return;
  ids.sort((a, b) => Q[b * 3 + 1] - Q[a * 3 + 1]);
  let cz = 0; for (const i of ids) cz += Q[i * 3 + 2]; cz /= ids.length || 1;
  const BIN = 72, STEP = 0.01, y1 = Q[ids[0] * 3 + 1], ylo = Q[ids[ids.length - 1] * 3 + 1], ROWS = Math.max(2, Math.ceil((y1 - ylo) / STEP) + 1), R = new Float32Array(ROWS * BIN);
  for (let j = 0; j < ROWS; j++) {
    const y = y1 - j * STEP, pts = ids.filter((i) => Math.abs(Q[i * 3 + 1] - y) < 0.014).map((i) => [Q[i * 3], Q[i * 3 + 2] - cz]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = (L) => { const h = []; for (const p of L) { while (h.length > 1) { const u = h[h.length - 2], v = h[h.length - 1]; if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) <= 0) h.pop(); else break; } h.push(p); } return h.slice(0, -1); };
    const H = pts.length > 2 ? half(pts).concat(half(pts.slice().reverse())) : [];
    for (let b = 0; b < BIN; b++) {
      const a = b / BIN * 2 * Math.PI, dx = Math.sin(a), dz = Math.cos(a); let r = 0;
      for (let k = 0; k < H.length; k++) { const p = H[k], q = H[(k + 1) % H.length], ex = q[0] - p[0], ez = q[1] - p[1], det = dx * -ez + dz * ex; if (Math.abs(det) < 1e-9) continue; const t = (p[0] * -ez + p[1] * ex) / det, u = (dx * p[1] - dz * p[0]) / det; if (t > 0 && u >= -1e-6 && u <= 1.000001) r = Math.max(r, t); }
      R[j * BIN + b] = Math.max(r, j ? R[(j - 1) * BIN + b] - STEP * 0.24 : 0);            // cloth falls nearly straight from what holds it out
    }
  }
  for (let it = 0; it < 2; it++) { const C = R.slice(); for (let j = 1; j < ROWS - 1; j++) for (let b = 0; b < BIN; b++) R[j * BIN + b] = Math.max(C[j * BIN + b] - 0.002, (C[(j - 1) * BIN + b] + C[(j + 1) * BIN + b] + 2 * C[j * BIN + b] + C[j * BIN + (b + 1) % BIN] + C[j * BIN + (b + BIN - 1) % BIN]) / 6); }
  const w0 = Math.min(1, strength * 1.15);
  for (const i of ids) {
    const x = Q[i * 3], z = Q[i * 3 + 2] - cz, r = Math.hypot(x, z); if (r < 0.02) continue;
    const fy = Math.min(ROWS - 1.001, (y1 - Q[i * 3 + 1]) / STEP), j = Math.floor(fy), fb = ((Math.atan2(x, z) / (2 * Math.PI)) + 1) % 1 * BIN, b = Math.floor(fb) % BIN, u = fy - j, v = fb - Math.floor(fb), n = (b + 1) % BIN;
    const env = (R[j * BIN + b] * (1 - v) + R[j * BIN + n] * v) * (1 - u) + (R[(j + 1) * BIN + b] * (1 - v) + R[(j + 1) * BIN + n] * v) * u;
    const top = Math.min(1, (y1 - Q[i * 3 + 1]) / 0.06), want = r + Math.max(0, env - r) * w0 * top;
    if (r > env * 0.45) { Q[i * 3] = x * want / r; Q[i * 3 + 2] = cz + z * want / r; }
  }
  // even out what is left, so nothing small underneath prints through
  const tmp = new Float32Array(D.NB * 3);
  for (let it = 0; it < 14; it++) {
    for (const i of ids) { let n = 0, x = 0, y = 0, z = 0; for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; if (!inside[j]) continue; x += Q[j * 3]; y += Q[j * 3 + 1]; z += Q[j * 3 + 2]; n++; } tmp.set(n ? [x / n, y / n, z / n] : [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], i * 3); }
    const lam = it % 2 ? -0.5 : 0.55;
    for (const i of ids) for (let c = 0; c < 3; c++) Q[i * 3 + c] += (tmp[i * 3 + c] - Q[i * 3 + c]) * lam;
  }
}

/* ---------- the person ---------- */
export class Person {
// pack and poles set down (at camp) or put back on
  stow(on) { this.stowed = !!on; for (const m of [this.pack, this.straps, ...(this.poles?.meshes || [])]) if (m) m.visible = !on; }
  constructor(look, opts = {}) {
    modernise(look);                                                // hikers saved before the wardrobe get its nearest clothes and hair
    this.look = look; this.opts = opts;
    this.group = new THREE.Group(); this.group.name = 'person';
    this.build();
    if (!Wd.ready(look)) dressLater(this);
  }
  // the same person again, in the clothes that have arrived since. Anything others hung on the group stays
  rebuild() {
    const g0 = this.gait, own = [this.rig, ...(this.poles?.meshes || [])], vis = (this.poles?.meshes || []).map((m) => m.visible);
    for (const o of own) { free(o); o.removeFromParent(); } this.pack = this.poles = this.phys = null; this.group.userData._dressK = undefined;
    // built standing at the world's origin, like the first time: the skeleton is measured in world space, and measured anywhere else every joint would swing
    // about a point hundreds of metres away (skin stretched across the sky, December 2026)
    const G = this.group, home = G.parent, at = G.position.clone(), turn = G.quaternion.clone(), size = G.scale.clone();
    G.removeFromParent(); G.position.set(0, 0, 0); G.quaternion.identity(); G.scale.set(1, 1, 1); G.updateMatrixWorld(true);
    try { this.build(); } finally { G.position.copy(at); G.quaternion.copy(turn); G.scale.copy(size); home?.add(G); G.updateMatrixWorld(true); }
    for (const k of ['phase', 'wWalk', 'wRun', 't', 'look']) this.gait[k] = g0[k]; this.poles?.meshes.forEach((m, i) => { m.visible = vis[i] !== false; });
    this.onbuild?.();
  }
  build() {
    const T0 = performance.now(), tick = (n) => { if (window.__ptime) window.__ptime.push([n, Math.round(performance.now() - T0)]); };
    const D = people(), full = this.look, opts = this.opts, M = W.marks();
    const res = opts.res || 512, skinRes = opts.skinRes || res;
    // what the wardrobe has ready. Anything missing falls back to the clothes and hair cut from the body itself (look = the old names for them)
    const use = {}, look = classic(full); this.missing = [];
    for (const [slot, id] of Object.entries(Wd.wants(full))) { const it = Wd.item(id); if (it) use[slot] = it; else { this.missing.push(id); Wd.load(id); } }
    const div = opts.div || (skinRes >= 1024 ? 1 : 2), headB = D.boneIndex.head;      // smaller pictures for people seen from a few metres away
    // the height you chose is the height you get, whatever the age, sex, build or face
    // (measured on the even-mix body, so a face shape never resizes the rest of the hiker)
    const fit = (P, sh = shapeOf(look)) => {
      if (!look.cm) return P;
      const R = sh.body ? P : shapePoints({ ...sh, sculpt: null, face: [1 / 3, 1 / 3, 1 / 3] });
      let lo = 1e9, hi = -1e9; for (let i = 0; i < D.NB; i++) { lo = Math.min(lo, R[i * 3 + 1]); hi = Math.max(hi, R[i * 3 + 1]); }
      const k = look.cm / 100 / ((sh.body ? hi : point(R, 'top', new THREE.Vector3()).y) - lo);
      for (let i = 0; i < P.length; i += 3) { P[i] *= k; P[i + 1] = lo + (P[i + 1] - lo) * k; P[i + 2] *= k; }
      return P;
    };
    const P = fit(shapePoints(shapeOf(look)));
    const young = (look.age ?? 30) < 18;
    if ((look.age ?? 30) < 17) smoothFace(D, P, Math.min(1, (17 - look.age) / 5));
    if (young) {                                                    // under 18: a plain chest with no nipples
      if (look.sex === 'f') { const Pm = fit(shapePoints({ ...shapeOf(look), sex: 0.97 }), { ...shapeOf(look), sex: 0.97 }); for (let i = 0; i < D.NB; i++) { const w = chestWeight(i); if (w) for (let c = 0; c < 3; c++) P[i * 3 + c] += (Pm[i * 3 + c] - P[i * 3 + c]) * w; } }
      smoothChest(D, P);
    } else if (look.sex === 'f' && !look.braless) smoothNipples(D, P);
    const smoothBra = look.sex === 'f' && !young && !look.braless;
    const N = bodyNormals(P);
    if (young) smoothNormals(D, N);
    else if (smoothBra) smoothNormals(D, N, braWeight);
    let Nc = N; if (!smoothBra && !young) { Nc = Float32Array.from(N); smoothNormals(D, Nc, braWeight); }   // what clothes are laid over
    this.P = P; this.D = D;
    let Pc = P; if (!young && !smoothBra) { Pc = P.slice(); smoothNipples(D, Pc); }   // nothing prints through a jacket
    const rig = this.rig = new THREE.Group(); this.group.add(rig);
    // skeleton: every bone starts unrotated at its joint, so poses are plain rotations
    const piv = D.bones.map((b) => pivot(P, b.name, new THREE.Vector3()));
    const bones = D.bones.map((b, i) => { const B = new THREE.Bone(); B.name = b.name; B.position.copy(piv[i]); if (b.parent >= 0) B.position.sub(piv[b.parent]); return B; });
    D.bones.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); });
    this.bones = Object.fromEntries(bones.map((b) => [b.name, b])); this.piv = Object.fromEntries(D.bones.map((b, i) => [b.name, piv[i]]));
    rig.add(bones[0]); rig.updateMatrixWorld(true);
    const skeleton = this.skeleton = new THREE.Skeleton(bones);
    const meshes = this.meshes = [];
    const addSkinned = (geo, material, name, shadow = true) => {
      const m = new THREE.SkinnedMesh(geo, material); m.name = name; m.bind(skeleton); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
      rig.add(m); meshes.push(m); return m;
    };
    // neutral features for each body vertex
    const F = D.feat, NP0 = D.neutral;
    const evalRegion = (fn) => { const v = new Float32Array(D.NB); for (let i = 0; i < D.NB; i++) v[i] = fn(NP0[i * 3], NP0[i * 3 + 1], NP0[i * 3 + 2], F.chain[i], F.s[i], F.ang[i]); return v; };
    const texRegion = (fn, margin = 0.006) => (i, T) => fn(T.x[i], T.y[i], T.z[i], T.ch[i], T.s[i], Math.atan2(T.sa[i], T.ca[i])) > -margin;
    const hide = new Float32Array(D.NB), tuck = new Float32Array(D.NB), LY = this.layers = new Dr.Layers(D, Pc, Nc, M);
    const layer = (name, fn, thick, painter, m, o = {}) => {
      const val = evalRegion(fn), { geo, inside, Q } = shell(D, Pc, Nc, val, thick, o.cut ? { grow: 0.02, rim: false, skin: [Pc, Nc], ...o } : o);
      if (!geo.index.count) return null;
      if (o.cut && name !== 'hat') for (let i = 0; i < D.NB; i++) if (inside[i] && val[i] > 0) { const d = (Q[i * 3] - Pc[i * 3]) * Nc[i * 3] + (Q[i * 3 + 1] - Pc[i * 3 + 1]) * Nc[i * 3 + 1] + (Q[i * 3 + 2] - Pc[i * 3 + 2]) * Nc[i * 3 + 2]; LY.hi[i] = Math.max(LY.hi[i], d); LY.lo[i] = Math.max(LY.lo[i], d); LY.on[i] = 1; }
      const keep = texRegion(fn, o.margin);
      if (o.cut) m.side = THREE.DoubleSide;
      const tex = canvasTex(paint(o.res || res, (i, T, out) => { if (!keep(i, T)) return false; painter(i, T, out); }, { alpha: o.alpha }));
      m.map = tex; m.needsUpdate = true;
      if (!o.see) for (let i = 0; i < D.NB; i++) if (inside[i] && !hide[i]) { let all = true; for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) if (!inside[D.adj[k]] || (o.cut && val[D.adj[k]] <= 0.012)) { all = false; break; } if (all && (!o.cut || val[i] > 0.012) && !(name === 'top' && F.chain[i] === 1 && NP0[i * 3 + 1] > M.neckY - 0.025)) hide[i] = 1; }
      return addSkinned(geo, m, name);
    };
    const fabric = (kind, rough = 0.85, key = kind, ns = 0.16, cut = true) => mat('standard', { roughness: rough, normalMap: detailMap(kind), normalScale: new THREE.Vector2(ns, ns), side: THREE.DoubleSide }, (sh) => { if (cut) cutShader(sh); clothFx(sh, CLOTH_FX[key.split('-')[0]] || CLOTH_FX.top); }, key + (cut ? '-cut' : ''));
    const ease = { snug: 0, regular: 1, loose: 2 }[look.fit] ?? 1;                     // how roomy the clothes are
    // clothes, inside out
    const whole = !!use.top?.whole, noTop = !use.top && (!full.top?.kind || full.top.kind === 'none'), barefoot = !use.shoes && (!full.shoes?.kind || full.shoes.kind === 'none');
    const top = look.top?.kind || 'shell', bot0 = look.bottom?.kind || 'pants', bot = W.baseBottom(bot0), shoes = look.shoes?.kind || 'boots';
    const pack = this.packSpec = dressPack(opts.pack || null, look.pack);
    const loose = (look.size ?? 0.5) * 0.004;
    let shoeTop = M.ankle - (shoes === 'boots' ? 0.135 : 0.045);
    const roomy = { fit: [0.72, 1, 1.4][ease] }, shoeIt = use.shoes, botIt = use.bottom, topIt = use.top, tall = shoeIt?.tall;
    let shoeG = null, botG = null, topG = null;
    if (shoeIt) { let s0 = 9; for (const b of shoeIt.ci) if (F.chain[b] >= 4) s0 = Math.min(s0, F.s[b]); shoeTop = s0 + 0.01; if (!shoeIt.bare) for (let i = 0; i < D.NB; i++) if (F.chain[i] >= 4 && F.s[i] > shoeTop + 0.03) hide[i] = 1; }
    if (barefoot) shoeTop = 9; if (!barefoot && !shoeIt?.bare && (look.socks || bot === 'shorts' || bot === 'kilt' || whole || (botIt && Dr.trimOf(botIt, full, 'bottom', M)))) { const sr = W.region('socks', look, M); layer('socks', (x, y, z, c, s, a) => Math.min(sr(x, y, z, c, s, a), shoeTop + 0.085 - s), () => 0.0018, W.flatPainter(look.socks || '#8a8478', 0.08, 300), fabric('knit', 0.95, 'socks'), { smooth: 1, cut: true }); }
    if (barefoot) {} else if (!shoeIt) { for (let i = 0; i < D.NB; i++) if (F.chain[i] >= 4) { if (F.s[i] > shoeTop + 0.07) hide[i] = 1; if (F.s[i] > shoeTop - 0.004) { LY.hi[i] = Math.max(LY.hi[i], 0.011); } } }
    else if (!tall) shoeG = LY.fit(shoeIt, { gap: 0.001, loose: true });
    const intoBoots = () => { const probe = new Dr.Layers(D, Pc, Nc, M); probe.fit(shoeIt); return { mask: probe.on, max: (b) => Math.max(0.003, probe.lo[b] - 0.003) }; };
    const dressTop = () => { if (topIt) topG = LY.fit(topIt, { ...(topIt.tight || topIt.skirt ? {} : roomy), swing: topIt.tight ? 0 : 0.006, puff: (full.top?.loose || 0) * 0.012, trim: Dr.trimOf(topIt, full, 'top', M), under: whole && tall && !topIt.skirt ? intoBoots() : tucked ? { mask: botIt.hide, max: () => 0.0045 } : null }); };
    const early = whole && tall && !topIt?.skirt;                    // trousers of a whole outfit go into tall boots
    const bib = botIt?.bib && topIt && !topIt.thick, tucked = !bib && (full.top?.tuck || topIt?.under) && topIt && botIt && !topIt.thick;
    if (bib || tucked || early) dressTop();
    if (botIt) {
      const under = tall ? intoBoots() : null;
      botG = LY.fit(botIt, { ...(botIt.tight ? {} : look.bottom?.kind === 'leggings' ? { fit: 1 } : roomy), puff: (full.bottom?.loose || 0) * 0.012, trim: Dr.trimOf(botIt, full, 'bottom', M), under });
    }
    if (tall) shoeG = LY.fit(shoeIt, { gap: 0.002 });
    const baggy = bot0 === 'baggy' ? 0.011 : bot0 === 'runshorts' ? -0.003 : bot0 === 'cargo' ? 0.006 : 0;
    const bottomThick = (i) => { const c = F.chain[i]; if (bot === 'leggings') return 0.0025; return c >= 4 ? baggy + 0.007 + loose + Math.max(0, F.s[i] - M.knee) * (bot === 'shorts' ? 0 : 0.035) + (bot === 'shorts' ? 0.006 : 0) : 0.006 + loose; };
    const tight = bot === 'leggings';
    const br = W.region('bottom', look, M), long = !tight && bot !== 'shorts' && bot !== 'kilt';
    if (!botIt && !whole) {
      const tr = top === 'crop' || bot === 'kilt' || topIt ? null : W.region('top', look, M), under = (f) => (tr ? (x, y, z, c, s, a) => Math.min(f(x, y, z, c, s, a), c === 0 || c >= 4 ? 0.028 - tr(x, y, z, 0, 0, a) : 1) : f);
      if (tr) for (let i = 0; i < D.NB; i++) if (F.chain[i] === 0 || F.chain[i] >= 4) { const x = NP0[i * 3], y = NP0[i * 3 + 1], z = NP0[i * 3 + 2], t = tr(x, y, z, 0, 0, F.ang[i]); if (y < M.waistY && t > -0.04 && br(x, y, z, F.chain[i], F.s[i], F.ang[i]) > 0.03) hide[i] = 1; }   // no skin where shirt and trousers meet
      const over = (i) => long && F.chain[i] >= 4 ? Math.min(1, Math.max(0, (F.s[i] - (shoeTop - 0.11)) / 0.07)) * 0.012 : 0;
      layer('bottom', under(long ? (x, y, z, c, s, a) => (c >= 4 ? Math.min(br(x, y, z, c, s, a), shoeTop + 0.068 - s) : br(x, y, z, c, s, a)) : br), (i) => over(i) + bottomThick(i) + (tight || F.chain[i] < 4 ? 0 : (ease - 1) * 0.006), W.bottomPainter(look, M), fabric(tight ? 'knit' : 'twill', 0.9, 'bottom'), { smooth: tight ? 2 : 6, bridge: tight ? 1 : 3, cut: true,
        fold: tight ? null : (i) => W.folds('bottom', F.chain[i], F.s[i], F.ang[i], NP0[i * 3 + 1], M) * (0.6 + ease * 0.4) });
    }
    if (look.gaiters) layer('gaiters', W.region('gaiters', look, M), (i) => Math.max(0.02, LY.hi[i] + 0.003), W.flatPainter(look.gaiterColor || '#2b2f2c', 0.1, 40), fabric('ripstop', 0.7, 'gaiters'), { smooth: 6, cut: true });
    if (!bib && !tucked && !early) dressTop();
    if (!topIt && !noTop) {
      const topThick = (i) => {
        const c = F.chain[i], slack = (ease - 1) * (c === 2 || c === 3 ? 0.005 : 0.004);
        const base = slack + { shell: 0.015, fleece: 0.017, hoody: 0.01, tee: 0.009, tank: 0.008, buttonup: 0.009, longsleeve: 0.006, crop: 0.008 }[top] + loose * 2;
        if (c === 1) return base * 0.8 + (top === 'hoody' && NP0[i * 3 + 2] < M.L.neck.z ? 0.02 : 0);
        if ((c === 0 || c >= 4) && NP0[i * 3 + 1] < M.waistY + 0.03 && top !== 'crop') return Math.max(base + 0.004, botIt ? LY.hi[i] + 0.004 : bottomThick(i) + Math.max(0, ease - 1) * 0.006 + 0.011);
        return base;
      };
      layer('top', W.region('top', look, M), topThick, W.topPainter(look, M), fabric(top === 'fleece' ? 'fleece' : top === 'shell' ? 'ripstop' : 'knit', top === 'shell' ? 0.62 : 0.92, 'top-' + top), { smooth: 9, bridge: (look.age ?? 30) < 18 ? 0 : 4, cut: true,
        clear: (i, t) => (F.chain[i] >= 4 || (F.chain[i] === 0 && NP0[i * 3 + 1] < M.waistY) ? t * 0.92 : Math.min(0.006, Math.max(0.0015, t * 0.7))),
        drape: 0.001 + ({ tank: 0, crop: 0, longsleeve: 0.35 }[top] ?? 0.75) * [0.35, 1, 1.25][ease],
        fold: (i) => W.folds('top', F.chain[i], F.s[i], F.ang[i], NP0[i * 3 + 1], M) * (top === 'tank' || top === 'crop' ? 0.3 : 0.6 + ease * 0.4) });
    }
    if (look.bandana) layer('bandana', W.region('bandana', look, M), (i) => (LY.on[i] ? Math.max(0.005, Math.min(0.016, LY.lo[i] - 0.004)) : 0.016), W.flatPainter(look.bandana, 0.12, 60), fabric('twill', 0.9, 'bandana'), { smooth: 6, cut: true });
    if (look.gloves) layer('gloves', W.region('gloves', look, M), (i) => Math.max(0.0035, Math.min(0.012, LY.hi[i] + 0.002)), W.flatPainter(look.gloveColor || '#3b3a36', 0.1, 120), fabric('knit', 0.9, 'gloves'), { smooth: 1, cut: true });
    if (botIt && !botG?.trim) for (let b = 0; b < D.NB; b++) if (Math.abs(NP0[b * 3]) < 0.05 && NP0[b * 3 + 1] < M.L.hips.y - 0.02 && (F.chain[b] === 0 || F.chain[b] >= 4 && F.s[b] < 0.14)) hide[b] = 1;      // no skin where the trouser legs meet
    // the fitted clothes become meshes once every layer is known, so nothing hidden is drawn
    const sew = (g, name, o, two) => {
      if (!g) return; for (let b = 0; b < D.NB; b++) if (g.hide[b] && !(F.chain[b] < 2 && NP0[b * 3 + 1] > M.neckY + (NP0[b * 3 + 2] > M.L.neck.z ? -0.05 : 0.004) && Math.abs(NP0[b * 3]) < 0.062)) hide[b] = 1;     // the neck always shows inside a collar
      for (const b of g.it.ci) if (!g.trim || g.trim(NP0[b * 3 + 1], F.chain[b], F.s[b]) > 0.004) tuck[b] = 1;
      const tw = two && Dr.twoTone(g.it, two.kind, two.slot, M, D, g.pos, this.piv);
      return addSkinned(Dr.garment(g, D, { extra: tw ? { aTwo: [2, tw] } : {} }), Dr.clothMat(g.it, { div, cut: !!g.cut, two: tw && two.kind, legs: two?.slot === 'bottom', ...o }, full, M, D), name);
    };
    const T = full.top || {}, B = full.bottom || {}, H = full.shoes || {}, jacket = topIt?.like === 'shell';
    const own = (o) => ({ amt: o.amt, gloss: o.gloss, ps: o.ps });
    sew(shoeG, 'shoes', { color: H.color, accent: H.accent, ...own(H), rough: 0.72, fold: 0.05, dirt: 0.8 });
    sew(botG, 'bottom', { color: B.color, accent: B.accent, pattern: B.pattern, ...own(B), rough: look.bottom?.kind === 'leggings' ? 0.7 : 0.9, fold: look.bottom?.kind === 'leggings' ? 0.12 : undefined, dirt: 0.5 }, { kind: B.two, slot: 'bottom' });
    sew(topG, 'top', { color: T.color, accent: T.accent, pattern: T.pattern, ...own(T), dirt: whole ? 0.5 : 0, rough: jacket ? 0.6 : 0.9 }, { kind: T.two, slot: 'top' });
    const cloth = { Q: LY.skin(LY.lo), inside: LY.on, soft: !!full.body };
    const strapGeo = buildStraps(D, P, N, M, pack, top, look.sex === 'f' && (look.age ?? 30) >= 18 ? 0.006 + Math.max(0, look.chest || 0) * 0.03 + Math.max(0, look.chest || 0) ** 2 * 0.026 + Math.max(0, (look.size ?? 0.5) - 0.4) * 0.015 : 0, cloth);
    this.straps = null; if (strapGeo) this.straps = addSkinned(strapGeo, mat('standard', { color: new THREE.Color(pack.strap || '#24272b'), roughness: 0.85, normalMap: detailMap('mesh'), normalScale: new THREE.Vector2(0.4, 0.4), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, (sh) => clothFx(sh, { depth: 0.35, size: 1.8 }), 'straps'), 'straps');
    if (use.hip) sew(LY.fit(use.hip, { gap: 0.004, soft: 2, loose: true }), 'hipband', { color: full.hipColor || '#e3267f', fold: 0.2 });
    // neck, wrist and face
    if (use.mask) sew(LY.fit(use.mask, { gap: 0.002, loose: true }), 'mask', { color: full.maskColor, fold: 0.3 });
    if (use.neck) sew(LY.fit(use.neck, { gap: 0.002, soft: 2, loose: true }), 'necklace', { color: use.neck.photo ? null : { gold: '#e0b04e', silver: '#d6d9dd', bronze: '#a8683a', black: '#1d1e21' }[full.metal || 'silver'], metal: !use.neck.photo, rough: 0.4, fold: 0.05 });
    if (use.wrist) { const { ni, nv } = Wd.near(use.wrist); let c = 0; for (let v = 0; v < nv; v++) if (LY.on[ni[v * 4]]) c++; if (c < nv * 0.4) sew(LY.fit(use.wrist, { gap: 0.001, loose: true }), 'bracelet', { color: use.wrist.photo ? null : '#a8683a', metal: !use.wrist.photo || use.wrist.id === 'j-bangles', rough: 0.45, fold: 0.05 }); }
    // hair and beard: laid over the clothes, under the hat
    let worn = P;
    { const Q = LY.skin(LY.hi); worn = P.slice(); for (let i = 0; i < D.NB; i++) if (LY.on[i]) for (let c = 0; c < 3; c++) worn[i * 3 + c] = Q[i * 3 + c]; }
    const topY = point(P, 'top', new THREE.Vector3()).y, eyeY = (point(P, 'eye.L', new THREE.Vector3()).y + point(P, 'eye.R', new THREE.Vector3()).y) / 2, headK = (topY - eyeY) / (M.L.top.y - M.eyeY);
    const hatIt = use.hat, HX = { D, P, over: worn, piv: this.piv, look: full, M, hat: Dr.hatLine(full, hatIt, M, headK) }, muffled = !!use.mask;
    const strands = (it, h, name, o = {}) => {
      const g = Wd.geometry(it, h.pos, h.nor, h.hangs ? Dr.hairSkin(it, D, h.pos, h.jawY) : Wd.skinning(it, D, headB), Dr.hairExtra(h, it), h.cut ? (a, b, c) => [a, b, c].some((v) => h.cut[v * 2] > 0 || h.cut[v * 2 + 1] > 0) : null);
      if (div === 1) addSkinned(g, Dr.hairMat(it, full, { div, cut: !!h.cut, soft: true, ...o }), 'hair-soft', false);
      return addSkinned(g, Dr.hairMat(it, full, { div, cut: !!h.cut, ...o }), name);
    };
    const TAILS = { tail: 'ponytail', sidetail: 'ponytail', longbraid: 'braid', twobraids: 'braid', sidebraid: 'braid', loosebraid: 'braid' };
    if (use.hair) strands(use.hair, Dr.fitHair(use.hair, HX), TAILS[full.hair.style] || 'hair-curtain', full.sk && div === 1 ? { rich: 2 } : {});
    // seen close by: darker roots between the hairs, and sideburns that thin out towards the ears
    const rich = (it) => { if (!full.sk || div !== 1) return {}; if (it.id !== 'b-trimmed') return { rich: true }; const Q = Wd.place(it, P); let a = 9, b = -9; for (let i = 1; i < Q.length; i += 3) { a = Math.min(a, Q[i]); b = Math.max(b, Q[i]); } return { rich: true, fade: [b - (b - a) * 0.36, b] }; };
    if (use.beard && !muffled) strands(use.beard, Dr.fitBeard(use.beard, HX), 'beard-hang', { color: Dr.beardColor(full), plain: true, streak: full.beard.streak || 0, ...rich(use.beard) });
    if (use.fbrows && full.sk && div === 1) { const at = Wd.place(use.fbrows, P); addSkinned(Wd.geometry(use.fbrows, at, Wd.normals(use.fbrows, at), Wd.skinning(use.fbrows, D, headB)), Dr.strandMat(Dr.browColor(full), null, 2.6), 'brows', false); }
    if (use.brows) addSkinned(Wd.geometry(use.brows, Wd.place(use.brows, P), Wd.normals(use.brows, Wd.place(use.brows, P)), Wd.skinning(use.brows, D, headB)), Dr.wispMat(use.brows, Dr.browColor(full), 0.92, 1, null, !!(use.fbrows && full.sk && div === 1)), 'brows', false);      // single hairs are too fine to see from afar: there the drawn brows take over
    const fine = full.sk && !young && opts.fine !== false && div === 1 && skinRes >= 1024;      // the Born To Live skin, eyes and brows: for the hiker you look at closely
    // blinking: the lids and the lashes on them close together (uBlink 0..1), for people seen from close by
    const lidK = D.lid ? point(P, 'eye.L', new THREE.Vector3()).distanceTo(point(P, 'eye.R', new THREE.Vector3())) / point(D.neutral, 'eye.L', new THREE.Vector3()).distanceTo(point(D.neutral, 'eye.R', new THREE.Vector3())) : 0, blink = this.blink = D.lid && div < 4 ? { value: 0 } : null;
    if (use.lashes?.strand) { const at = Wd.place(use.lashes, P), Q = P.slice(), extra = {}; if (blink) { for (let i = 0; i < D.NB * 3; i++) Q[i] += D.lid[i] * lidK; const to = Wd.place(use.lashes, Q); for (let i = 0; i < to.length; i++) to[i] -= at[i]; extra.aLid = [3, to]; } addSkinned(Wd.geometry(use.lashes, at, Wd.normals(use.lashes, at), Wd.skinning(use.lashes, D, headB), extra), Dr.strandMat(new THREE.Color(full.sk?.lashC || '#0d0b0b'), blink), 'lashes', false); }
    else if (use.lashes && div < 4) {
      const at = Wd.place(use.lashes, P), extra = {};
      if (blink) { const Q = P.slice(); for (let i = 0; i < D.NB * 3; i++) Q[i] += D.lid[i] * lidK; const to = Wd.place(use.lashes, Q); for (let i = 0; i < to.length; i++) to[i] -= at[i]; extra.aLid = [3, to]; }
      addSkinned(Wd.geometry(use.lashes, at, Wd.normals(use.lashes, at), Wd.skinning(use.lashes, D, headB), extra), Dr.wispMat(use.lashes, new THREE.Color(0x120d0b), look.sex === 'f' ? 0.95 : 0.55 + (full.liner || 0) * 0.4, 1, blink), 'lashes', false);
    }
    if (use.stache && !muffled) strands(use.stache, Dr.fitBeard(use.stache, { ...HX, look: { ...full, beard: { ...full.beard, len: 0.4 } } }), 'beard-hang', { color: Dr.beardColor(full), plain: true, rich: true });
    if (use.hair) look.hair = { ...look.hair, style: 'bald' }; if (use.beard || muffled) look.beard = { style: 'none' };       // done: nothing left for the painted versions
    const style = look.hair?.style || 'short', hl = look.hair?.len ?? 0.5, hatK = look.hat?.kind && look.hat.kind !== 'none' ? look.hat.kind : null;
    const hair0 = W.region('hair', look, M), hatF0 = hatK && hatK !== 'headband' ? W.region('hat', look, M) : null;
    const hairF = hatF0 ? (x, y, z, c, s, a) => Math.min(hair0(x, y, z, c, s, a), 0.004 - hatF0(x, y, z, c, s, a)) : hair0;   // no hair inside the hat
    let hairT = 0;
    const hairMat = mat('standard', { roughness: 0.74, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, normalMap: detailMap('hair'), normalScale: new THREE.Vector2(0.5, 0.5) }, null, 'hair');
    if (style !== 'bald' && !(style === 'buzz' && skinPictures(full, 4))) {      // a buzz cut is stubble on the photo skin
      const ht = { buzz: 0.0015, short: 0.004 + hl * 0.008, medium: 0.011 + hl * 0.004, long: 0.012, ponytail: 0.006, braids: 0.006, bun: 0.006, bob: 0.011, pigtails: 0.006, dreads: 0.007, topknot: 0.006, afro: 0.034 + hl * 0.026, curly: 0.014 + hl * 0.014, slick: 0.009 + hl * 0.008, mohawk: 0.005, waves: 0.012, shag: 0.011, mane: 0.012, sweep: 0.008 }[style] ?? 0.006;
      const full = style === 'afro' || style === 'curly'; hairT = ht;
      // the cap reaches one ring of triangles past the hairline and fades to the skin there, so the edge is soft, not stepped
      const edge = full ? (v) => { const t = Math.min(1, Math.max(0, (v + 0.01) / 0.05)); return Math.max(0.06, t * t * (3 - 2 * t)); } : (v) => Math.min(1, Math.max(0.15, (v + 0.02) / 0.03));
      layer('hair', hairF, (i, v) => ht * edge(v) * (full ? 0.88 + 0.12 * W.smoothTop(NP0[i * 3 + 1] - M.L.skull.y) : 0.6 + 0.4 * W.smoothTop(NP0[i * 3 + 1] - M.L.skull.y)), W.hairPainter(look, M, hairF), hairMat, { smooth: full ? 5 : 2, rim: false, see: true, alpha: true, grow: 0.02, margin: 0.02, res: Math.min(res, 1024) });
    }
    if (look.beard?.style && look.beard.style !== 'none' && look.beard.style !== 'stubble' && look.sex !== 'f') {
      const bf = W.region('beard', look, M), bl = look.beard.len ?? 0.4;
      const bm = mat('standard', { roughness: 0.65, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }, null, 'beard');
      layer('beard', bf, (i) => (0.002 + bl * 0.016) * W.smoothDown(bf(NP0[i * 3], NP0[i * 3 + 1], NP0[i * 3 + 2], 1) / 0.01), W.beardPainter(look, M, bf), bm, { smooth: 2, rim: false, see: true, alpha: true, margin: 0.003, res: Math.min(res, 512) });
    }
    // hat
    const hat = look.hat?.kind;
    if (hatIt) {
      const pos = Wd.place(hatIt, P), h = full.hat; this.hatPos = pos;
      addSkinned(Wd.geometry(hatIt, pos, Wd.normals(hatIt, pos), Wd.skinning(hatIt, D, headB)), Dr.clothMat(hatIt, { color: h.color, accent: h.accent, amt: h.amt, gloss: h.gloss, div, rough: 0.9, fold: 0.18 }, full, M, D), 'hat');
    } else if (hat && hat !== 'none') {
      const hm = fabric(hat === 'beanie' || hat === 'outdoor76' ? 'knit' : 'twill', 0.9, 'hat-' + hat);
      const hairBulk = style === 'bald' || style === 'buzz' ? 0 : Math.max(0.004 + hl * 0.004, hairT * 0.9);
      layer('hat', W.region('hat', look, M), () => (hat === 'beanie' || hat === 'outdoor76' ? 0.009 : 0.005) + hairBulk * (hat === 'headband' ? 1.1 : 0.7), W.hatPainter(look, M), hm, { smooth: 3, cut: true });
      const brim = hatBrim(look, M, P, this.piv.head, hm.clone(), 0.0105 + hairBulk * 0.7);
      if (brim) this.bones.head.add(brim);
    }
    if (look.bottom?.kind === 'kilt') this.bones.hips.add(kiltMesh(look, M, this.piv, mat));
    tick('clothes');
    // skin: photographs in any tone, or painted while those are not here
    const pics = skinPictures(full, opts.skinDiv || (skinRes >= 2048 ? 1 : skinRes >= 1024 ? 2 : 4)), man = look.sex !== 'f' && (look.age ?? 30) > 17, hs = full.hair?.style, bs = full.beard?.style || 'none';
    const painted = fine ? paintSkin(full, (opts.skinDiv || 1) > 1 || skinRes < 1024 ? 1024 : 2048, css(hairColor(full)), css(full.beard?.color ? new THREE.Color(full.beard.color) : hairColor(full))) : null, over = painted && overlayPainter({ ...full, moles: 0, shadow: null, liner: 0, blush: 0 }, M);
    const skinMat = painted ? fineSkin(full, painted, over ? premul(canvasTex(paint(skinRes, over, { alpha: true }))) : null, blink) : pics ? photoSkin(full, M, pics, { blink, fine: div === 1, res: skinRes, scalp: hs === 'bald' ? (man ? 0.1 : 0) : hs === 'buzz' ? 1.05 + hl * 0.5 : hs === 'cornrows' || hs === 'dreads' ? 0.5 : hs === 'mohawk' ? 0.35 : 1.25, stubble: man ? bs === 'none' ? 0.1 : bs === 'stubble' ? 0.55 + (full.beard.len ?? 0.4) * 0.6 : 0.5 : 0 })
      : mat('physical', { map: canvasTex(paint(Math.min(1024, skinRes), W.skinPainter(use.brows ? { ...look, brows: 'none' } : look, M, W.tattooPainters(look, M)))), roughness: 0.58, normalMap: detailMap('skin'), normalScale: new THREE.Vector2(0.36, 0.36), sheen: 0.22, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.5, 0.22, 0.16), specularIntensity: 0.22 }, skinShader, 'skin');
    const bg = new THREE.BufferGeometry(), NR = D.NR, bpos = new Float32Array(NR * 3), bnor = new Float32Array(NR * 3), bh = new Float32Array(NR), verts = Array.from(D.map);
    // skin just inside an edge of the clothes lies a little deeper, so it never comes up through the cloth
    { const t = tuck.slice(); for (let b = 0; b < D.NB; b++) if (t[b]) { let n = 0, k = 0; for (let i = D.adjStart[b]; i < D.adjStart[b + 1]; i++) { n++; k += t[D.adj[i]]; } tuck[b] = k < n ? 0.3 : 1; } }
    for (let r = 0; r < NR; r++) { const b = D.map[r]; for (let c = 0; c < 3; c++) { bpos[r * 3 + c] = P[b * 3 + c] - N[b * 3 + c] * tuck[b] * 0.0045; bnor[r * 3 + c] = N[b * 3 + c]; } bh[r] = hide[b]; }
    bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(bnor, 3));
    bg.setAttribute('uv', new THREE.BufferAttribute(D.uv, 2)); bg.setAttribute('aHide', new THREE.BufferAttribute(bh, 1)); { const T = []; for (let t = 0; t < D.tri.length; t += 3) if (!(hide[D.btri[t]] && hide[D.btri[t + 1]] && hide[D.btri[t + 2]])) T.push(D.tri[t], D.tri[t + 1], D.tri[t + 2]); bg.setIndex(new THREE.BufferAttribute(new D.tri.constructor(T), 1)); }      // only the skin that shows
    if (blink) { const l = new Float32Array(NR * 3); for (let r = 0; r < NR; r++) for (let c = 0; c < 3; c++) l[r * 3 + c] = D.lid[D.map[r] * 3 + c] * lidK; bg.setAttribute('aLid', new THREE.BufferAttribute(l, 3)); }
    skinAttrs(bg, D, verts);
    this.body = addSkinned(div === 1 && skinRes >= 1024 && opts.skinDiv === 1 ? refine(bg) : bg, skinMat, 'body'); tick('skin');
    // shoes
    if (!shoeIt && !barefoot) for (const m of buildShoes(D, P, look, M)) addSkinned(m.geo, mat('standard', { vertexColors: true, roughness: m.rough, side: THREE.DoubleSide, normalMap: detailMap('leather'), normalScale: new THREE.Vector2(0.12, 0.12) }, null, 'shoe-' + m.name), m.name);
    const trinket = (it, name, material) => { const pos = Wd.place(it, P); addSkinned(Wd.geometry(it, pos, Wd.normals(it, pos), Wd.skinning(it, D, headB)), material, name); };
    if (use.ears) trinket(use.ears, 'earrings', use.ears.id === 'j-pearls' ? Dr.clothMat(use.ears, { color: '#ece6da', rough: 0.25, fold: 0, metal: true, div }, full, M, D) : Dr.metalMat(use.ears, full, div, M, D));
    else if (look.earrings && look.earrings !== 'none') this.bones.head.add(earrings(D, P, look, this.piv.head));
    if (use.nails) { const pos = Wd.place(use.nails, P), n = full.nails, sh = n.shine ?? 0.8; addSkinned(Wd.geometry(use.nails, pos, Wd.normals(use.nails, pos), Wd.skinning(use.nails, D)), mat('physical', { color: new THREE.Color(n.color || '#a51d26'), roughness: 0.7 - 0.5 * sh, clearcoat: sh, side: THREE.DoubleSide }, null, 'nails'), 'nails', false); }
    if (use.teeth) { const t = full.sk?.teethTone ?? 0.7, dy = 0.013 * Math.max(0, Math.min(1, (full.sculpt?.['x-mouth-open'] || 0) / 0.4)), pos = Wd.place(use.teeth, P); for (let i = 0; i < pos.length; i += 3) { pos[i + 1] -= dy; pos[i + 2] -= 0.003; } addSkinned(Wd.geometry(use.teeth, pos, Wd.normals(use.teeth, pos), Wd.skinning(use.teeth, D, headB)), mat('physical', { map: Wd.texture(use.teeth.tex?.c, 1), color: new THREE.Color().setRGB(0.75 + 0.25 * t, 0.62 + 0.35 * t, 0.38 + 0.54 * t), roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide }, null, 'teeth'), 'teeth', false); }
    if (use.tongue) { const pos = Wd.place(use.tongue, P); addSkinned(Wd.geometry(use.tongue, pos, Wd.normals(use.tongue, pos), Wd.skinning(use.tongue, D, headB)), mat('physical', { color: 0x8a3a38, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide }, null, 'tongue'), 'tongue', false); }
    if (use.pierce) trinket(use.pierce, 'piercing', Dr.metalMat(use.pierce, full, div, M, D));
    // eyes
    this.gaze = null; if (painted) this.bones.head.add(fineEyes(this, D, P, full, this.piv.head)); else this.bones.head.add(eyes(D, P, look, this.piv.head));
    if (use.glasses) { const fr = Dr.clothMat(use.glasses, { color: full.glasses.frame, rough: 0.35, fold: 0, div }, full, M, D); trinket(use.glasses, 'glasses', use.glasses.z.some((z) => z[0] === 3) ? [fr, Dr.lensMat(full)] : fr); }
    else if (look.glasses?.style && look.glasses.style !== 'none') this.bones.head.add(shades(P, look, this.piv.head));
    if (opts.lamp) { const L = headlampMesh(P, this.piv.head, hatIt && this.hatPos, HX.hat); L.group.visible = false; this.lampOn = L.group; this.bones.head.add(L.group); this.lampAim = L.aim; this.lampMat = L.lens; }
    // long hair, ponytails, braids and buns hang from the head
    const lay = this.lay = pack && pack.kind !== 'none' ? packLayout(pack, worn, this.piv) : null;
    const extra = buildHair(look, P, this.piv, lay?.box, D, worn);
    for (const e of extra) { if (e.isSkinnedMesh) { e.bind(skeleton); rig.add(e); meshes.push(e); } else this.bones[e.userData.bone || 'head'].add(e); }
    // pack and poles
    if (pack && pack.kind !== 'none') { this.pack = buildPack(pack, lay, this.piv.spine3); this.bones.spine3.add(this.pack); }
    else if (pack?.hip && this.bones.hips) { this.pack = buildHipKit(pack, this.piv); this.bones.hips.add(this.pack); }
    this.poles = buildPoles(pack?.poles, look);
    if (this.stowed) this.stow(true);
    if (this.poles) this.group.add(...this.poles.meshes);
    // stand on the ground: the lowest point of the soles
    let minY = 1e9; for (let i = 0; i < D.NB; i++) minY = Math.min(minY, P[i * 3 + 1]);
    this.footY = minY; let sole = minY - (barefoot ? 0 : shoes === 'boots' ? 0.014 : 0.011); if (shoeG) { sole = 9; for (let k = 1; k < shoeG.pos.length; k += 3) sole = Math.min(sole, shoeG.pos[k]); }
    rig.position.y = -sole;
    this.height = point(P, 'top', new THREE.Vector3()).y - minY;
    this.gait = new Gait(this);
    try { this.phys = new Physics(this, look); } catch (e) { console.warn('physics off', e); }
    tick('done');
    this.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; for (const m of [].concat(o.material || [])) if (m.side !== THREE.DoubleSide) m.shadowSide = THREE.BackSide; } });
  }
  // a blink every few seconds, now and then two in a row
  blinkTick(dt) { const b = this.blink; if (!b) return; this.nextBlink = (this.nextBlink ?? 1 + Math.random() * 3) - dt; const t = -this.nextBlink; if (t < 0) { b.value = 0; return; } b.value = t < 0.07 ? t / 0.07 : t < 0.1 ? 1 : Math.max(0, 1 - (t - 0.1) / 0.13); if (t > 0.23) this.nextBlink = Math.random() < 0.14 ? 0.12 : 1.8 + Math.random() * 4.2; }
  // the eyes rest on something, then flick to something else
  gazeTick(dt) { const G = this.gaze; if (!G) return; const e = (this.eye ||= { x: 0, y: 0, tx: 0, ty: 0, t: 1 }); if ((e.t -= dt) < 0) { const far = Math.random() < 0.3; e.tx = (Math.random() - 0.5) * (far ? 0.55 : 0.18); e.ty = (Math.random() - 0.55) * (far ? 0.25 : 0.1); e.t = 0.5 + Math.random() * 2.6; } const k = Math.min(1, dt * 26); e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; const K = this.look.sk || {}, gx = e.x + (K.gazeX || 0), gy = e.y + (K.gazeY || 0); G[0].set(gx - 0.015, gy, 1).normalize(); G[1].set(gx + 0.015, gy, 1).normalize(); }
  update(dt, st) { this.gait.update(dt, st); this.blinkTick(dt); this.gazeTick(dt); if (this.phys) this.phys.update(dt, st || {}); }
  dispose(all) { this.gone = true; free(this.group, all); this.group.removeFromParent(); }
}
function free(root, all) { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; for (const m of ms) { if (m.userData.shared) { if (all) m.dispose(); continue; } if (m.map && !m.map.userData.shared) m.map.dispose(); for (const t of m.userData.own || []) t.dispose(); m.dispose(); } }); }
// people built before their clothes were downloaded change into them once they are here, one at a time so nothing stutters
const later = []; let busy = false;
function dressLater(p) {
  const n0 = p.missing.length; Wd.prepare(p.look).then(() => { if (p.gone || p.opts.once || !Wd.ready(p.look)) return; later.push(p); if (!busy) { busy = true; setTimeout(step, 60); } }); void n0;
  function step() { const q = later.shift(); if (!q) { busy = false; return; } try { if (!q.gone) q.rebuild(); } catch (e) { console.warn('dressing', e); } setTimeout(step, 500); }
}

const css = (c) => (c.isColor ? '#' + c.getHexString() : `rgb(${c.map((v) => Math.round(v)).join(',')})`), premul = (t) => { t.premultiplyAlpha = true; t.needsUpdate = true; return t; };
/* ---------- eyes ---------- */
// two round eyeballs that look about (Person.look), for hikers with the finer skin
function fineEyes(p, D, P, look, head) {
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), k = eL.distanceTo(eR) / point(D.neutral, 'eye.L', new THREE.Vector3()).distanceTo(point(D.neutral, 'eye.R', new THREE.Vector3())) * eyeFactor(look) * (1 - (look.fx?.eyeSpace || 0) * 0.05) * (1 + (look.fx?.eyeSize || 0) * 0.1);
  const r = 0.01495 * k;                                            // the white of the eye, without the bulge of the cornea
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 40, 30); g.name = 'eyes'; p.gaze = [];
  [eL, eR].forEach((c, i) => { const v = new THREE.Vector3(i ? 0.015 : -0.015, 0, 1).normalize(), m = new THREE.Mesh(geo, fineEye(look, v, i * 7.3, i)); m.name = 'eyes'; m.castShadow = false; m.scale.setScalar(r); m.position.copy(c).sub(head); g.add(m); p.gaze.push(v); });
  return g;
}
const eyeTex = new Map();
function eyeTexture(hex) {
  if (eyeTex.has(hex)) return eyeTex.get(hex);
  const R = 256, c = document.createElement('canvas'); c.width = c.height = R;
  const g = c.getContext('2d'); g.fillStyle = '#e9e2da'; g.fillRect(0, 0, R, R);
  for (const [cx, cy] of [[0.706, 0.295], [0.29, 0.707]]) {
    const X = cx * R, Y = cy * R, r = 0.112 * R;
    const sc = g.createRadialGradient(X, Y, r, X, Y, r * 3.2); sc.addColorStop(0, '#f1ece6'); sc.addColorStop(1, '#d9c4bc'); g.fillStyle = sc; g.beginPath(); g.arc(X, Y, r * 3.4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(170,60,60,.25)'; g.lineWidth = 0.7; for (let k = 0; k < 14; k++) { const a = k * 0.45 + 0.3; g.beginPath(); g.moveTo(X + Math.cos(a) * r * 3, Y + Math.sin(a) * r * 3); g.quadraticCurveTo(X + Math.cos(a + 0.2) * r * 2, Y + Math.sin(a + 0.2) * r * 2, X + Math.cos(a) * r * 1.4, Y + Math.sin(a) * r * 1.4); g.stroke(); }
    const col = new THREE.Color(hex), ir = g.createRadialGradient(X, Y, r * 0.25, X, Y, r);
    ir.addColorStop(0, `#${col.clone().multiplyScalar(0.55).getHexString()}`); ir.addColorStop(0.45, `#${col.getHexString()}`); ir.addColorStop(0.85, `#${col.clone().multiplyScalar(0.75).getHexString()}`); ir.addColorStop(1, '#1d1a18');
    g.fillStyle = ir; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
    g.strokeStyle = `#${col.clone().lerp(new THREE.Color(1, 1, 0.9), 0.35).getHexString()}`; g.globalAlpha = 0.35; g.lineWidth = 0.8;
    for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283; g.beginPath(); g.moveTo(X + Math.cos(a) * r * 0.35, Y + Math.sin(a) * r * 0.35); g.lineTo(X + Math.cos(a + 0.05) * r * 0.9, Y + Math.sin(a + 0.05) * r * 0.9); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#0b0a0a'; g.beginPath(); g.arc(X, Y, r * 0.33, 0, 7); g.fill();
  }
  g.clearRect(R * 0.84, R * 0.84, R * 0.16, R * 0.16);               // the clear cornea shell is mapped to this corner
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; eyeTex.set(hex, t); return t;
}
function eyes(D, P, look, head) {
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3());
  const n0 = point(D.neutral, 'eye.L', new THREE.Vector3()).distanceTo(point(D.neutral, 'eye.R', new THREE.Vector3()));
  const k = eL.distanceTo(eR) / n0 * (1 - (look.fx?.eyeSpace || 0) * 0.05) * (1 + (look.fx?.eyeSize || 0) * 0.1) * eyeFactor(look), n = D.eyeSide.length, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = D.eyeSide[i] ? eL : eR; pos[i * 3] = D.eyeP[i * 3] * k + c.x - head.x; pos[i * 3 + 1] = D.eyeP[i * 3 + 1] * k + c.y - head.y; pos[i * 3 + 2] = D.eyeP[i * 3 + 2] * k + c.z - head.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(D.eyeUV, 2)); g.setIndex(new THREE.BufferAttribute(D.eyeTri, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat('physical', { color: 0xc9c0ba, map: eyePicture(look.eyes || '#5b3b22') || eyeTexture(look.eyes || '#5b3b22'), alphaTest: 0.5, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }, null, 'eye'));
  m.name = 'eyes'; m.castShadow = false;
  return m;
}

/* ---------- earrings: hung from the lowest point of each ear lobe ---------- */
function earrings(D, P, look, head) {
  const grp = new THREE.Group(), F = D.feat, NP0 = D.neutral, L = F.L, gold = mat('standard', { color: 0xd8b458, metalness: 0.85, roughness: 0.3 }, null, 'gold');
  for (const side of [1, -1]) {
    let lobe = -1, low = 9;
    for (let i = 0; i < D.NB; i++) if (F.chain[i] === 1 && NP0[i * 3] * side > 0.068 && NP0[i * 3 + 1] > L.nose.y - 0.02 && NP0[i * 3 + 1] < L.eyeL.y && NP0[i * 3 + 1] < low) { low = NP0[i * 3 + 1]; lobe = i; }
    if (lobe < 0) continue;
    const hoop = look.earrings === 'hoops', m = new THREE.Mesh(hoop ? new THREE.TorusGeometry(0.011, 0.0014, 6, 20) : new THREE.SphereGeometry(0.0038, 10, 8), gold);
    m.position.set(P[lobe * 3] - head.x + side * 0.002, P[lobe * 3 + 1] - head.y + (hoop ? -0.008 : 0.004), P[lobe * 3 + 2] - head.z);
    if (hoop) m.rotation.y = Math.PI / 2;
    grp.add(m);
  }
  return grp;
}

/* ---------- headlamp: an elastic strap round the head or the crown of the hat, with the lamp on the front ---------- */
function headlampMesh(P, head, hat, line) {
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), grp = new THREE.Group(), N = 48;
  const eyeY = (eL.y + eR.y) / 2, cz = eL.z - 0.075, y0 = line && !line.open ? Math.max(eyeY + 0.055, eyeY + 0.025 + line.lo(0) + 0.034) : eyeY + 0.055, R = new Float32Array(N), D = people(), F = D.feat;
  const see = (pos, n, ok) => { for (let i = 0; i < n; i++) { if (ok && !ok(i)) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2] - cz; if (Math.abs(y - y0 + z * 0.06) > 0.016) continue; const r = Math.hypot(x, z); if (r > 0.135) continue; const b = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * N) % N; for (const q of [b, (b + 1) % N, (b + N - 1) % N]) R[q] = Math.max(R[q], r); } };
  see(P, D.NB, (i) => F.chain[i] === 1); for (let b = 0; b < N; b++) R[b] += 0.004; if (hat) see(hat, hat.length / 3);
  let m = 0; for (const r of R) m = Math.max(m, r); for (let b = 0; b < N; b++) if (R[b] < 0.05) R[b] = m || 0.1;
  for (let it = 0; it < 4; it++) { const c = R.slice(); for (let b = 0; b < N; b++) R[b] = Math.max(c[b], (c[(b + N - 1) % N] + 2 * c[b] + c[(b + 1) % N]) / 4); }
  const strapM = mat('standard', { color: 0x23262a, roughness: 0.9, side: THREE.DoubleSide }, null, 'lampstrap'), bodyM = mat('standard', { color: 0x30343a, roughness: 0.55 }, null, 'lampbody');
  const lens = mat('standard', { color: 0xfff4d6, emissive: new THREE.Color(0xfff0c0), emissiveIntensity: 0, roughness: 0.3 }, null, 'lamplens');
  const pos = [], idx = [], rows = [[-0.011, 0.0005], [-0.0105, 0.003], [0.0105, 0.003], [0.011, 0.0005]];      // a flat band, slightly raised
  for (let i = 0; i <= N; i++) { const a = (i + 0.5) / N * 2 * Math.PI, r = R[i % N]; for (const [dy, dr] of rows) pos.push(Math.sin(a) * (r + dr) - head.x, y0 - Math.cos(a) * r * 0.06 + dy - head.y, cz + Math.cos(a) * (r + dr) - head.z); }
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, strapM));
  const r0 = Math.max(R[0], R[N - 1]), lamp = new THREE.Group(); lamp.position.set(-head.x, y0 - r0 * 0.06 - head.y, cz + r0 + 0.012 - head.z); lamp.rotation.x = 0.12; grp.add(lamp);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.03, 0.026), bodyM); lamp.add(body);
  const lensM = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 16), lens); lensM.rotation.x = Math.PI / 2; lensM.position.z = 0.0135; lamp.add(lensM);
  const aim = new THREE.Object3D(); aim.position.set(0, 0, 0.02); lamp.add(aim);
  return { group: grp, aim, lens };
}

/* ---------- kilt: a pleated skirt that hangs from the waist to the knee, over bare legs ---------- */
function tartan(main, acc) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = main; g.fillRect(0, 0, 128, 128); g.globalAlpha = 0.55; g.fillStyle = acc;
  for (const [p, w] of [[14, 24], [82, 10]]) { g.fillRect(p, 0, w, 128); g.fillRect(0, p, 128, w); }
  g.globalAlpha = 0.75; g.fillStyle = '#e8e4d0'; g.fillRect(58, 0, 2, 128); g.fillRect(0, 58, 128, 2);
  g.globalAlpha = 0.16; g.fillStyle = '#000'; for (let i = 0; i < 128; i += 4) g.fillRect(i, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function kiltMesh(look, M, piv, mat) {
  const b = look.bottom, plaid = b.pattern && b.pattern !== 'none', hip = piv.hips, kx = Math.abs(piv['thigh.L'].x), top = M.waistY + 0.04, cz = piv['thigh.L'].z + 0.01, hem = piv['shin.L'].y + 0.045;
  const Wn = 72, H = 6, pos = [], uv = [], idx = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= Wn; i++) {
    const a = (i / Wn) * Math.PI * 2, t = j / H, e = t * t * 0.6 + t * 0.4, pl = 1 + 0.03 * t * Math.sin(a * 24);
    const rx = (kx + 0.125 + e * 0.07) * pl, rz = (0.16 + e * 0.085) * pl;
    pos.push(Math.sin(a) * rx - hip.x, top + (hem - top) * t - hip.y, cz + Math.cos(a) * rz - hip.z); uv.push((i / Wn) * 4, t * 0.9);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < Wn; i++) { const a = j * (Wn + 1) + i; idx.push(a, a + Wn + 1, a + 1, a + 1, a + Wn + 1, a + Wn + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat('standard', { map: plaid ? tartan(b.color || '#1f2a52', b.accent || '#4a6a3a') : null, color: plaid ? 0xffffff : new THREE.Color(b.color || '#1f2a52'), roughness: 0.95, side: THREE.DoubleSide }, null, 'kilt'));
  m.name = 'kilt'; m.castShadow = true; return m;
}

/* ---------- straw cowboy hat: a wide curled brim, a dark band and a tall crown, in one piece ---------- */
function cowboyHat(look, at, cz, head) {
  const prof = [[0.135, 0.014, 0], [0.07, 0.006, 0.3], [0.006, 0.003, 0.44], [0.004, 0.03, 0.56], [0.0, 0.07, 0.72], [-0.012, 0.098, 0.9], [-1, 0.102, 1]];
  const Wn = 64, pos = [], uv = [], idx = [];
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= Wn; i++) {
    const a = (i / Wn) * Math.PI * 2 - Math.PI, [r0, y0] = at(a), [ext, dy, v] = prof[j], s2 = Math.sin(a) ** 2, side = j < 3 ? s2 * (j === 0 ? 0.04 : 0.012) : 0;
    const pinch = j >= 3 ? -0.006 * (1 - Math.abs(Math.cos(a))) * (j - 2) / 4 : 0;       // crown pinched at the front
    const r = ext < -0.5 ? 0 : Math.max(0, r0 - 0.012 + ext + pinch + (j === 0 ? 0.012 * Math.cos(a) ** 2 : 0));
    pos.push(Math.sin(a) * r - head.x, y0 + dy + side - head.y, cz + Math.cos(a) * r - head.z); uv.push(i / Wn, v);
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < Wn; i++) { const a = j * (Wn + 1) + i; idx.push(a, a + 1, a + Wn + 1, a + 1, a + Wn + 2, a + Wn + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), base = look.hat.color || '#dcc08e';
  x.fillStyle = base; x.fillRect(0, 0, 128, 128); x.globalAlpha = 0.22; x.fillStyle = '#000';
  for (let k = 0; k < 128; k += 4) { x.fillRect(0, k, 128, 1); x.fillRect(k, 0, 1, 128); }                  // woven straw
  x.globalAlpha = 1; x.fillStyle = '#1c1b1a'; x.fillRect(0, 128 * 0.44, 128, 128 * 0.13);
  const m = mat('standard', { map: canvasTex(c), roughness: 0.95, side: THREE.DoubleSide }, null, 'cowboy');
  const mesh = new THREE.Mesh(g, m); mesh.name = 'brim'; mesh.castShadow = true; return mesh;
}

/* ---------- sunglasses: wraparound frame, mirrored lenses, arms to the ears ---------- */
function shades(P, look, head) {
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), grp = new THREE.Group(), g = look.glasses || {};
  const frame = mat('standard', { color: 0x15161a, roughness: 0.4 }, null, 'frame'), lens = mat('physical', { color: new THREE.Color(g.lens || '#1f8fe0'), metalness: 0.6, roughness: 0.1, clearcoat: 1, emissive: new THREE.Color(g.lens || '#1f8fe0').multiplyScalar(0.45), side: THREE.DoubleSide }, null, 'lens');
  const mid = eL.clone().add(eR).multiplyScalar(0.5), half = eL.distanceTo(eR) / 2, fz = 0.034;
  if (g.style === 'specs') return specs(eL, eR, mid, half, head, g, grp);
  for (const e of [eL, eR]) {
    const cx = e.x - head.x, cy = e.y - head.y - 0.001, cz = e.z - head.z + fz, side = Math.sign(e.x - mid.x);
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.003, 28), lens); ln.rotation.x = Math.PI / 2; ln.scale.set(0.0275, 1, 0.0175); ln.position.set(cx, cy, cz); ln.rotation.y = 0; grp.add(ln);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 6, 28), frame); rim.scale.set(0.0285, 0.0185, 0.012); rim.position.set(cx, cy, cz); grp.add(rim);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.125), frame); arm.position.set(cx + side * (half * 0.2 + 0.0295 - 0.002) * 1.0 + side * 0.004, cy + 0.004, cz - 0.065); arm.rotation.y = side * 0.0; grp.add(arm);
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.026), frame); wrap.position.set(cx + side * 0.03, cy, cz - 0.01); grp.add(wrap);
  }
  const br = new THREE.Mesh(new THREE.BoxGeometry(half * 2 - 0.05, 0.006, 0.006), frame); br.position.set(mid.x - head.x, eL.y - head.y + 0.006, eL.z - head.z + fz); grp.add(br);
  grp.name = 'shades'; return grp;
}

// everyday glasses: thin rounded rims, clear lenses, straight arms back to the ears
function specs(eL, eR, mid, half, head, g, grp) {
  const frame = mat('standard', { color: new THREE.Color(g.frame || '#15161a'), roughness: 0.35, metalness: 0.2 }, null, 'specframe');
  const glass = mat('physical', { color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }, null, 'speclens');
  const fz = 0.03;
  for (const e of [eL, eR]) {
    const cx = e.x - head.x, cy = e.y - head.y - 0.002, cz = e.z - head.z + fz, side = Math.sign(e.x - mid.x);
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.002, 28), glass); ln.rotation.x = Math.PI / 2; ln.scale.set(0.022, 1, 0.0165); ln.position.set(cx, cy, cz); grp.add(ln);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28), frame); rim.scale.set(0.0228, 0.0172, 0.01); rim.position.set(cx, cy, cz); grp.add(rim);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.0035, 0.115), frame); arm.position.set(cx + side * 0.0245, cy + 0.004, cz - 0.058); grp.add(arm);
  }
  const br = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.004, half - 0.022), 0.0016, 4, 10, Math.PI), frame); br.position.set(mid.x - head.x, eL.y - head.y + 0.002, eL.z - head.z + fz); grp.add(br);
  grp.name = 'shades'; return grp;
}

/* ---------- hat brims ---------- */
function hatBrim(look, M, P, head, m, lift = 0.012) {
  const kind = look.hat.kind; if (kind !== 'cap' && kind !== 'bucket' && kind !== 'cowboy') return null;
  // where the hat's edge runs round this head: angle → radius and height
  const D = people(), F = D.feat, NP0 = D.neutral, sk = M.L.skull, line = W.region('hat', look, M), BIN = 72, rr = new Float32Array(BIN), yy = new Float32Array(BIN), nn = new Float32Array(BIN);
  const eL = point(P, 'eye.L', new THREE.Vector3()), cz = eL.z - 0.075;
  const v = new Float32Array(D.NB).fill(-1); for (let i = 0; i < D.NB; i++) if (F.chain[i] === 1) v[i] = line(NP0[i * 3], NP0[i * 3 + 1], NP0[i * 3 + 2], 1);
  for (let t = 0; t < D.btri.length; t += 3) for (let e = 0; e < 3; e++) {
    const p = D.btri[t + e], q = D.btri[t + (e + 1) % 3]; if (F.chain[p] !== 1 || F.chain[q] !== 1 || v[p] > 0 === v[q] > 0) continue;
    const k = v[p] / (v[p] - v[q]), x = P[p * 3] + (P[q * 3] - P[p * 3]) * k, y = P[p * 3 + 1] + (P[q * 3 + 1] - P[p * 3 + 1]) * k, z = P[p * 3 + 2] + (P[q * 3 + 2] - P[p * 3 + 2]) * k - cz;
    const b = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * BIN) % BIN; rr[b] = Math.max(rr[b], Math.hypot(x, z)); yy[b] += y; nn[b]++;
  }
  for (let b = 0; b < BIN; b++) if (nn[b]) yy[b] /= nn[b];
  for (let b = 0; b < BIN; b++) if (!nn[b]) { let l = 1, r = 1; while (l < BIN && !nn[(b - l + BIN) % BIN]) l++; while (r < BIN && !nn[(b + r) % BIN]) r++; const p = (b - l + BIN) % BIN, q = (b + r) % BIN; rr[b] = (rr[p] * r + rr[q] * l) / (l + r); yy[b] = (yy[p] * r + yy[q] * l) / (l + r); }
  for (let it = 0; it < 3; it++) for (const A of [rr, yy]) { const C = A.slice(); for (let b = 0; b < BIN; b++) A[b] = (C[(b + BIN - 1) % BIN] + 2 * C[b] + C[(b + 1) % BIN]) / 4; }
  const at = (a) => { const f = ((a + Math.PI) / (2 * Math.PI)) * BIN - 0.5 + BIN, b = Math.floor(f), u = f - b, p = b % BIN, q = (b + 1) % BIN; return [rr[p] + (rr[q] - rr[p]) * u + lift, yy[p] + (yy[q] - yy[p]) * u]; };
  if (kind === 'cowboy') return cowboyHat(look, at, cz, head);
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  if (kind === 'cap') {
    // a curved peak out over the eyes
    const Wn = 24, H = 8;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= Wn; i++) {
      const u = i / Wn - 0.5, a = u * 1.9, t = j / H, [r0, y0] = at(a), ext = 0.074 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) * 2, 2.6)), 0.6);
      const r = r0 - 0.006 + t * ext * 0.92;
      pos.push(Math.sin(a) * r - head.x, y0 + 0.003 - t * t * 0.008 - u * u * t * ext - head.y, cz + Math.cos(a) * r - head.z); uv.push(i / Wn, t);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < Wn; i++) { const a = j * (Wn + 1) + i; idx.push(a, a + 1, a + Wn + 1, a + 1, a + Wn + 2, a + Wn + 1); }
  } else {
    const Wn = 48, H = 4;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= Wn; i++) {
      const a = i / Wn * Math.PI * 2 - Math.PI, t = j / H, [r0, y0] = at(a), r = r0 - 0.003 + t * 0.065;
      pos.push(Math.sin(a) * r - head.x, y0 + 0.002 - t * 0.028 - head.y, cz + Math.cos(a) * r - head.z); uv.push(i / Wn * 4, t);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < Wn; i++) { const a = j * (Wn + 1) + i; idx.push(a, a + 1, a + Wn + 1, a + 1, a + Wn + 2, a + Wn + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = look.hat.color || '#3d3f3a'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(0,0,0,.3)'; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(0, 64 - k * 5); x.lineTo(64, 64 - k * 5); x.stroke(); }
  m.map = canvasTex(c); m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'brim'; mesh.castShadow = true;
  return mesh;
}
