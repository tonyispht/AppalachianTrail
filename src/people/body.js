// Human bodies from the MakeHuman base mesh (CC0): one 13k-vertex skin, a skeleton and body-shape blending.
// tools/build_people.py packs the data. Shapes follow MakeHuman's macro model: sex, age, muscle, weight, height
// and a face mix, blended with the same weights MakeHuman uses.
import * as THREE from 'three';
import { applySculpt } from './sculpt.js';

let DATA = null;
export const ready = () => !!DATA;

export async function loadPeople(b64) {
  if (DATA) return DATA;
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const raw = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const dv = new DataView(raw.buffer), hl = dv.getUint32(0, true);
  const H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl)));
  const at = 4 + hl + ((4 - (hl % 4)) % 4);
  const view = (k, T) => new T(raw.buffer, at + H[k].off, H[k].len / T.BYTES_PER_ELEMENT);
  const D = { H, NB: H.NB, NP: H.NP, NR: H.NR, K: H.K };
  const b16 = view('base', Int16Array), N3 = (H.NB + H.NP) * 3;
  D.base = new Float32Array(N3); for (let i = 0; i < N3; i++) D.base[i] = b16[i] * H.base.scale;
  D.basis = []; for (let k = 0; k < H.K; k++) D.basis.push(view('b' + k, Int8Array));
  D.map = view('map', Uint16Array);
  const uv = view('uv', Uint16Array); D.uv = new Float32Array(uv.length); for (let i = 0; i < uv.length; i++) D.uv[i] = uv[i] / 65535;
  D.tri = H.index32 ? view('tri', Uint32Array) : view('tri', Uint16Array);
  D.skinI = view('skinI', Uint8Array); D.skinW = view('skinW', Uint8Array);
  const ep = view('eyeP', Int16Array); D.eyeP = new Float32Array(ep.length); for (let i = 0; i < ep.length; i++) D.eyeP[i] = ep[i] * H.eyeP.scale;
  const eu = view('eyeUV', Uint16Array); D.eyeUV = new Float32Array(eu.length); for (let i = 0; i < eu.length; i++) D.eyeUV[i] = eu[i] / 65535;
  D.eyeSide = view('eyeSide', Uint8Array); D.eyeTri = view('eyeTri', Uint16Array);
  D.details = {};
  for (const k of Object.keys(H)) if (k.startsWith('dd:')) { const n = k.slice(3); D.details[n] = { idx: view('di:' + n, Uint16Array), d: view(k, Int16Array), scale: H[k].scale }; }
  D.bones = H.bones.map(([name, parent]) => ({ name, parent }));
  D.boneIndex = Object.fromEntries(D.bones.map((b, i) => [b.name, i]));
  D.pointIndex = Object.fromEntries(H.points.map((n, i) => [n, i]));
  // targets → what each one depends on
  D.targets = H.targets.map((n) => { const p = n.split('/').pop().split('-'); return p[0] === 'universal' ? p.slice(1) : p; });
  D.coef = H.coef;
  // body-vertex triangles and neighbours
  const NT = D.tri.length, bt = new Uint32Array(NT);
  for (let i = 0; i < NT; i++) bt[i] = D.map[D.tri[i]];
  D.btri = bt;
  const nb = Array.from({ length: D.NB }, () => new Set());
  for (let i = 0; i < NT; i += 3) for (let k = 0; k < 3; k++) { const a = bt[i + k], b = bt[i + (k + 1) % 3]; nb[a].add(b); nb[b].add(a); }
  D.adjStart = new Uint32Array(D.NB + 1); let n = 0; for (let i = 0; i < D.NB; i++) { D.adjStart[i] = n; n += nb[i].size; } D.adjStart[D.NB] = n;
  D.adj = new Uint32Array(n); n = 0; for (const s of nb) for (const j of s) D.adj[n++] = j;
  // how much each vertex belongs to the head: face shape only reshapes the head
  const hb = D.boneIndex.head, hw = new Float32Array(D.NB + D.NP);
  for (let i = 0; i < D.NB; i++) { let w = 0; for (let k = 0; k < 4; k++) if (D.skinI[i * 4 + k] === hb) w += D.skinW[i * 4 + k] / 255; hw[i] = w * w * (3 - 2 * w); }
  H.points.forEach((n, j) => { hw[D.NB + j] = /^(pivot:head|top|eye|jaw)/.test(n) ? 1 : 0; });
  D.headW = hw;
  DATA = D;
  D.neutral = shapePoints(neutralShape());
  D.feat = features(D, D.neutral);
  return D;
}
export const people = () => DATA;

// face and body-proportion sliders (data/faces.bin, built by tools/build_faces.py): optional, the game runs without them
export const hasFaces = () => !!DATA?.faces;
export async function loadFaces(buf) {
  if (!DATA || DATA.faces) return;
  const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(raw.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
  if (H.NB !== DATA.NB || H.NP !== DATA.NP) return;
  const at = 4 + n;
  DATA.faces = {};
  for (const [k, m] of Object.entries(H.d)) DATA.faces[k] = { idx: new Uint16Array(raw.buffer, at + m.at, m.n), d: new Int8Array(raw.buffer, at + m.at + m.n * 2, m.n * 3), scale: m.scale };
}
// closing the eyelids (data/life.bin): how far each body vertex moves. Optional: without it nobody blinks
export async function loadLife(buf) {
  if (!DATA || DATA.lid) return; const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = new DataView(raw.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
  const idx = new Uint16Array(raw.slice(4 + n, 4 + n + H.n * 2).buffer), d = new Int16Array(raw.slice(4 + n + H.n * 2, 4 + n + H.n * 8).buffer), lid = new Float32Array((DATA.NB + DATA.NP) * 3);
  for (let j = 0; j < H.n; j++) for (let c = 0; c < 3; c++) lid[idx[j] * 3 + c] = d[j * 3 + c] * H.s; DATA.lid = lid;
}
function applyFaces(P, fx) {
  const F = DATA.faces; if (!F || !fx) return P;
  for (const [k, v] of Object.entries(fx)) {
    const t = v && F[k + (v > 0 ? '+' : '-')]; if (!t) continue;
    const a = Math.min(1, Math.abs(v)) * t.scale * 0.65;   // full slider stays a believable face, even with all of them up
    for (let j = 0; j < t.idx.length; j++) { const i = t.idx[j] * 3; P[i] += t.d[j * 3] * a; P[i + 1] += t.d[j * 3 + 1] * a; P[i + 2] += t.d[j * 3 + 2] * a; }
  }
  return P;
}

// a body description in friendly units
export const neutralShape = () => ({ sex: 0.5, age: 30, muscle: 0.5, size: 0.5, height: 0.5, face: [0.34, 0.33, 0.33] });

function macro(sh) {
  const g = sh.sex, y = Math.max(10, Math.min(90, sh.age));
  const a = y < 25 ? (y - 1) / 48 : 0.5 + (y - 25) / 130;
  const v = { male: g, female: 1 - g };
  if (a < 0.5) { const young = Math.max(0, (a - 0.1875) * 3.2); v.young = young; v.child = Math.max(0, Math.min(1, 5.333 * a) - young); v.old = 0; }
  else { v.old = Math.max(0, a * 2 - 1); v.young = 1 - v.old; v.child = 0; }
  for (const [k, x] of [['muscle', sh.muscle], ['weight', sh.size]]) { const mx = Math.max(0, x * 2 - 1), mn = Math.max(0, 1 - x * 2); v['max' + k] = mx; v['min' + k] = mn; v['average' + k] = 1 - mx - mn; }
  v.maxheight = Math.max(0, sh.height * 2 - 1); v.minheight = Math.max(0, 1 - sh.height * 2);
  const f = sh.face, s = f[0] + f[1] + f[2] || 1;
  v.african = f[0] / s; v.asian = f[1] / s; v.caucasian = f[2] / s;
  return v;
}

// every vertex and landmark of a body shape, in metres (feet near y=0, facing +z)
export function shapePoints(sh) {
  const P = sh.body ? rawPoints(sh) : mixedPoints(sh);
  if (sh.sculpt || sh.body) applySculpt(P, sh);
  return applyFaces(P, sh.fx);
}
function mixedPoints(sh) {
  const D = DATA, even = [1 / 3, 1 / 3, 1 / 3], f = sh.face || even;
  if (Math.abs(f[0] - f[1]) < 1e-6 && Math.abs(f[1] - f[2]) < 1e-6) return rawPoints(sh);
  // the face mix changes the head only; the rest of the body keeps an even mix, so height and build stay put
  const head = rawPoints(sh), body = rawPoints({ ...sh, face: even }), w = D.headW;
  // keep the head the same size and on the same neck: only its features change
  const at = (P, n) => { const i = (D.NB + D.pointIndex[n]) * 3; return [P[i], P[i + 1], P[i + 2]]; };
  const nh = at(head, 'pivot:neck'), nb = at(body, 'pivot:neck'), k = (at(body, 'top')[1] - nb[1]) / (at(head, 'top')[1] - nh[1]);
  for (let i = 0; i < head.length; i += 3) for (let c = 0; c < 3; c++) head[i + c] = nb[c] + (head[i + c] - nh[c]) * k;
  for (let i = 0; i < w.length; i++) { const k = w[i]; if (k === 1) continue; for (let c = 0; c < 3; c++) head[i * 3 + c] = body[i * 3 + c] + (head[i * 3 + c] - body[i * 3 + c]) * k; }
  return head;
}
function rawPoints(sh) {
  const D = DATA, v = macro(sh), c = new Float64Array(D.K);
  D.targets.forEach((parts, t) => {
    let w = 1; for (const p of parts) { w *= v[p] ?? 0; if (!w) return; }
    const row = D.coef[t]; for (let k = 0; k < D.K; k++) c[k] += w * row[k];
  });
  const out = Float32Array.from(D.base), N = out.length, bs = D.H.basisScale;
  for (let k = 0; k < D.K; k++) {
    const ck = c[k] * bs[k]; if (Math.abs(ck) < 1e-7) continue;
    const b = D.basis[k]; for (let i = 0; i < N; i++) out[i] += ck * b[i];
  }
  // detail sliders: bicep, legs, chest, buttocks (-1 smaller .. +1 bigger)
  for (const [k, v] of Object.entries(sh.detail || {})) {
    if (!v) continue;
    const t = D.details[k + (v > 0 ? '+' : '-')]; if (!t) continue;
    const a = Math.abs(v) * t.scale * (v > 0 ? k === 'butt' ? 1 + 1.5 * v * v + 1.9 * v : k === 'chest' ? 1 + 1.1 * v * v : 1 : 1);     // the top half of this slider opens up
    for (let j = 0; j < t.idx.length; j++) { const i = t.idx[j] * 3; out[i] += t.d[j * 3] * a; out[i + 1] += t.d[j * 3 + 1] * a; out[i + 2] += t.d[j * 3 + 2] * a; }
  }
  return out;
}
export const point = (P, name, o = new THREE.Vector3()) => { const i = (DATA.NB + DATA.pointIndex[name]) * 3; return o.set(P[i], P[i + 1], P[i + 2]); };
export const pivot = (P, bone, o) => point(P, 'pivot:' + bone, o);

// smooth vertex normals over body vertices
export function bodyNormals(P, out = new Float32Array(DATA.NB * 3)) {
  const t = DATA.btri; out.fill(0);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { out[k] += nx; out[k + 1] += ny; out[k + 2] += nz; }
  }
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
  return out;
}

/* ---------- where each vertex is on the body (measured once, on a neutral body) ---------- */
// chain: 0 trunk, 1 head/neck, 2 arm L, 3 arm R, 4 leg L, 5 leg R
// s: metres along the limb from shoulder or hip joint; ang: angle round the limb (0 = front)
function features(D, P) {
  const NB = D.NB, chain = new Uint8Array(NB), s = new Float32Array(NB), ang = new Float32Array(NB), part = new Uint8Array(NB), gw = new Float32Array(NB * 6);
  const B = D.boneIndex, groupOf = new Uint8Array(D.bones.length);
  D.bones.forEach((b, i) => {
    const n = b.name, side = n.endsWith('.R') ? 1 : 0;
    groupOf[i] = /^(neck|head)/.test(n) ? 1 : /^(upperarm|forearm|hand|finger)/.test(n) ? 2 + side : /^(thigh|shin|foot|toes)/.test(n) ? 4 + side : 0;
  });
  const V = (n) => pivot(P, n, new THREE.Vector3());
  const chains = {
    2: [V('upperarm.L'), V('forearm.L'), V('hand.L'), point(P, 'tip2.L', new THREE.Vector3())],
    3: [V('upperarm.R'), V('forearm.R'), V('hand.R'), point(P, 'tip2.R', new THREE.Vector3())],
    4: [V('thigh.L'), V('shin.L'), V('foot.L'), V('toes.L'), point(P, 'toetip.L', new THREE.Vector3())],
    5: [V('thigh.R'), V('shin.R'), V('foot.R'), V('toes.R'), point(P, 'toetip.R', new THREE.Vector3())]
  };
  const marks = {};
  for (const [c, pts] of Object.entries(chains)) { let acc = 0; marks[c] = [0]; for (let i = 1; i < pts.length; i++) { acc += pts[i].distanceTo(pts[i - 1]); marks[c].push(acc); } }
  const p = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i < NB; i++) {
    const g = new Float32Array(6);
    for (let k = 0; k < 4; k++) g[groupOf[D.skinI[i * 4 + k]]] += D.skinW[i * 4 + k];
    let best = 0; for (let k = 1; k < 6; k++) if (g[k] > g[best]) best = k;
    gw.set(g, i * 6);
    chain[i] = best; part[i] = D.skinI[i * 4];
    p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    const pts = chains[best];
    if (!pts) continue;
    let bd = 1e9, bs = 0, seg = 0, bt = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      d.subVectors(pts[k + 1], pts[k]); const L = d.length(); d.divideScalar(L);
      const t = Math.max(0, Math.min(L, r.subVectors(p, pts[k]).dot(d)));
      const dist = r.subVectors(p, pts[k]).addScaledVector(d, -t).length();
      if (dist < bd) { bd = dist; bs = marks[best][k] + t; seg = k; bt = t; }
    }
    s[i] = bs;
    d.subVectors(pts[seg + 1], pts[seg]).normalize();
    fwd.set(0, 0, 1).addScaledVector(d, -d.z).normalize();
    side.crossVectors(d, fwd);
    r.subVectors(p, pts[seg]).addScaledVector(d, -bt);
    ang[i] = Math.atan2(r.dot(side) * (best % 2 ? -1 : 1), r.dot(fwd));       // mirrored so + is always outward
  }
  const lm = (n) => point(P, n, new THREE.Vector3());
  const L = {
    marks, eyeL: lm('eye.L'), eyeR: lm('eye.R'), top: lm('top'), jaw: lm('jaw'), hips: V('hips'), chest: V('chest'), neck: V('neck'), head: V('head'),
    spine3: V('spine3'), spine2: V('spine2'), spine1: V('spine1'), shoulderL: V('upperarm.L'), knee: V('shin.L')
  };
  const eyeY = (L.eyeL.y + L.eyeR.y) / 2;
  // mouth: along the middle line of the face, the upper lip is the most forward point below the nose and the lips meet in the dip below it
  const prof = new Map();
  for (let i = 0; i < NB; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) < 0.004 && chain[i] === 1 && z > 0.05) { const k = Math.round(y * 400); prof.set(k, Math.max(prof.get(k) ?? -1, z)); } }
  const scan = (y0, y1, best) => { let by = y0, bz = best > 0 ? -1 : 9; for (const [k, z] of prof) { const y = k / 400; if (y >= y0 && y <= y1 && (best > 0 ? z > bz : z < bz)) { bz = z; by = y; } } return [by, bz]; };
  const [uy] = scan(eyeY - 0.072, eyeY - 0.05, 1), [ly, lz] = scan(uy - 0.016, uy - 0.004, -1);
  L.mouth = new THREE.Vector3(0, ly, lz);
  let noseZ = -1, noseY = 0;
  for (let i = 0; i < NB; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) < 0.004 && y < eyeY && y > eyeY - 0.06 && z > noseZ) { noseZ = z; noseY = y; } }
  L.nose = new THREE.Vector3(0, noseY, noseZ);
  // head centre for hair: between the ears, behind the eyes
  L.skull = new THREE.Vector3(0, eyeY + 0.025, (L.eyeL.z + L.eyeR.z) / 2 - 0.075);
  return { chain, s, ang, part, gw, L };
}
