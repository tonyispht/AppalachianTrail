// Backpacks sized by what is in them, the straps that hold them on, and trekking poles.
import * as THREE from 'three';
import { still } from './still.js';
import { people } from './body.js';
import { canvasTex, detail } from './paint.js';
import { atmo, clothFx } from '../sky.js';

// what the pack looks like, from the hike's gear list (or a made-up one for other hikers)
// gear: { kind, liters, pad, poles, bottles, can, uke, chair, rope }
export function packFromGear(S, G) {
  if (!S?.gear) return { kind: 'frame', liters: 50, pad: 'foam', poles: 'alu', bottles: 2 };
  const has = (id) => G.has(S, id), v = (id) => S.gear[id]?.v;
  if (!has('backpack')) return { kind: 'none', poles: has('poles') ? v('poles') : null, hip: true, pouch: has('phone') || has('aid') || has('map') };
  const lb = G.totals(S).lb, n = G.totals(S).n;
  const pick = G.PICKS?.[v('backpack')], kind = pick ? pick.as : v('backpack');
  // volume follows bulk: the base weight, a few days of food and the number of things carried
  let liters = 18 + lb * 1.25 + n * 0.9;
  if (pick) liters = Math.max(34, Math.min(pick.size, liters)); else liters = Math.max(kind === 'frameless' ? 26 : 34, Math.min(kind === 'hauler' ? 95 : kind === 'frameless' ? 46 : 72, liters + (kind === 'hauler' ? 14 : 0)));
  return {
    kind, ...(pick ? { color: pick.color } : {}), liters, pad: has('pad') ? v('pad') : null, poles: has('poles') ? v('poles') : null, bottles: Math.min(2, Math.round(S.waterCap || 2)),
    can: has('bear') && v('bear') === 'can', uke: has('uke'), chair: has('luxury') && v('luxury') === 'chair', tent: has('shelter'), rope: kind === 'hauler'
  };
}

// what the hiker chose in the creator (look.pack), laid over what the gear list says. Looks only: weight and room stay with the gear.
const BASE = { framed: 'frame', rolltop: 'frameless', hauler: 'hauler', external: 'frame', rucksack: 'thrift', daypack: 'thrift', drybag: 'frameless' };
export function dressPack(spec, c) {
  if (!spec || spec.kind === 'none' || !c) return spec;
  const o = { ...spec }; for (const k of ['color', 'accent', 'strap', 'net', 'roll', 'bottle', 'pat', 'pat2']) if (c[k]) o[k] = c[k];
  if (BASE[c.model]) { o.kind = BASE[c.model]; o.model = c.model; o.liters = c.model === 'daypack' ? 20 : c.model === 'hauler' ? Math.max(62, o.liters || 0) : o.liters || 45; if (c.model === 'daypack') { o.pad = null; o.tent = false; o.can = false; } if (c.model === 'rucksack' && !o.strap) o.strap = '#5a3a22'; }
  o.big = Math.min(1.25, Math.max(0.75, +c.size || 1));
  return o;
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
export function buildStraps(D, P, N, M, spec, top, bust = 0, cloth = null) {
  if (!spec || spec.kind === 'none') return null;
  const pr = probe(D), pt = probeTop(D), L = M.L, out = { pos: [], uv: [], idx: [], b: [] };
  const pad = spec.kind === 'frame' || spec.kind === 'hauler', jacket = cloth ? 0.0145 : top === 'shell' || top === 'fleece' ? 0.032 : top === 'hoody' ? 0.016 : 0.011;
  const N0 = N;
  if (cloth) {                                                        // straps and belt lie on the clothes themselves
    const S = P.slice(), under = top === 'shell' || top === 'fleece' ? 0.016 : 0.009; bust = 0;
    for (let i = 0; i < D.NB; i++) for (let c = 0; c < 3; c++) S[i * 3 + c] = cloth.inside[i] ? cloth.Q[i * 3 + c] : P[i * 3 + c] + N[i * 3 + c] * under;
    P = S;
    if (cloth.soft) {                                                 // on a sculpted chest: webbing spans the hollows and lies flat, whatever the skin under it does
      const F = D.neutral, on = (i) => F[i * 3 + 1] > M.chestY - 0.16 && F[i * 3 + 1] < yT0 && Math.abs(F[i * 3]) < 0.17 && F[i * 3 + 2] > -0.02, yT0 = M.neckY; N = N.slice(); const Q0 = S.slice();
      for (let r = 0; r < 24; r++) { const a = N.slice(), b = S.slice(); for (let i = 0; i < D.NB; i++) if (on(i)) { let n = 0; const u = [0, 0, 0], w = [0, 0, 0]; for (let k = D.adjStart[i]; k < D.adjStart[i + 1]; k++) { const j = D.adj[k]; n++; for (let c = 0; c < 3; c++) { u[c] += a[j * 3 + c]; w[c] += b[j * 3 + c]; } } const l = Math.hypot(...u) || 1; for (let c = 0; c < 3; c++) { N[i * 3 + c] = u[c] / l; S[i * 3 + c] = b[i * 3 + c] * 0.5 + w[c] / n * 0.5; } } }
      for (let i = 0; i < D.NB; i++) if (on(i)) { const d = (S[i * 3] - Q0[i * 3]) * N[i * 3] + (S[i * 3 + 1] - Q0[i * 3 + 1]) * N[i * 3 + 1] + (S[i * 3 + 2] - Q0[i * 3 + 2]) * N[i * 3 + 2]; if (d < 0) for (let c = 0; c < 3; c++) S[i * 3 + c] -= N[i * 3 + c] * d; }
    }
  }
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
  let hb = [];
  if (cloth) {                                                        // the outermost point of the clothes in every direction round the hips
    const ring = [], NP = D.neutral; let cz = 0;
    for (let i = 0; i < D.NB; i++) if (D.feat.chain[i] === 0 && Math.abs(NP[i * 3 + 1] - yHip) < 0.014) { ring.push(i); cz += P[i * 3 + 2]; } cz /= ring.length || 1;
    let my = 0; for (const i of ring) my += P[i * 3 + 1]; my /= ring.length || 1;
    for (let a = -2.3; a <= 2.3; a += 0.11) { let best = -1, br = 0; for (const i of ring) { const d = Math.abs(Math.atan2(P[i * 3], P[i * 3 + 2] - cz) - a), r = Math.hypot(P[i * 3], P[i * 3 + 2] - cz); if (d < 0.1 && r > br) { br = r; best = i; } } if (best >= 0 && !hb.includes(best)) { hb.push(best); P[best * 3 + 1] = my; const r = Math.hypot(P[best * 3], P[best * 3 + 2] - cz); N = N === N0 ? N0.slice() : N; N[best * 3] = P[best * 3] / r; N[best * 3 + 1] = 0; N[best * 3 + 2] = (P[best * 3 + 2] - cz) / r; } }
  } else for (let a = -1.9; a <= 1.9; a += 0.08) { const x = Math.sin(a) * 0.16, i = pr(x, yHip, Math.cos(a) > 0 ? 1 : -1); hb.push(i); }
  ribbon(D, P, N, hb.filter((i, k) => i >= 0 && hb.indexOf(i) === k), (u) => pad ? 0.025 + 0.06 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.35) : 0.025, pad ? 0.012 : 0.004, () => jacket + (cloth ? pad ? 0.018 : 0.008 : 0.01), out);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2)); g.setIndex(out.idx); g.computeVertexNormals();
  const si = new Uint16Array(out.b.length * 4), sw = new Float32Array(out.b.length * 4);
  out.b.forEach((b, k) => { for (let j = 0; j < 4; j++) { si[k * 4 + j] = D.skinI[b * 4 + j]; sw[k * 4 + j] = D.skinW[b * 4 + j] / 255; } });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

/* ---------- the pack ---------- */
export function packSize(spec, k = 1) { const L = spec.liters || 40, q = k * (spec.big || 1); return { h: (0.3 + L * 0.0052) * q, w: (0.25 + L * 0.0016) * (0.5 * k + 0.5 * q), d: (0.11 + L * 0.0026) * q }; }
export function packLayout(spec, P, piv) {
  const D = people(), F = D.feat, k = Math.max(0.72, Math.min(1.12, (piv.neck.y - piv.hips.y) / 0.54));
  // the back's surface between the hips and the shoulder blades
  let back = 9, low = 9;
  for (let i = 0; i < D.NB; i++) { if (F.chain[i] !== 0) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) > 0.09) continue; if (y > piv.hips.y + 0.17 * k && y < piv.chest.y + 0.05) back = Math.min(back, z); else if (y > piv.hips.y + 0.06 * k && y <= piv.hips.y + 0.17 * k) low = Math.min(low, z); }
  const kind = spec.kind, { w, h, d } = packSize(spec, k);
  const front = back - 0.006, bottom = piv.hips.y + 0.05 * k, tilt = Math.min(0.2, Math.max(0, Math.atan((back - low) / (0.26 * k))));   // snug on the upper back, leaning out over the hips
  return { k, w, h, d, tilt, front, bottom, kind, box: { min: new THREE.Vector3(-w / 2 - 0.04, bottom - 0.05, front - d - 0.06), max: new THREE.Vector3(w / 2 + 0.04, bottom + h + (kind === 'frameless' ? 0.04 : 0.06), front + 0.01) } };
}
const packMats = new Map();
// patterns are large and soft: fine, hard detail shimmers on a moving pack
function fabric(g, pat, c2) {
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, W = 256;
  const wrap = (x, y, r, fn) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < W + r) fn(x + dx, y + dy); };
  g.save(); g.fillStyle = g.strokeStyle = c2;
  if (pat === 'camo') for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, a = R() * 3, q = 14 + R() * 20, b = [R(), R(), R()]; g.globalAlpha = [0.85, 0.5, 0.7][i % 3]; g.fillStyle = i % 3 === 2 ? '#1c1f1a' : c2; wrap(x, y, 60, (X, Y) => { g.beginPath(); for (let j = 0; j < 3; j++) g.ellipse(X + Math.cos(a + j * 2) * q * 0.7, Y + Math.sin(a + j * 2) * q * 0.5, q * (0.5 + b[j] * 0.5), q * 0.45, a, 0, 7); g.fill(); }); }
  if (pat === 'stripes') { g.globalAlpha = 0.9; for (const y of [30, 62, 158, 190]) g.fillRect(0, y, W, y % 4 ? 18 : 10); }
  if (pat === 'plaid') { g.globalAlpha = 0.42; for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 8, 0, 26, W); g.fillRect(0, i * 64 + 8, W, 26); } g.globalAlpha = 0.5; g.fillStyle = '#15171a'; for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 46, 0, 4, W); g.fillRect(0, i * 64 + 46, W, 4); } }
  if (pat === 'dots') { g.globalAlpha = 0.9; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2 ? 24 : 8), y * 32 + 16, 7, 0, 7); g.fill(); } }
  if (pat === 'stars') { g.globalAlpha = 0.95; for (let i = 0; i < 26; i++) { const r = 5 + R() * 8, a = R() * 6; wrap(R() * W, R() * W, 14, (X, Y) => { g.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? r * 0.42 : r; g.lineTo(X + Math.cos(a + j * Math.PI / 5) * q, Y + Math.sin(a + j * Math.PI / 5) * q); } g.fill(); }); } }
  if (pat === 'tiedye') { g.filter = 'none'; for (let i = 0; i < 9; i++) { g.globalAlpha = 0.5; g.strokeStyle = i % 3 === 1 ? '#f4efe2' : c2; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 6.3; a += 0.12) { const r = 14 + i * 20 + Math.sin(a * 9 + i) * 6; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.stroke(); } }
  if (pat === 'topo') { g.globalAlpha = 0.75; g.lineWidth = 3; for (let i = -2; i < 14; i++) { g.beginPath(); for (let x = 0; x <= W; x += 8) { const t = x / W * Math.PI * 2; g.lineTo(x, i * 22 + Math.sin(t) * 20 + Math.sin(t * 2 + i * 0.35) * 11); } g.stroke(); } }
  if (pat === 'peaks') { for (const [y, q, a] of [[96, 34, 0.35], [150, 40, 0.6], [206, 34, 1]]) { g.globalAlpha = a; g.beginPath(); g.moveTo(0, W); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + ((x / 32) % 2 ? -q : q * 0.4) * (0.6 + 0.4 * Math.cos(x / W * 6.283 * 2))); g.lineTo(W, W); g.fill(); } }
  g.restore();
}
function packMat(col, acc, kind, pat = '', c2 = '', gloss = 0) {
  const key = [col, acc, kind, pat, c2, gloss].join(); if (packMats.has(key)) return packMats.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, 256, 256); if (pat && pat !== 'none') fabric(g, pat, c2 || '#e8e0c8');
  const shadeG = g.createLinearGradient(0, 0, 0, 256); shadeG.addColorStop(0, 'rgba(255,255,255,.07)'); shadeG.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = shadeG; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; g.setLineDash([5, 3]);
  for (const v of [62, 190]) { g.beginPath(); g.moveTo(0, v); g.lineTo(256, v); g.stroke(); }
  g.setLineDash([]);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  if (kind === 'frameless') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let i = 0; i < 256; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }
  // no ripstop normal map and a high roughness: a fine normal map under the hard sun sparkled and shimmered on the moving pack
  const tex = canvasTex(c); tex.wrapS = THREE.RepeatWrapping;
  const m = atmo(new THREE.MeshStandardMaterial({ map: tex, roughness: gloss ? 0.55 : 0.92, envMapIntensity: 0.5, side: THREE.DoubleSide }), 'pack', (sh) => clothFx(sh, { depth: 0.8, size: 0.85, grain: 1.6 }));
  m.userData.shared = true; packMats.set(key, m); return m;
}
const plain = new Map();
const flat = (color, rough = 0.8, metal = 0) => { const k = color + ':' + rough + ':' + metal; if (!plain.has(k)) { const m = atmo(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), 'gear'); m.userData.shared = true; plain.set(k, m); } return plain.get(k); };
let meshMat = null;
function netMat(color, base = '#2a3033') {
  // opaque: a dark base with the mesh lines drawn on it. (It used to be see-through alpha-tested thin lines, which aliased and flickered light/dark on every step.)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  g.globalAlpha = 0.35; g.strokeStyle = color; g.lineWidth = 3.2; for (let i = -64; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 6);
  return atmo(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 }), 'net');
}

// A soft pack is one rounded, sagging surface. Everything sewn to it (pockets, lid, straps, seams) is laid on
// that same surface, so nothing sticks out like a box. th goes round the bag (0 = right side, -PI/2 = the face
// away from the body), t goes from the bottom (0) to the top (1).
function bagShape(w, h, d, front, bottom, o = {}) {
  const pw = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
  return (th, t, lift = 0, out = new THREE.Vector3()) => {
    const tt = Math.min(1, Math.max(0, t));
    const end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(tt * 2 - 1), tt < 0.5 ? 3.2 : 2.6)), tt < 0.5 ? 0.34 : 0.42);   // rounded bottom and shoulders
    const a = w / 2 * (0.93 + 0.09 * Math.sin(Math.PI * Math.min(1, tt * 1.3)) - (o.taper || 0.08) * tt) * (0.3 + 0.7 * end);
    const belly = 0.7 + 0.36 * Math.exp(-Math.pow((tt - 0.34) / 0.3, 2)) - 0.08 * tt;                                    // the load settles low
    const b = d / 2 * belly * (0.3 + 0.7 * end);
    const c = Math.cos(th), sn = Math.sin(th);
    const crease = (Math.sin(tt * 23 + th * 3) * Math.sin(th * 5 - tt * 9) * 0.0045 + Math.sin(tt * 47 + th * 11) * 0.0015) * end * (sn < 0.3 ? 1 : 0);
    const x = a * pw(c, 0.62), z = sn > 0 ? front - d / 2 * 0.8 + (d / 2 * 0.8) * pw(sn, 0.4) * (0.55 + 0.45 * end)       // flat against the back
      : front - d / 2 * 0.8 + pw(sn, 0.66) * (b * 2 - d / 2 * 0.8);
    const k = lift + crease;
    return out.set(x + pw(c, 0.62) * k, bottom + tt * h + (tt - 0.5) * 2 * Math.abs(tt - 0.5) * lift, z + (sn > 0 ? 0 : -k * Math.abs(pw(sn, 0.66))));
  };
}
function surface(nu, nv, fn, uvf) {
  const pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, v); pos.push(v.x, v.y, v.z); const q = uvf ? uvf(i / nu, j / nv) : [i / nu, j / nv]; uv.push(q[0], q[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// a padded pocket or lid: a patch of the bag surface that swells in the middle and closes at its edges
function pillow(shape, th0, th1, t0, t1, puff, round = 3) {
  return surface(22, 16, (u, v, out) => {
    const e = Math.pow(Math.abs(v * 2 - 1), 2.2), mid = (th0 + th1) / 2, half = (th1 - th0) / 2;
    const th = mid + half * (u * 2 - 1) * (1 - 0.16 * e);                                            // rounded corners
    const swell = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), round)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), round)), 0.5);
    shape(th, t0 + (t1 - t0) * v, 0.002 + puff * swell, out);
  });
}
// webbing or piping that follows the surface
function trim(path, r, flatten = 1) {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => path(i / 23)));
  const g = new THREE.TubeGeometry(curve, 36, r, 6, false);
  if (flatten !== 1) {
    const p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 36; i++) { curve.getPointAt(i / 36, c); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; v.fromBufferAttribute(p, k).sub(c); v.z *= flatten; p.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z); } }
  }
  return g;
}
const bottleGeo = (r, l) => new THREE.LatheGeometry([[0, 0], [r * 0.9, 0.004], [r, 0.018], [r, l * 0.34], [r * 0.9, l * 0.38], [r, l * 0.42], [r, l * 0.74], [r * 0.92, l * 0.8], [r * 0.46, l * 0.88], [r * 0.44, l * 0.93], [0, l * 0.93]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
const cyl = (r, l, seg = 14, r2 = r) => new THREE.CylinderGeometry(r2, r, l, seg);
// a rolled sleeping pad or tent: soft round ends
const rollGeo = (r, l) => new THREE.LatheGeometry([[0, -l / 2 + 0.008], [r * 0.3, -l / 2], [r * 0.55, -l / 2 + 0.008], [r * 0.7, -l / 2], [r * 0.92, -l / 2 + 0.006], [r, -l / 2 + 0.03], [r * 0.96, 0], [r, l / 2 - 0.03], [r * 0.92, l / 2 - 0.006], [r * 0.7, l / 2], [r * 0.55, l / 2 - 0.008], [r * 0.3, l / 2], [0, l / 2 - 0.008]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
const PACK_COLORS = { frame: ['#2b3a52', '#1c2230'], frameless: ['#d9d9d2', '#3a3d40'], hauler: ['#25324a', '#20242a'], thrift: ['#8a3b2e', '#3b302a'], external: ['#b3471f', '#8f3718'], rucksack: ['#6f6a45', '#5a3a22'], daypack: ['#2f7f86', '#25324a'], drybag: ['#c9a227', '#2f3133'] };

export function buildPack(spec, lay, origin) {
  const g = new THREE.Group(); g.name = 'pack';
  if (!spec || spec.kind === 'none') return g;
  const { w, h, d, front, bottom, k } = lay, kind = spec.kind, model = spec.model || '', sack = model === 'rucksack', day = model === 'daypack', dry = model === 'drybag';
  const [c0, c1] = PACK_COLORS[model] || PACK_COLORS[kind] || PACK_COLORS.frame, col = spec.color || c0, acc = spec.accent || c1;
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; for (const mm of [].concat(m)) if (mm.side !== THREE.DoubleSide) mm.shadowSide = THREE.BackSide; g.add(o); return o; };
  const M = packMat(col, acc, kind, spec.pat, spec.pat2, dry), side = packMat(acc, acc, kind, '', '', dry), webbing = flat(spec.strap || '#1d1f22', 0.95), piping = flat('#33373c', 0.85), buckle = flat('#101113', 0.45);
  const shape = bagShape(w, h, d, front, bottom, { taper: day ? 0.2 : kind === 'frameless' ? 0.05 : 0.11 });
  const at = (th, t, lift = 0) => shape(th, t, lift);
  const BACK = -Math.PI / 2;                                                        // the face away from the hiker
  add(surface(56, 32, (u, v, out) => shape(u * Math.PI * 2, v, 0, out), (u, v) => [u * 2, v]), M);
  const top = bottom + h, cz = front - d / 2;
  if (!meshMat) meshMat = new Map();
  const nk = (spec.net || '') + kind; if (!meshMat.has(nk)) meshMat.set(nk, spec.net ? netMat('#101214', spec.net) : netMat(kind === 'frameless' ? '#3a3d40' : '#5a6068'));
  meshMat.get(nk).userData.shared = true; const net = sack && !spec.net ? M : meshMat.get(nk);
  // the tough bottom
  add(surface(56, 8, (u, v, out) => shape(u * Math.PI * 2, v * 0.17, 0.0025, out)), side);
  add(trim((u) => at(-u * Math.PI, 0.17, 0.004), 0.003), piping);
  if (kind === 'frameless') {
    // roll-top: the collar rolled over twice and clipped down at the sides
    add(rollGeo(0.036 * k, w * 0.76), M, 0, top - 0.012, cz + 0.012, 0, 0, Math.PI / 2);
    add(rollGeo(0.026 * k, w * 0.72), side, 0, top + 0.022, cz + 0.02, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(trim((u) => new THREE.Vector3(s * w * 0.3, top + 0.045 - u * 0.13, cz + 0.02 - Math.sin(u * 2.4) * d * 0.34 - u * d * 0.16), 0.006, 0.4), webbing);
  } else if (day) {
    // a day pack: one big zip over the top
    add(trim((u) => at(BACK - 1.05 + u * 2.1, 0.62 + Math.sin(u * Math.PI) * 0.3, 0.004), 0.0045), buckle);
    for (const s of [-1, 1]) { const p = at(BACK + s * 0.16, 0.918, 0.006); add(new THREE.CapsuleGeometry(0.004, 0.03, 3, 6), webbing, p.x, p.y - 0.016, p.z - 0.004); }
  } else {
    // a floating lid that drapes over the top, with its own zip pocket
    const lid = (u, v, out) => {
      const th = BACK + (u * 2 - 1) * Math.PI * 0.42, swell = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 4)), 0.5);
      const edge = shape(th, 0.83 - 0.03 * swell, 0.012), crown = new THREE.Vector3((u * 2 - 1) * w * 0.4, top + 0.028 * k * swell, cz - d * 0.08), hinge = new THREE.Vector3((u * 2 - 1) * w * 0.34, top - 0.035, front - 0.012);
      const a = 1 - v;                                                              // front edge → crown → hinge, as one curve
      out.set(0, 0, 0).addScaledVector(hinge, (1 - a) * (1 - a)).addScaledVector(crown.setY(crown.y + 0.035 * k), 2 * a * (1 - a)).addScaledVector(edge, a * a);
      return out;
    };
    add(surface(24, 18, lid), M).material.side = THREE.DoubleSide;
    add(trim((u) => lid(u, 0, new THREE.Vector3()), 0.005), piping);
    add(trim((u) => lid(0.14 + u * 0.72, 0.42, new THREE.Vector3()).add(new THREE.Vector3(0, 0.003, -0.002)), 0.0025), buckle);
    for (const s of [-1, 1]) {
      add(trim((u) => at(BACK + s * (sack ? 0.5 : 0.62), 0.84 - u * (sack ? 0.36 : 0.2), sack ? 0.03 : 0.014), sack ? 0.011 : 0.006, 0.45), webbing);
      const p = at(BACK + s * (sack ? 0.5 : 0.62), sack ? 0.56 : 0.71, sack ? 0.036 : 0.02); if (sack) add(new THREE.TorusGeometry(0.014, 0.003, 6, 4), flat('#b08d4a', 0.35, 0.8), p.x, p.y, p.z, 0, 0, Math.PI / 4); else add(new THREE.CapsuleGeometry(0.008, 0.016, 3, 8), buckle, p.x, p.y, p.z);
    }
  }
  // stretch front pocket, a zipped pocket above it and their seams
  if (dry) {                                                                          // a dry bag: smooth, with one ladder of webbing down the face
    add(trim((u) => at(BACK, 0.16 + u * 0.68, 0.005), 0.012, 0.3), webbing);
    for (let i = 0; i < 6; i++) add(trim((u) => at(BACK - 0.13 + u * 0.26, 0.24 + i * 0.1, 0.009 + Math.sin(u * Math.PI) * 0.005), 0.004, 0.5), webbing);
  } else {
    add(pillow(shape, BACK - 0.82, BACK + 0.82, 0.1, 0.5, (day ? 0.038 : 0.03) * k), day ? side : net);
    add(trim((u) => at(BACK - 0.74 + u * 1.48, day ? 0.44 : 0.5, day ? 0.026 : 0.012), day ? 0.0035 : 0.005), day ? buckle : webbing);
  }
  if (sack || day || dry) { /* their fronts are done */ }
  else if (kind !== 'frameless') {
    add(pillow(shape, BACK - 0.6, BACK + 0.6, 0.54, 0.75, 0.024 * k, 4), M);
    add(trim((u) => at(BACK - 0.48 + u * 0.96, 0.69 + Math.sin(u * Math.PI) * 0.015, 0.027 * k), 0.0028), buckle);
    const z = at(BACK + 0.36, 0.69, 0.035 * k); add(new THREE.BoxGeometry(0.005, 0.022, 0.004), flat('#c8462f', 0.6), z.x, z.y - 0.012, z.z);
    const p = at(BACK, 0.615, 0.028 * k); add(new THREE.BoxGeometry(0.034, 0.012, 0.003), flat('#e8e4d8', 0.8), p.x, p.y, p.z);
  } else {
    // shock cord criss-crossed over the pocket
    for (const s of [-1, 1]) add(trim((u) => at(BACK + s * (0.55 - Math.abs(((u * 3) % 2) - 1) * 1.1), 0.54 + u * 0.24, 0.006), 0.0022), webbing);
  }
  // side pockets, piping down the corners and compression straps
  for (const s of [-1, 1]) {
    const c = s > 0 ? 0 : Math.PI;
    add(pillow(shape, c - 0.8, c + 0.62, 0.07, 0.36, 0.022 * k, 5), net);
    add(trim((u) => at(c - 0.72 + u * 1.26, 0.355, 0.01), 0.0045), webbing);
    add(trim((u) => at(BACK + s * 0.98, 0.1 + u * 0.74, 0.003), 0.0028), piping);
    if (!sack && !day) for (const t of [0.46, 0.66]) {
      add(trim((u) => at(c - 0.95 + u * 1.7, t - (u - 0.5) * 0.05 * s, 0.006), 0.0055), webbing);
      const p = at(c - 0.12, t, 0.012); add(new THREE.CapsuleGeometry(0.0065, 0.012, 3, 8), buckle, p.x, p.y, p.z);
    }
  }
  add(new THREE.TorusGeometry(0.022, 0.0045, 6, 14, Math.PI), webbing, 0, top - 0.002, front - 0.022);
  // an old external frame: aluminium tubes behind the bag, standing above and below it
  if (model === 'external') {
    const alu = flat('#b9bec2', 0.35, 0.75), z = front - 0.014, x0 = w * 0.5 + 0.006, lo = bottom - 0.12 * k, hi = top + 0.085 * k;
    for (const s of [-1, 1]) add(trim((u) => new THREE.Vector3(s * (x0 - Math.sin(u * Math.PI) * 0.006), lo + (hi - lo) * u, z - Math.sin(u * Math.PI * 2) * 0.008), 0.0085), alu);
    add(trim((u) => new THREE.Vector3((u * 2 - 1) * x0, hi + Math.sin(u * Math.PI) * 0.022, z), 0.0085), alu);
    for (const y of [lo + 0.015, bottom + 0.02, top + 0.03]) add(trim((u) => new THREE.Vector3((u * 2 - 1) * x0, y, z), 0.0065), alu);
  }
  // bottles tucked into the side pockets
  for (let i = 0; i < (spec.bottles ?? 2); i++) {
    const s = i ? -1 : 1, p = at(s > 0 ? -0.08 : Math.PI + 0.08, 0.14, 0.02);
    add(bottleGeo(0.031 * k, 0.24 * k), flat(spec.bottle || '#a9d2e8', 0.15, 0), p.x, p.y - 0.02, p.z, -0.05, 0, -s * 0.06);
    add(cyl(0.016 * k, 0.022 * k, 14), flat('#2d6fb8', 0.4), p.x + s * 0.0135 * k, p.y + 0.208 * k, p.z - 0.011 * k, -0.05, 0, -s * 0.06);
  }
  // foam pad or tent bag strapped underneath (a hauler carries a pad on top as well)
  const strapRound = (x, y, z, r) => add(new THREE.TorusGeometry(r, 0.006, 6, 24), webbing, x, y, z, 0, Math.PI / 2);
  if (spec.pad === 'foam') {
    const r = 0.062 * k, m = flat(spec.roll || (kind === 'frameless' ? '#4a6f8a' : '#5d6064'), 0.95);
    for (const y of kind === 'hauler' ? [top + r * 0.55, bottom - r * 0.75] : [bottom - r * 0.75]) {
      add(rollGeo(r, w + 0.09), m, 0, y, cz + 0.005, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) strapRound(s * w * 0.29, y, cz + 0.005, r + 0.003);
    }
  } else if (spec.tent) {
    add(rollGeo(0.056 * k, w * 0.96), flat(spec.roll || '#3b4a3c', 0.85), 0, bottom - 0.036 * k, cz, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) strapRound(s * w * 0.27, bottom - 0.036 * k, cz, 0.058 * k);
  }
  if (spec.can) { add(rollGeo(0.105 * k, 0.21 * k), flat('#202326', 0.4), 0, top + 0.085 * k, cz - 0.005); for (const s of [-1, 1]) add(trim((u) => new THREE.Vector3(s * 0.045, top - 0.06 + Math.sin(u * Math.PI) * 0.27 * k, cz - 0.005 + Math.cos(u * Math.PI) * 0.112 * k), 0.006), webbing); }
  if (spec.rope) { const p = at(BACK, 0.42, 0.045); const r = add(new THREE.TorusGeometry(0.072 * k, 0.011, 8, 32), flat('#c9b48a', 0.9), p.x, p.y, p.z); r.scale.set(1, 1.3, 1); const c = add(new THREE.TorusGeometry(0.02, 0.004, 6, 14), flat('#c89b3c', 0.3, 0.8), w * 0.3, bottom + h * 0.8, at(BACK + 0.8, 0.8, 0.02).z, 0, 0.6); c.scale.y = 1.4; }
  if (spec.uke) {
    const u = new THREE.Group(); u.position.set(-w * 0.5 - 0.05, bottom + h * 0.45, cz - 0.02); u.rotation.set(0.05, 0, 0.12); g.add(u);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), flat('#a66d3a', 0.5)); body.scale.set(0.022, 0.11, 0.08); u.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.03), flat('#5a3b22', 0.6)); neck.position.y = 0.19; u.add(neck);
  }
  if (spec.chair) add(rollGeo(0.04 * k, 0.36 * k), flat('#2f5f8f', 0.8), w * 0.5 + 0.045, bottom + h * 0.5, cz - 0.02);
  // load lifters from the top of the pack towards the shoulders
  if (kind === 'hauler' || kind === 'frame') for (const s of [-1, 1]) add(trim((u) => new THREE.Vector3(s * 0.078 * k, top - 0.05 - (1 - u) * 0.05 + u * 0.015, front - 0.035 + u * 0.085), 0.005, 0.4), webbing);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); still(g);
  g.rotation.x = lay.tilt || 0;                                                       // turned about the shoulder blades
  const hinge = new THREE.Vector3(0, bottom + 0.32 * k, front); g.position.copy(hinge).sub(hinge.clone().applyEuler(g.rotation)).sub(origin);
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
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); still(g);
  g.position.copy(piv.hips).negate();
  return g;
}

/* ---------- trekking poles ---------- */
export function buildPoles(kind, look) {
  if (!kind) return null;
  const k = Math.max(0.7, Math.min(1.1, (look.height ?? 0.5) * 0.25 + 0.88 - (look.age < 16 ? 0.22 : 0)));
  const len = 1.12 * k, out = [], tone = look.pack?.pole;
  for (let s = 0; s < 2; s++) {
    const g = new THREE.Group(); g.name = 'pole';
    const add = (geo, m, y, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.rotation.y = ry; o.castShadow = true; g.add(o); return o; };
    if (kind === 'stick') {
      const geo = cyl(0.016, len + 0.12, 9, 0.022); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 9) * 0.006); p.setZ(i, p.getZ(i) + Math.cos(y * 7) * 0.005); }
      geo.computeVertexNormals(); add(geo, flat(tone || '#6b4f35', 0.95), -len / 2 + 0.06);
    } else {
      const shaft = tone ? flat(tone, 0.4, 0.25) : kind === 'carbon' ? flat('#202224', 0.35) : flat('#9da3a8', 0.3, 0.7);
      add(cyl(0.017, 0.13, 14, 0.019), flat(s ? '#8b6a46' : '#8b6a46', 0.9), -0.02);       // cork grip
      add(cyl(0.02, 0.012, 14), flat('#1f2124', 0.5), 0.05);
      add(cyl(0.0095, len * 0.55, 10), shaft, -0.08 - len * 0.27);
      add(cyl(0.012, 0.025, 10), flat('#c8462f', 0.5), -0.08 - len * 0.55);
      add(cyl(0.0075, len * 0.42, 10), shaft, -0.08 - len * 0.76);
      add(cyl(0.025, 0.006, 12), flat('#1f2124', 0.7), -len + 0.06);
      add(cyl(0.0035, 0.035, 8, 0.0075), flat('#3a3c3f', 0.3, 0.9), -len + 0.005);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 5, 16, Math.PI * 1.3), flat('#202225', 0.9)); strap.position.set(0, 0.02, 0.0); strap.rotation.set(0, Math.PI / 2, 2.4); g.add(strap);
    }
    out.push(still(g));
  }
  return { meshes: out, len };
}
