// Backpacks sized by what is in them, the straps that hold them on, and trekking poles.
import * as THREE from 'three';
import { people } from './body.js';
import { canvasTex, detail } from './paint.js';
import { atmo } from '../sky.js';

// what the pack looks like, from the hike's gear list (or a made-up one for other hikers)
// gear: { kind, liters, pad, poles, bottles, can, uke, chair, rope }
export function packFromGear(S, G) {
  if (!S?.gear) return { kind: 'frame', liters: 50, pad: 'foam', poles: 'alu', bottles: 2 };
  const has = (id) => G.has(S, id), v = (id) => S.gear[id]?.v;
  if (!has('backpack')) return { kind: 'none', poles: has('poles') ? v('poles') : null, hip: true, pouch: has('phone') || has('aid') || has('map') };
  const lb = G.totals(S).lb, n = G.totals(S).n;
  const kind = v('backpack');
  // volume follows bulk: the base weight, a few days of food and the number of things carried
  let liters = 18 + lb * 1.25 + n * 0.9;
  liters = Math.max(kind === 'frameless' ? 26 : 34, Math.min(kind === 'hauler' ? 95 : kind === 'frameless' ? 46 : 72, liters + (kind === 'hauler' ? 14 : 0)));
  return {
    kind, liters, pad: has('pad') ? v('pad') : null, poles: has('poles') ? v('poles') : null, bottles: Math.min(2, Math.round(S.waterCap || 2)),
    can: has('bear') && v('bear') === 'can', uke: has('luxury') && v('luxury') === 'uke', chair: has('luxury') && v('luxury') === 'chair', tent: has('shelter'), rope: kind === 'hauler'
  };
}

/* ---------- straps: ribbons laid along the body's surface, bending with it ---------- */
// probes find the body surface on the neutral body; the ribbon then follows this body's vertices
function probe(D) {
  const P = D.neutral, F = D.feat, cell = 0.012, grid = new Map();
  for (let i = 0; i < D.NB; i++) { if (F.chain[i] > 1) continue; const k = Math.round(P[i * 3] / cell) + ',' + Math.round(P[i * 3 + 1] / cell); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  // the body vertex furthest out along dir among those near (x, y)
  return (x, y, sign) => {
    let best = -1, bz = -9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const i of grid.get((Math.round(x / cell) + dx) + ',' + (Math.round(y / cell) + dy)) || []) { const z = P[i * 3 + 2] * sign; if (z > bz) { bz = z; best = i; } }
    return best;
  };
}
// shoulder top: the highest vertex near (x, z)
function probeTop(D) {
  const P = D.neutral, F = D.feat;
  return (x, z) => { let best = -1, by = -9; for (let i = 0; i < D.NB; i++) { if (F.chain[i] > 1) continue; if (Math.abs(P[i * 3] - x) < 0.012 && Math.abs(P[i * 3 + 2] - z) < 0.012 && P[i * 3 + 1] > by && P[i * 3 + 1] < 0.62) { by = P[i * 3 + 1]; best = i; } } return best; };
}
function ribbon(D, P, N, ids, width, thick, lift, out) {
  // smooth the chain of surface points, then sweep a flat strap along it
  const n = ids.length, pts = [], nor = [];
  for (const i of ids) { pts.push(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); nor.push(new THREE.Vector3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2])); }
  for (let it = 0; it < 4; it++) for (let k = 1; k < n - 1; k++) { pts[k].lerp(pts[k - 1].clone().add(pts[k + 1]).multiplyScalar(0.5), 0.5); nor[k].lerp(nor[k - 1].clone().add(nor[k + 1]).multiplyScalar(0.5), 0.5).normalize(); }
  // lift off the skin first (over the clothes), then pull tight, so the strap spans from the bust straight down to the ribs
  for (let k = 0; k < n; k++) pts[k].addScaledVector(nor[k], lift(k / (n - 1)));
  // a strap is pulled tight: it spans hollows (between and under breasts, above the collarbone) instead of following them in
  const mid = new THREE.Vector3();
  for (let it = 0; it < 120; it++) for (let k = 1; k < n - 1; k++) {
    mid.addVectors(pts[k - 1], pts[k + 1]).multiplyScalar(0.5);
    if (mid.clone().sub(pts[k]).dot(nor[k]) > 0) pts[k].copy(mid);
  }
  const base = out.pos.length / 3, t = new THREE.Vector3(), side = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    t.subVectors(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)]).normalize();
    side.crossVectors(t, nor[k]).normalize();
    const w = (typeof width === 'function' ? width(k / (n - 1)) : width) / 2, c = pts[k].clone();
    for (const [sw, sn] of [[-1, 0], [1, 0], [1, -1], [-1, -1]]) { const p = c.clone().addScaledVector(side, sw * w).addScaledVector(nor[k], sn * thick); out.pos.push(p.x, p.y, p.z); out.uv.push((sw + 1) / 2, k / (n - 1) * 6); out.b.push(ids[k]); }
  }
  for (let k = 0; k < n - 1; k++) for (let e = 0; e < 4; e++) { const a = base + k * 4 + e, b = base + k * 4 + (e + 1) % 4, c = a + 4, d = b + 4; out.idx.push(a, c, b, b, c, d); }
}
export function buildStraps(D, P, N, M, spec, top, bust = 0) {
  if (!spec || spec.kind === 'none') return null;
  const pr = probe(D), pt = probeTop(D), L = M.L, out = { pos: [], uv: [], idx: [], b: [] };
  const pad = spec.kind === 'frame' || spec.kind === 'hauler', jacket = top === 'shell' || top === 'fleece' ? 0.032 : top === 'hoody' ? 0.016 : 0.011;
  const yTop = M.neckY - 0.055, yS = M.chestY + 0.035, yHip = L.hips.y + 0.055, kid = 1;
  for (const s of [1, -1]) {
    const ids = [], xc = (y) => s * (0.07 + Math.max(0, yTop - y) * 0.22);
    // down the back from the top of the pack, over the shoulder, down the chest and out under the arm
    for (let y = M.chestY + 0.05; y <= yTop; y += 0.012) ids.push(pr(s * 0.07, y, -1));
    for (let z = -0.04; z <= 0.06; z += 0.01) { const i = pt(s * 0.072, z); if (i >= 0) ids.push(i); }
    for (let y = yTop; y >= M.chestY - 0.09; y -= 0.012) ids.push(pr(xc(y), y, 1));
    for (let k = 1; k <= 5; k++) ids.push(pr(xc(M.chestY - 0.09) + s * k * 0.014, M.chestY - 0.09 - k * 0.012, 1));
    ribbon(D, P, N, ids.filter((i, k) => i >= 0 && ids.indexOf(i) === k), pad ? (u) => 0.05 - Math.abs(u - 0.45) * 0.03 : 0.04, pad ? 0.012 : 0.007, (u) => jacket + 0.014 + bust * Math.min(1, Math.max(0, (u - 0.42) / 0.16), Math.max(0, (0.9 - u) / 0.14)), out);   // over the bust only; below it the strap comes back in
  }
  // sternum strap
  const st = []; for (let x = -0.08; x <= 0.08; x += 0.01) st.push(pr(x, yS, 1));
  ribbon(D, P, N, st.filter((i) => i >= 0), 0.016, 0.004, () => jacket + 0.026 + bust, out);
  // hip belt: padded wings round the sides, thin webbing and a buckle at the front
  const hb = []; for (let a = -1.9; a <= 1.9; a += 0.08) { const x = Math.sin(a) * 0.16, i = pr(x, yHip, Math.cos(a) > 0 ? 1 : -1); hb.push(i); }
  ribbon(D, P, N, hb.filter((i, k) => i >= 0 && hb.indexOf(i) === k), (u) => pad ? 0.025 + 0.06 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.35) : 0.025, pad ? 0.012 : 0.004, () => jacket + 0.01, out);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2)); g.setIndex(out.idx); g.computeVertexNormals();
  const si = new Uint16Array(out.b.length * 4), sw = new Float32Array(out.b.length * 4);
  out.b.forEach((b, k) => { for (let j = 0; j < 4; j++) { si[k * 4 + j] = D.skinI[b * 4 + j]; sw[k * 4 + j] = D.skinW[b * 4 + j] / 255; } });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

/* ---------- the pack ---------- */
export function packLayout(spec, P, piv) {
  const D = people(), F = D.feat, k = Math.max(0.72, Math.min(1.12, (piv.neck.y - piv.hips.y) / 0.54));
  // the back's surface between the hips and the shoulder blades
  let back = 9;
  for (let i = 0; i < D.NB; i++) { if (F.chain[i] !== 0) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) < 0.06 && y > piv.hips.y + 0.05 && y < piv.chest.y + 0.05) back = Math.min(back, z); }
  const L = spec.liters || 40, kind = spec.kind;
  const h = (0.3 + L * 0.0052) * k, w = (0.25 + L * 0.0016) * k, d = (0.11 + L * 0.0026) * k;
  const front = back - 0.03, bottom = piv.hips.y + 0.02 * k;
  return { k, w, h, d, front, bottom, kind, box: { min: new THREE.Vector3(-w / 2 - 0.04, bottom - 0.05, front - d - 0.06), max: new THREE.Vector3(w / 2 + 0.04, bottom + h + (kind === 'frameless' ? 0.04 : 0.06), front + 0.01) } };
}
const packMats = new Map();
function packMat(col, acc, kind) {
  const key = col + acc + kind; if (packMats.has(key)) return packMats.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  g.fillStyle = acc; g.fillRect(0, 216, 256, 40);                                 // tough bottom panel
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2;
  for (const u of [32, 96, 160, 224]) { g.beginPath(); g.moveTo(u, 0); g.lineTo(u, 256); g.stroke(); }
  g.beginPath(); g.moveTo(0, 214); g.lineTo(256, 214); g.stroke();
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  if (kind === 'frameless') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let i = 0; i < 256; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }
  g.fillStyle = 'rgba(240,236,224,.8)'; g.fillRect(118, 40, 20, 8);              // a small logo patch
  // no ripstop normal map and a high roughness: a fine normal map under the hard sun sparkled and shimmered on the moving pack
  const m = atmo(new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.92, envMapIntensity: 0.5 }), 'pack');
  packMats.set(key, m); return m;
}
const plain = new Map();
const flat = (color, rough = 0.8, metal = 0) => { const k = color + ':' + rough + ':' + metal; if (!plain.has(k)) plain.set(k, atmo(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), 'gear')); return plain.get(k); };
let meshMat = null;
function netMat(color) {
  // opaque: a dark base with the mesh lines drawn on it. (It used to be see-through alpha-tested thin lines, which aliased and flickered light/dark on every step.)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#2a3033'; g.fillRect(0, 0, 64, 64);
  g.globalAlpha = 0.35; g.strokeStyle = color; g.lineWidth = 3.2; for (let i = -64; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 6);
  return atmo(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 }), 'net');
}

// a soft, slightly bulging bag: rings of rounded rectangles stacked up the back
function bagGeo(w, h, d, front, bottom, o = {}) {
  const R = 16, S = 32, pos = [], uv = [], idx = [];
  const ring = (t) => {
    const a = w / 2 * (0.88 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - (o.taper || 0) * t);
    const b = d / 2 * (0.72 + 0.28 * Math.sin(Math.PI * Math.pow(t, 0.75))) * (t > 0.92 ? 1 - (t - 0.92) * 4 : 1);
    return [a, b];
  };
  for (let j = 0; j <= R; j++) {
    const t = j / R, y = bottom + t * h, [a, b] = ring(t), cz = front - b;
    for (let i = 0; i <= S; i++) {
      const th = i / S * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      const ex = 0.35;                                                           // squarer than an ellipse
      const x = a * Math.sign(cs) * Math.pow(Math.abs(cs), ex), z = cz + b * Math.sign(sn) * Math.pow(Math.abs(sn), ex) * (sn > 0 ? 0.92 : 1);
      pos.push(x, y, z); uv.push(i / S, t * 0.84 + 0.16 * (j === 0 ? 0 : 1) * 0 + (1 - t) * 0.16);
    }
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i; idx.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); }
  // caps
  for (const [j, up] of [[0, false], [R, true]]) {
    const c = pos.length / 3, t = j / R, [, b] = ring(t);
    pos.push(0, bottom + t * h + (up ? 0.01 : -0.005), front - b); uv.push(0.5, up ? 0 : 1);
    for (let i = 0; i < S; i++) { const a = j * (S + 1) + i; if (up) idx.push(a, a + 1, c); else idx.push(a + 1, a, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const cyl = (r, l, seg = 14, r2 = r) => new THREE.CylinderGeometry(r2, r, l, seg);
const PACK_COLORS = { frame: ['#2b3a52', '#1c2230'], frameless: ['#d9d9d2', '#3a3d40'], hauler: ['#25324a', '#20242a'], thrift: ['#8a3b2e', '#3b302a'] };

export function buildPack(spec, lay, origin) {
  const g = new THREE.Group(); g.name = 'pack';
  if (!spec || spec.kind === 'none') return g;
  const { w, h, d, front, bottom, k } = lay, kind = spec.kind;
  const [c0, c1] = PACK_COLORS[kind] || PACK_COLORS.frame, col = spec.color || c0, acc = spec.accent || c1;
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = false; for (const mm of [].concat(m)) if (mm.side !== THREE.DoubleSide) mm.shadowSide = THREE.BackSide; g.add(o); return o; };
  const M = packMat(col, acc, kind), dark = flat(acc, 0.9), webbing = flat('#1d1f22', 0.95);
  add(bagGeo(w, h, d, front, bottom, { taper: kind === 'frameless' ? 0.05 : 0.08 }), M, 0, 0, 0);
  const top = bottom + h, cz = front - d / 2;
  if (kind === 'frameless') {
    // roll-top closure
    add(new THREE.CapsuleGeometry(0.03 * k, w * 0.72, 4, 12), M, 0, top - 0.005, cz + 0.01, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.02, 0.07, 0.006), webbing, -w * 0.38, top - 0.03, cz - d * 0.48, 0.1);
    add(new THREE.BoxGeometry(0.02, 0.07, 0.006), webbing, w * 0.38, top - 0.03, cz - d * 0.48, 0.1);
  } else {
    // floating lid over the top
    const lid = add(new THREE.SphereGeometry(1, 24, 12), M, 0, top - 0.005, cz - 0.02, 0.12);
    lid.scale.set(w * 0.47, 0.045 * k, d * 0.52);
    add(new THREE.BoxGeometry(w * 0.6, 0.012, 0.012), webbing, 0, top - 0.03, cz - d * 0.55);
  }
  // stretchy front pocket
  if (!meshMat) meshMat = new Map();
  const nk = acc + kind; if (!meshMat.has(nk)) meshMat.set(nk, netMat(kind === 'frameless' ? '#3a3d40' : '#5a6068'));
  const pocket = add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), meshMat.get(nk), 0, bottom + h * 0.36, front - d * 0.86);
  pocket.scale.set(w * 0.44, 0.05 * k, h * 0.3); pocket.rotation.x = -Math.PI / 2;
  // compression straps and a haul loop
  for (const y of [bottom + h * 0.3, bottom + h * 0.68]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.008, 0.02, d * 0.85), webbing, s * (w * 0.5 + 0.002), y, cz);
  add(new THREE.TorusGeometry(0.02, 0.004, 6, 12, Math.PI), webbing, 0, top + 0.01, front - 0.02);
  // side pockets with water bottles
  for (let i = 0; i < (spec.bottles ?? 2); i++) {
    const s = i ? -1 : 1, x = s * (w * 0.5 + 0.028 * k);
    add(cyl(0.034 * k, 0.12 * k, 16), meshMat.get(nk), x, bottom + 0.07 * k, cz + 0.01);
    add(cyl(0.032 * k, 0.21 * k, 16), flat('#a9d2e8', 0.15, 0), x, bottom + 0.12 * k, cz + 0.01).material.transparent = false;
    add(cyl(0.015 * k, 0.03 * k, 10), flat('#2d6fb8', 0.4), x, bottom + 0.24 * k, cz + 0.01);
  }
  // foam pad rolled under the pack, or across the top of a hauler
  if (spec.pad === 'foam') {
    const pad = add(cyl(0.065 * k, w + 0.1, 20), flat(kind === 'frameless' ? '#4a6f8a' : '#5d6064', 0.95), 0, bottom - 0.06 * k, cz + 0.005, 0, 0, Math.PI / 2);
    if (kind === 'hauler') { pad.position.set(0, top - 0.02, cz - 0.01); const pad2 = pad.clone(); pad2.position.y = bottom - 0.065; g.add(pad2); }
    for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.068 * k, 0.006, 6, 18), webbing, s * w * 0.3, pad.position.y, pad.position.z, 0, Math.PI / 2);
  } else if (spec.tent) {
    add(new THREE.CapsuleGeometry(0.055 * k, w * 0.75, 4, 14), flat('#3b4a3c', 0.85), 0, bottom - 0.05 * k, cz, 0, 0, Math.PI / 2);
  }
  if (spec.can) add(cyl(0.11 * k, 0.21 * k, 22), flat('#202326', 0.4), 0, top + 0.09 * k, cz - 0.01);
  if (spec.rope) { const r = add(new THREE.TorusGeometry(0.075 * k, 0.012, 8, 28), flat('#c9b48a', 0.9), 0, bottom + h * 0.55, front - d - 0.012); r.scale.set(1, 1.3, 1); add(new THREE.TorusGeometry(0.02, 0.004, 6, 14), flat('#c89b3c', 0.3, 0.8), w * 0.35, bottom + h * 0.8, front - d * 0.8, 0, 1.2); }
  if (spec.uke) {
    const u = new THREE.Group(); u.position.set(-w * 0.5 - 0.05, bottom + h * 0.45, cz - 0.02); u.rotation.set(0.05, 0, 0.12); g.add(u);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), flat('#a66d3a', 0.5)); body.scale.set(0.022, 0.11, 0.08); u.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.03), flat('#5a3b22', 0.6)); neck.position.y = 0.19; u.add(neck);
  }
  if (spec.chair) add(cyl(0.04 * k, 0.36 * k, 14), flat('#2f5f8f', 0.8), w * 0.5 + 0.04, bottom + h * 0.5, cz - 0.02);
  // frame stays and load lifters reach above the shoulders on big packs
  if (kind === 'hauler' || kind === 'frame') for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.012, 0.09), webbing, s * 0.08 * k, top - 0.07, front - 0.02, -0.6);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.copy(origin).negate();
  return g;
}

/* ---------- no pack: a hip belt with a water bottle holster and a small pouch ---------- */
export function buildHipKit(spec, piv) {
  const g = new THREE.Group(); g.name = 'hipkit';
  const side = Math.sign(piv['thigh.R']?.x || 1) || 1, y = piv.hips.y + 0.08, px = Math.abs(piv['thigh.L']?.x || 0.09);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.13 + px * 0.5, 0.012, 6, 28), flat('#23262a', 0.85)); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.78, 1); belt.position.set(0, y, 0); g.add(belt);
  const hold = new THREE.Group(); hold.position.set(side * (0.17 + px * 0.5), y - 0.07, -0.015); g.add(hold);
  const bot = new THREE.Mesh(cyl(0.033, 0.2, 14), flat('#3f8fc4', 0.35)); hold.add(bot);
  const cap = new THREE.Mesh(cyl(0.018, 0.04, 10), flat('#1f2124', 0.5)); cap.position.y = 0.12; hold.add(cap);
  const sleeve = new THREE.Mesh(cyl(0.039, 0.09, 14), flat('#23262a', 0.85)); sleeve.position.y = -0.04; hold.add(sleeve);
  if (spec.pouch) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), flat('#2f3338', 0.8)); p.position.set(0, y - 0.04, -0.125 - px * 0.2); g.add(p); const z = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.008, 0.062), flat('#c8462f', 0.6)); z.position.set(0, y - 0.0, -0.125 - px * 0.2); g.add(z); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.copy(piv.hips).negate();
  return g;
}

/* ---------- trekking poles ---------- */
export function buildPoles(kind, look) {
  if (!kind) return null;
  const k = Math.max(0.7, Math.min(1.1, (look.height ?? 0.5) * 0.25 + 0.88 - (look.age < 16 ? 0.22 : 0)));
  const len = 1.12 * k, out = [];
  for (let s = 0; s < 2; s++) {
    const g = new THREE.Group(); g.name = 'pole';
    const add = (geo, m, y, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.rotation.y = ry; o.castShadow = true; g.add(o); return o; };
    if (kind === 'stick') {
      const geo = cyl(0.016, len + 0.12, 9, 0.022); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 9) * 0.006); p.setZ(i, p.getZ(i) + Math.cos(y * 7) * 0.005); }
      geo.computeVertexNormals(); add(geo, flat('#6b4f35', 0.95), -len / 2 + 0.06);
    } else {
      const shaft = kind === 'carbon' ? flat('#202224', 0.35) : flat('#9da3a8', 0.3, 0.7);
      add(cyl(0.017, 0.13, 14, 0.019), flat(s ? '#8b6a46' : '#8b6a46', 0.9), -0.02);       // cork grip
      add(cyl(0.02, 0.012, 14), flat('#1f2124', 0.5), 0.05);
      add(cyl(0.0095, len * 0.55, 10), shaft, -0.08 - len * 0.27);
      add(cyl(0.012, 0.025, 10), flat('#c8462f', 0.5), -0.08 - len * 0.55);
      add(cyl(0.0075, len * 0.42, 10), shaft, -0.08 - len * 0.76);
      add(cyl(0.025, 0.006, 12), flat('#1f2124', 0.7), -len + 0.06);
      add(cyl(0.0035, 0.035, 8, 0.0075), flat('#3a3c3f', 0.3, 0.9), -len + 0.005);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 5, 16, Math.PI * 1.3), flat('#202225', 0.9)); strap.position.set(0, 0.02, 0.0); strap.rotation.set(0, Math.PI / 2, 2.4); g.add(strap);
    }
    out.push(g);
  }
  return { meshes: out, len };
}
