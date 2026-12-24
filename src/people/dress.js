// Dresses a hiker from the wardrobe: fits clothes layer over layer, lays hair on head, shoulders and hat, and colours it all.
// Everything works on the hiker's own body, so any item fits any build, age and face. person.js decides what is worn.
import * as THREE from 'three';
import * as Wd from './wardrobe.js';
import { hairColor, region } from './wear.js';
import { pattern } from './patterns.js';
import { rgb, mix3 } from './noise.js';
import { point, bodyNormals } from './body.js';
import { collider } from './hair.js';
import { atmo } from '../sky.js';
import { bornCloth, isBorn, placeArt } from './borncloth.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lin = (c) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
const own = (m, ...t) => { m.userData.own = t.filter(Boolean); return m; };              // textures made for this one person, thrown away with them

/* ---------- where an item's vertices sit on the neutral body (worked out once per item) ---------- */
let limbs = null;
function along(D, c, x, y, z) {                                       // metres down an arm or a leg, measured along its bones, so a cut or a cuff runs straight round it
  if (!limbs) { const N = D.neutral, L = (...n) => { const p = n.map((k) => point(N, 'pivot:' + k, new THREE.Vector3())), l = p[0].distanceTo(p[1]), d = [1, 2].map((i) => p[i].clone().sub(p[i - 1]).normalize()); return { p, l, d }; }; limbs = [0, 0, L('upperarm.L', 'forearm.L', 'hand.L'), L('upperarm.R', 'forearm.R', 'hand.R'), L('thigh.L', 'shin.L', 'foot.L'), L('thigh.R', 'shin.R', 'foot.R')]; }
  const { p, l, d } = limbs[c], q = (k) => { const X = x - p[k].x, Y = y - p[k].y, Z = z - p[k].z, t0 = X * d[k].x + Y * d[k].y + Z * d[k].z, t = k ? Math.max(0, t0) : clamp(t0, 0, l); return [Math.hypot(X - d[k].x * t, Y - d[k].y * t, Z - d[k].z * t), t + k * l]; }, a = q(0), b = q(1);
  return a[0] < b[0] ? a[1] : b[1];
}
function facts(it, D) {
  if (it.facts) return it.facts;
  Wd.near(it); const F = D.feat, n = it.nv, main = new Uint16Array(n), ch = new Uint8Array(n), s = new Float32Array(n), ca = new Float32Array(n), sa = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const b = it.ni[v * 4]; main[v] = b; const c = ch[v] = F.chain[b]; let C = 0, A = 0;
    for (let j = 0; j < 4; j++) { const k = it.nw[v * 4 + j], q = it.ni[v * 4 + j]; if (k <= 0 || F.chain[q] !== c) continue; C += Math.cos(F.ang[q]) * k; A += Math.sin(F.ang[q]) * k; }
    s[v] = c > 1 ? along(D, c, it.rest[v * 3], it.rest[v * 3 + 1], it.rest[v * 3 + 2]) : 0; const l = Math.hypot(C, A) || 1; ca[v] = C / l; sa[v] = A / l;
  }
  // edges the maker sank into the neck or shoulders on purpose stay sunk: there the skin draws the line
  const NN = bodyNormals(D.neutral), d0 = Wd.surface(it, D.neutral, NN, it.rest).d, sunk = Uint8Array.from(d0, (d, v) => (d < -0.003 && ch[v] < 2 ? 1 : 0));
  return (it.facts = { main, ch, s, ca, sa, sunk });
}
// how wide clothes may stand off trunk, arms and legs (m, nine tenths of the cloth), before the hiker's own choice of fit
const ROOM = { tee: [0.024, 0.013, 0.03], tank: [0.022, 0.012, 0.028], crop: [0.022, 0.013, 0.03], longsleeve: [0.024, 0.013, 0.03], buttonup: [0.028, 0.015, 0.034], hoody: [0.025, 0.015, 0.032], fleece: [0.025, 0.015, 0.032], shell: [0.028, 0.017, 0.034], pants: [0.016, 1, 0.026], shorts: [0.016, 1, 0.032], baggy: [0.018, 1, 0.036], runshorts: [0.014, 1, 0.026], capri: [0.016, 1, 0.026], leggings: [0.012, 1, 0.012] };
// spread a push over the neighbours, so cloth bulges instead of stepping
function ease(it, push, n) {
  let q = push.slice(); const { adj, adjS } = it;
  for (let r = 0; r < n; r++) { const c = q.slice(); for (let v = 0; v < it.nv; v++) { let s = 0; const a = adjS[v], b = adjS[v + 1]; for (let k = a; k < b; k++) s += c[adj[k]]; if (b > a) q[v] = Math.max(push[v], c[v] * 0.4 + s / (b - a) * 0.6); } }
  return q;
}

/* ---------- trimming: a hem, a sleeve or a trouser leg cut shorter. > 0 stays ---------- */
export function trimOf(it, look, slot, M) {
  const legs = slot === 'bottom' ? it.leg ?? { capri: 0.58, knee: 0.04 }[look.bottom?.leg] : null, arms = slot === 'top' ? { elbow: 1.06, short: 0.52, none: 0.14 }[look.top?.sleeves] : null, hem = slot === 'top' ? it.hem : null;
  if (legs == null && arms == null && hem == null) return null;
  const sL = legs == null ? 9 : legs >= 0 ? M.knee + (M.ankle - M.knee) * legs : M.knee * -legs, sA = arms == null ? 9 : arms * M.elbow, y0 = hem == null ? -9 : M.L.hips.y + hem;
  return (y, c, s) => c >= 4 ? Math.min(sL - s, y - y0) : c === 2 || c === 3 ? sA - s : c === 0 ? y - y0 : 1;
}

/* ---------- layers: how far the clothes stand off every point of the body ---------- */
export class Layers {
  constructor(D, P, N, M) { this.D = D; this.P = P; this.N = N; this.M = M; this.hi = new Float32Array(D.NB); this.lo = new Float32Array(D.NB); this.on = new Uint8Array(D.NB); this.worn = []; }
  // o: { fit: roomier or tighter than usual (1), gap: air over what is underneath (swing: more of it over the thighs), trim, under: { mask, max } pressed flat where something goes over it }
  fit(it, o = {}) {
    const { D, P, N } = this, nv = it.nv, pos = Wd.place(it, P), { O, d, coh } = Wd.surface(it, P, N, pos), need = Wd.gather(it, this.hi), k = new Float32Array(nv), f = facts(it, D);
    for (let v = 0; v < nv; v++) k[v] = ss(0.35, 0.7, coh[v]);
    const move = (m) => { for (let v = 0; v < nv; v++) if (m[v]) { d[v] += m[v]; pos[v * 3] += O[v * 3] * m[v]; pos[v * 3 + 1] += O[v * 3 + 1] * m[v]; pos[v * 3 + 2] += O[v * 3 + 2] * m[v]; } };
    if (o.fit) {
      const room = ROOM[it.like], q = new Float32Array(nv), m = new Float32Array(nv), part = (v) => (f.ch[v] < 2 ? 0 : f.ch[v] < 4 ? 1 : 2), all = [[], [], []]; let w = q;
      for (let v = 0; v < nv; v++) if (f.ch[v] !== 1) all[part(v)].push(d[v]); const wide = all.map((a) => (a.length ? a.sort((p, q) => p - q)[Math.floor(a.length * 0.9)] : 0));      // nine tenths of the cloth lies closer than this: some of these were cut very wide
      const nY = this.M.neckY; for (let v = 0; v < nv; v++) { const c = f.ch[v] < 2 ? ss(nY - 0.165, nY - 0.095, it.rest[v * 3 + 1]) : 0; q[v] = Math.min(1, room ? room[part(v)] / Math.max(0.004, wide[part(v)]) : 1) * o.fit; q[v] += (1 - q[v]) * c; }      // hoods and collars keep the shape they were made in
      for (let r = 0; r < 12; r++) { const c = w.slice(); for (let v = 0; v < nv; v++) { let s = c[v] * 2, a = it.adjS[v], b = it.adjS[v + 1]; for (let i = a; i < b; i++) s += c[it.adj[i]]; w[v] = s / (b - a + 2); } }
      for (let v = 0; v < nv; v++) if (d[v] > 0) m[v] = d[v] * (w[v] - 1) * k[v]; move(m);
    }
    if (o.under) { const m = new Float32Array(nv); for (let v = 0; v < nv; v++) if (o.under.mask[f.main[v]]) m[v] = Math.max(0, d[v] - o.under.max(f.main[v])); const q = ease(it, m, 5); for (let v = 0; v < nv; v++) q[v] = -Math.min(q[v], Math.max(0, d[v] - 0.002)) * k[v]; move(q); }
    // up over what is underneath, gently, so pockets and collars keep their place over the cloth they are sewn to
    const push = new Float32Array(nv); for (let v = 0; v < nv; v++) { const m = need[v] > 0 ? need[v] + (o.gap ?? 0.0025) + (o.swing && f.ch[v] >= 4 ? o.swing : 0) : 0.0016, e = Math.min(0.012, m), u = d[v] - m; push[v] = f.sunk[v] && need[v] <= 0 ? 0 : Math.max(0, m + (u + Math.sqrt(u * u + e * e * 0.6)) / 2 - d[v]) * k[v]; }
    const up = ease(it, push, o.soft ?? 4); for (let v = 0; v < nv; v++) if (f.sunk[v] && need[v] <= 0) up[v] = Math.min(up[v], Math.max(0, -0.0025 - d[v]));
    move(up);
    if (o.puff) { const m = new Float32Array(nv); for (let v = 0; v < nv; v++) m[v] = o.puff * k[v] * (it.re ? ss(0, 1.2, it.re[v * 4 + 3]) : 1) * (f.ch[v] === 1 ? 0 : 1); move(m); }
    if (it.ten) {                                                     // cut from the body: pulled taut on this one, outwards only, so it spans hollows instead of sinking into them
      const N1 = Wd.normals(it, pos), { adj, adjS, ten } = it, before = pos.slice();
      for (let r = 0; r < (it.under ? 26 : 16); r++) for (let v = 0; v < nv; v++) { const w = ten[v], a = adjS[v], b = adjS[v + 1]; if (!w || a === b) continue; const p = v * 3, nx = N1[p], ny = N1[p + 1], nz = N1[p + 2]; let x = 0, y = 0, z = 0; for (let i = a; i < b; i++) { const q = adj[i] * 3; x += pos[q]; y += pos[q + 1]; z += pos[q + 2]; } const c = 1 / (b - a), e = (x * c - pos[p]) * nx + (y * c - pos[p + 1]) * ny + (z * c - pos[p + 2]) * nz; if (e > 0) { const g = e * w * 1.3; pos[p] += nx * g; pos[p + 1] += ny * g; pos[p + 2] += nz * g; } }
      // the turned-under edge sits just inside the hem it belongs to
      if (!it.lipOf) { const L = new Set(it.lip); it.lipOf = it.lip.map((v) => { let b = -1, bd = 9; for (let i = adjS[v]; i < adjS[v + 1]; i++) { const q = adj[i]; if (L.has(q)) continue; const e = Math.hypot(it.rest[q * 3] - it.rest[v * 3], it.rest[q * 3 + 1] - it.rest[v * 3 + 1], it.rest[q * 3 + 2] - it.rest[v * 3 + 2]); if (e < bd) { bd = e; b = q; } } return b; }); }
      it.lip.forEach((v, i) => { const q = it.lipOf[i]; if (q >= 0) for (let c = 0; c < 3; c++) pos[v * 3 + c] = pos[q * 3 + c] - O[q * 3 + c] * 0.005; });
      for (let v = 0; v < nv; v++) d[v] += Math.max(0, (pos[v * 3] - before[v * 3]) * O[v * 3] + (pos[v * 3 + 1] - before[v * 3 + 1]) * O[v * 3 + 1] + (pos[v * 3 + 2] - before[v * 3 + 2]) * O[v * 3 + 2]);
    }
    // cut lines, and which skin is out of sight under it
    const NP = D.neutral, F = D.feat, hide = it.hide.slice(); let cut = null;
    if (o.trim) { cut = new Float32Array(nv); for (let v = 0; v < nv; v++) cut[v] = clamp(o.trim(it.rest[v * 3 + 1], f.ch[v], f.s[v]), -0.5, 0.5); for (let b = 0; b < D.NB; b++) if (hide[b] && o.trim(NP[b * 3 + 1], F.chain[b], F.s[b]) < 0.022) hide[b] = 0; }
    const g = { it, pos, d, f, hide, cut, trim: o.trim, over: new Uint8Array(D.NB) }, sp = Wd.spread(it, d, D);
    for (let b = 0; b < D.NB; b++) if (sp.hi[b] >= 0 && !(o.trim && o.trim(NP[b * 3 + 1], F.chain[b], F.s[b]) < 0)) { this.hi[b] = Math.max(this.hi[b], Math.min(o.cap ?? 0.09, sp.hi[b])); this.lo[b] = Math.max(this.lo[b], sp.lo[b]); this.on[b] = 1; }
    if (!o.loose && this.worn.length) {                                 // what lies well inside this need not be drawn, and cannot poke through when a leg swings
      let c = Uint8Array.from(sp.hi, (h, b) => (h >= 0 && !(o.trim && o.trim(NP[b * 3 + 1], F.chain[b], F.s[b]) < 0.01) ? 1 : 0)); for (let r = 0; r < 2; r++) { const q = c.slice(); for (let b = 0; b < D.NB; b++) if (c[b]) for (let i = D.adjStart[b]; i < D.adjStart[b + 1]; i++) if (!c[D.adj[i]]) { q[b] = 0; break; } c = q; }
      for (const w of this.worn) for (let b = 0; b < D.NB; b++) if (hide[b] || (c[b] && (F.chain[b] === 0 || F.chain[b] >= 4))) w.over[b] = 1;
    }
    this.worn.push(g); return g;
  }
  // the surface of the clothes: lo for straps, hi for hair
  skin(h) { const { D, P, N } = this, Q = new Float32Array(D.NB * 3); for (let b = 0; b < D.NB; b++) for (let c = 0; c < 3; c++) Q[b * 3 + c] = P[b * 3 + c] + N[b * 3 + c] * h[b]; return Q; }
}
export function garment(g, D, { bone, extra = {}, keepAll } = {}) {
  const { it, pos, cut, over, f } = g, x = { ...extra }; if (it.born && (it.born.gfx || it.born.zip)) x.aG = [2, placeArt(it, pos)]; if (cut) x.aCut = [1, cut];
  const keep = keepAll ? null : (a, b, c) => !(over[f.main[a]] && over[f.main[b]] && over[f.main[c]]) && !(cut && cut[a] <= 0 && cut[b] <= 0 && cut[c] <= 0);
  return Wd.geometry(it, pos, Wd.normals(it, pos), Wd.skinning(it, D, bone), x, keep);
}

/* ---------- second colour: which part of a top or bottom takes it. Metres inside its edge, on the neutral body ---------- */
export const TWO = { none: 'None', yoke: 'Shoulders', sleeves: 'Sleeves', raglan: 'Raglan', chest: 'Chest stripe', hem: 'Hem and cuffs', side: 'Side panels', half: 'Lower half' };
export const TWO_LEG = { none: 'None', side: 'Side stripe', knee: 'Knees and seat', hem: 'Cuffs' };
export function twoTone(it, kind, slot, M0, D, R, piv) {              // R: where the cloth sits on this hiker, so the edges run level on any build
  if (!kind || kind === 'none') return null;
  // per vertex: metres inside the edge (or from the middle of a stripe), and whether this side counts at all
  const f = facts(it, D), o = new Float32Array(it.nv * 2), k0 = (piv.neck.y - piv.hips.y) / (M0.L.neck.y - M0.L.hips.y), M = { ...M0, chestY: piv.neck.y - (M0.neckY - M0.chestY) * k0 }, L = { shoulderL: piv['upperarm.L'], hips: piv.hips };
  let sEnd = 0; for (let v = 0; v < it.nv; v++) if (f.ch[v] === 2 || f.ch[v] === 3) sEnd = Math.max(sEnd, f.s[v]);
  for (let v = 0; v < it.nv; v++) {
    const x = R[v * 3], y = R[v * 3 + 1], z = R[v * 3 + 2], c = f.ch[v], s = f.s[v], arm = c === 2 || c === 3, ax = Math.abs(x); let k = -1, on = 1;
    if (slot === 'top') {
      const cuff = arm ? s - (Math.min(sEnd, M.wrist + 0.01) - 0.035) : -1;
      if (kind === 'yoke') k = Math.max(0.092 - Math.hypot(ax - L.shoulderL.x, y - L.shoulderL.y, z - L.shoulderL.z), y - (M.chestY + 0.078 * k0 - 0.3 * clamp(z, -0.03, 0.03)));
      else if (kind === 'sleeves') k = Math.max(arm ? s - 0.03 : -1, ax - (L.shoulderL.x + 0.012));
      else if (kind === 'raglan') k = (ax - (0.075 + Math.max(0, L.shoulderL.y + 0.03 - y) * 0.75)) * 0.8 - (c === 1 ? 1 : 0);
      else if (kind === 'chest') k = y - M.chestY - 0.022 * k0;            // height over the stripe; the shader draws the band, so its edges stay straight
      else if (kind === 'hem') k = arm ? cuff : c === 1 ? 0.01 : (L.hips.y - 0.005) - y;
      else if (kind === 'side') { const h = piv['hand.L'], u = h.x - L.shoulderL.x, w = h.y - L.shoulderL.y, l = Math.hypot(u, w); k = arm ? ((ax - L.shoulderL.x) * w - (y - L.shoulderL.y) * u) / l - 0.014 : Math.min(ax - 0.104 * k0, M.chestY + 0.07 - y); }      // down the flanks and along the underside of the sleeves
      else if (kind === 'half') k = arm ? s - (M.elbow - 0.03) : M.chestY - 0.02 - y;
    } else if (c >= 4 || c === 0) {
      if (kind === 'side') { if (c === 0) { k = z - L.hips.z + 0.012; on = ax - 0.085; } else { k = Math.atan2(f.ca[v], -f.sa[v]) * 0.06; on = -f.sa[v]; } }      // a stripe down the outside of each leg
      else if (kind === 'knee') k = Math.max(c >= 4 && f.ca[v] > 0 ? Math.min(0.085 - Math.abs(s - M.knee), (f.ca[v] - 0.2) * 0.1) : -1, z < -0.02 && y < L.hips.y + 0.02 && s < 0.12 ? Math.min(0.1 - ax, 0.02 - z - 0.04) : -1);
      else if (kind === 'hem') k = c >= 4 ? s - (M.ankle - 0.07) : -1;
    }
    o[v * 2] = clamp(k, -0.2, 0.2); o[v * 2 + 1] = on;
  }
  return o;
}

/* ---------- patterns printed on an item: worked out on the neutral body, so they run on across seams ---------- */
function printed(it, look, kind, main, acc, M, D, res) {
  const f = facts(it, D), c = document.createElement('canvas'); c.width = c.height = res; const g = c.getContext('2d'); g.fillStyle = `rgb(${main.map(Math.round)})`; g.fillRect(0, 0, res, res);
  const im = g.getImageData(0, 0, res, res), px = im.data, T = { x: [0], y: [0], z: [0], s: [0], ca: [0], sa: [0], ch: [0] }, { tri, uv, map, rest } = it;
  for (let t = 0; t < tri.length; t += 3) {
    const r = [tri[t], tri[t + 1], tri[t + 2]], v = r.map((q) => map[q]), U = r.map((q) => [uv[q * 2] * res, (1 - uv[q * 2 + 1]) * res]), [A, B, C] = U, det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(det) < 1e-9) continue;
    const x0 = Math.floor(Math.min(A[0], B[0], C[0]) - 1), x1 = Math.ceil(Math.max(A[0], B[0], C[0]) + 1), y0 = Math.floor(Math.min(A[1], B[1], C[1]) - 1), y1 = Math.ceil(Math.max(A[1], B[1], C[1]) + 1); if (x1 - x0 > res || y1 - y0 > res) continue;
    const pad = 1.2 / Math.sqrt(Math.abs(det)), ch = f.ch[v[0]] === f.ch[v[1]] || f.ch[v[0]] === f.ch[v[2]] ? f.ch[v[0]] : f.ch[v[1]], base = v.find((q) => f.ch[q] === ch);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5 - A[0], Y = y + 0.5 - A[1], w1 = (X * (C[1] - A[1]) - (C[0] - A[0]) * Y) / det, w2 = ((B[0] - A[0]) * Y - X * (B[1] - A[1])) / det, w0 = 1 - w1 - w2; if (w0 < -pad || w1 < -pad || w2 < -pad) continue;
      const w = [w0, w1, w2], at = (a, o) => rest[v[0] * 3 + o] * w0 + rest[v[1] * 3 + o] * w1 + rest[v[2] * 3 + o] * w2; T.x[0] = at(0, 0); T.y[0] = at(0, 1); T.z[0] = at(0, 2); T.ch[0] = ch;
      let S = 0, CA = 0, SA = 0; for (let j = 0; j < 3; j++) { const q = f.ch[v[j]] === ch ? v[j] : base; S += f.s[q] * w[j]; CA += f.ca[q] * w[j]; SA += f.sa[q] * w[j]; } T.s[0] = S; T.ca[0] = CA; T.sa[0] = SA;
      const o = pattern(kind, T, 0, main, acc, M), k = (((y % res) + res) % res * res + ((x % res) + res) % res) * 4; px[k] = o[0]; px[k + 1] = o[1]; px[k + 2] = o[2];
    }
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/* ---------- cloth, leather, metal ---------- */
const plain = (r, g, b, space) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = space; t.userData.shared = true; t.needsUpdate = true; return t; };
const WHITE = plain(255, 255, 255, THREE.SRGBColorSpace), FLAT = plain(128, 128, 255, THREE.NoColorSpace);
// one shader for every garment, hat, shoe and trinket: what an item lacks is switched off by a uniform, so meeting a new hiker never compiles anything
// o: { color (null = as made), accent, pattern, two (vertex values exist), div, cut, rough, fold, dirt, metal, bump }
export function clothMat(it, o, look, M, D) {
  if (isBorn(it, o)) return bornCloth(it, o);
  const c = Wd.texture(it.tex?.c, o.div), n = o.div > 1 ? null : Wd.texture(it.tex?.n, 1), asMade = !o.color && it.photo, tint = o.color || it.tone || '#8a8f86', pat = o.pattern && o.pattern !== 'none' && !asMade ? printed(it, look, o.pattern, rgb(tint), rgb(o.accent || '#d9d9d2'), M, D, o.div > 1 ? 256 : 512) : null, bump = n ? o.bump ?? 0.9 : 0;
  const U = {
    tC: { value: c || WHITE }, tPat: { value: pat || WHITE }, uPat: { value: pat ? 1 : 0 }, uTint: { value: new THREE.Color(tint) }, uAcc: { value: new THREE.Color(o.accent || tint) }, uLm: { value: c ? it.lm || 0.3 : 1 }, uAs: { value: asMade && c ? 1 : 0 },
    uOn: { value: new THREE.Vector3(o.two ? 1 : 0, it.zone ? 1 : 0, o.cut ? 1 : 0) }, uFold: { value: o.metal ? 0 : o.fold ?? it.fold ?? (n ? 0.25 : 0.42) }, uDirt: { value: o.dirt || 0 }, uPrint: { value: it.print ? 1 : 0 }, uBand: { value: { chest: 0.03, side: o.legs ? 0.016 : 0 }[o.two] || 0 },
    uSeed: { value: new THREE.Vector3(...[7, 13, 29].map((k) => [...it.id].reduce((a, c) => (a * k + c.charCodeAt(0)) % 997, 5) / 97)) }      // no two garments crease in the same places
  };
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.88, metalness: o.metal ? 0.55 : 0, side: THREE.DoubleSide, normalMap: n || FLAT, normalScale: new THREE.Vector2(bump, bump) });
  return own(atmo(m, 'person-wear', (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aAO, aZone, aCut; attribute vec2 aTwo; varying vec4 vWear; varying float vOn; varying vec2 vUD; varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWear = vec4(aAO, aTwo.x, aZone, aCut); vOn = aTwo.y; vUD = uv; vBP = position;');
    sh.fragmentShader = `varying vec4 vWear; varying float vOn; varying vec2 vUD; varying vec3 vBP; uniform sampler2D tC, tPat; uniform vec3 uTint, uAcc, uOn; uniform vec3 uSeed; uniform float uPat, uLm, uAs, uFold, uDirt, uBand, uPrint;
      float cl3(vec3 p){ float z = floor(p.z), f = p.z - z; f = f*f*(3.0-2.0*f); return mix(cs_n(p.xy + z*vec2(37.0,17.0)), cs_n(p.xy + (z+1.0)*vec2(37.0,17.0)), f); }
      float hollows(vec3 p){ p = mat3(0.36,0.48,-0.8, -0.8,0.6,0.0, 0.48,0.64,0.6)*p*1.1; vec3 q = p*vec3(7.0,11.0,8.0); q += vec3(cl3(p*6.0+3.0), cl3(p*6.0+19.0), cl3(p*5.0+31.0))*3.4; float a = 1.0 - abs(cl3(q)*2.0-1.0); return cl3(q*0.6)*0.6 + cl3(p*vec3(21.0,30.0,21.0)+a*1.5)*0.4; }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', `if (uOn.z > 0.5 && vWear.w < 0.0) discard;
        float fdH = 0.0, fdK = 0.0;
        { vec3 tint = mix(uTint, texture2D(tPat, vUD).rgb, uPat); float asIs = uAs;
          float side2 = vOn < 0.0 ? -1.0 : uBand > 0.0 ? uBand - abs(vWear.y) : vWear.y;      // > 0: the second colour
          if (uOn.x > 0.5) tint = mix(tint, uAcc, smoothstep(-0.0012, 0.0012, side2));
          if (uOn.y > 0.5) { if (vWear.z > 1.5) asIs = 1.0; else if (vWear.z > 0.5) tint = uAcc; }
          vec3 tx = texture2D(tC, vUD).rgb; float l = dot(tx, vec3(0.2126,0.7152,0.0722))/uLm; if (uPrint > 0.5) asIs = max(asIs, smoothstep(1.7, 2.6, l));      // a print keeps its own colours on a dyed shirt
          vec3 dyed = tint*(l < 1.0 ? pow(l, 0.85) : 1.0 + (l - 1.0)*0.55/(1.0 + (l - 1.0)*0.45)); dyed = mix(dyed, max(dyed, tx), smoothstep(3.0, 7.0, l));
          vec3 col = mix(dyed, tx, asIs);
          if (uOn.x > 0.5) col *= 1.0 - 0.28*(1.0 - smoothstep(0.0006, 0.0022, abs(side2)));
          if (uOn.z > 0.5) col *= 1.0 - 0.3*(1.0 - smoothstep(0.0008, 0.0022, abs(vWear.w - 0.014))) - 0.12*(1.0 - smoothstep(0.0, 0.003, vWear.w));
          col *= 0.42 + 0.58*vWear.x; if (!gl_FrontFacing) col *= 0.62;
          if (uFold > 0.0) {      // soft hollows, a woven grain, fading, and trail dirt from the knees down
            float d = distance(vW, cameraPosition); fdH = hollows(vBP + uSeed); fdK = 1.0 - smoothstep(9.0, 22.0, d);
            col *= mix(1.0, 0.76 + 0.34*smoothstep(0.1, 0.75, fdH), fdK*uFold);
            col *= 1.0 + (cs_n(vBP.xy*620.0 + vBP.z*410.0) - 0.5)*0.15*(1.0 - smoothstep(1.5, 5.0, d));
            float worn = cl3(vBP*4.3 + 11.0); col = mix(col, vec3(dot(col, vec3(0.3,0.59,0.11)))*1.12, 0.07 + 0.13*worn);
            if (uDirt > 0.0) { float dk = smoothstep(-0.38, -0.86, vBP.y)*uDirt; dk *= smoothstep(0.3, 0.75, cl3(vBP*13.0)*0.6 + cl3(vBP*41.0)*0.4 + dk*0.35); col = mix(col, vec3(0.085, 0.055, 0.034), dk); }
          }
          diffuseColor.rgb *= col; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (fdK > 0.01) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hh = fdH*0.01*uFold*fdK; vec2 dh = vec2(dFdx(hh), dFdy(hh)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
          vec3 gr = sign(dt)*(dh.x*r1 + dh.y*r2); float gl = length(gr)/max(abs(dt), 1e-9); gr *= min(1.0, 0.75/max(gl, 1e-4)); normal = normalize(abs(dt)*normal - gr); }`);
  }), pat);
}
const METAL = { gold: '#e0b04e', silver: '#d6d9dd', bronze: '#a8683a', black: '#1d1e21' };
export const metalMat = (it, look, div, M, D) => clothMat(it, { color: it.photo && !look.metal ? null : METAL[look.metal || 'gold'], metal: true, rough: 0.32, div, bump: 0.5 }, look, M, D);

/* ---------- glasses ---------- */
const DARK = ['classic', 'aviator', 'roundgold', 'sporty'];
export function lensMat(look) {
  const g = look.glasses || {}, dark = g.tint !== undefined ? g.tint > 0.05 : DARK.includes(g.style), col = new THREE.Color(dark ? g.lens || '#2b2d30' : '#ffffff');
  return atmo(new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: dark ? g.tint ? Math.min(0.95, g.tint * 0.62) : 0.86 : 0.13, roughness: 0.06, metalness: dark ? 0.35 : 0, clearcoat: 1, clearcoatRoughness: 0.03, emissive: col.clone().multiplyScalar(dark ? 0.12 : 0), depthWrite: false, side: THREE.DoubleSide }), 'person-glass' + (dark ? 'd' : ''));
}

/* ---------- hair ---------- */
export const MIX = { none: 'One colour', tips: 'Coloured tips', roots: 'Dark roots', streaks: 'Streaks', front: 'Front locks' };
// h: { color, color2, mix, grey }, soft: lay the colour on without parting it (brows)
export function hairMat(it, look, o = {}) {
  const tex = Wd.texture(it.tex?.m, o.div), h = look.hair || {}, base = lin(o.color || rgb(h.color || '#3a2a1e')), grey = o.grey ?? Math.min(1, h.grey || 0), mode = o.plain ? 0 : { tips: 1, roots: 2, streaks: 3, front: 4 }[h.mix] || 0;
  const U = { uHair: { value: base }, uHair2: { value: new THREE.Color(h.color2 || '#c8a46a') }, uGrey: { value: grey }, uMode: { value: mode }, uStreak: { value: o.streak || 0 }, uHx: { value: new THREE.Vector4(o.plain || !h.tip ? 0 : 1, h.tipAt ?? 0.55, o.plain ? 0 : h.streakA || 0, h.shine ?? 0.5) }, uTipC: { value: new THREE.Color(h.tip || '#53351f') }, uStrC: { value: new THREE.Color(h.streakC || '#c89d5e') }, uCutOn: { value: o.cut ? 1 : 0 }, uRich: { value: +(o.rich || 0) }, uFadeY: { value: new THREE.Vector2(...(o.fade || [9, 10])) } };
  // soft: a second, see-through pass for the fine ends that the solid pass cuts off
  const m = new THREE.MeshStandardMaterial(o.soft ? { map: tex, roughness: 0.62, side: THREE.DoubleSide, transparent: true, depthWrite: false } : { map: tex, roughness: 0.62, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
  return atmo(m, 'person-hair2' + (o.soft ? 's' : ''), (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute float aAO, aAlong, aLock; attribute vec3 aHead; attribute vec2 aCut; varying vec2 vCut; varying float vAO, vAlong, vLock; varying vec3 vHead, vDown, vFp;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vAO = aAO; vAlong = aAlong; vLock = aLock; vHead = aHead; vCut = aCut; vFp = position;`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n { vec3 dn = vec3(aHead.x*0.35, -1.0, aHead.z*0.35 - 0.25*step(0.0, aHead.y));\n #ifdef USE_SKINNING\n dn = vec4(skinMatrix*vec4(dn, 0.0)).xyz;\n #endif\n vDown = normalMatrix*dn; }');
    sh.fragmentShader = `varying float vAO, vAlong, vLock; varying vec3 vHead, vDown, vFp; uniform vec2 uFadeY; uniform float uRich; uniform vec3 uHair, uHair2, uTipC, uStrC; uniform vec4 uHx; uniform float uGrey, uMode, uStreak, uCutOn; float hrK; varying vec2 vCut;\n` + sh.fragmentShader
      .replace('clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0)', 'min(1.0, 0.4 + abs(dot(normal, normalize(vViewPosition))))')      // these normals lean away from the head, not towards the eye: no sky rim on them
      .replace('#include <map_fragment>', `if (uCutOn > 0.5 && max(vCut.x, vCut.y) < 0.0) discard;
        { vec4 hm = texture2D(map, vMapUv); ${o.soft ? 'if (hm.a > 0.6 || hm.a < 0.03) discard; ' : ''}float th = atan(vHead.x, vHead.z), st = cs_n(vec2(th*9.0, vHead.y*5.0)), fine = cs_n(vec2(th*95.0 + vHead.y*4.0, vHead.y*3.5 + st*2.0));
          vec3 c = uHair; float w = 0.0;
          if (uMode > 0.5 && uMode < 1.5) w = smoothstep(0.42, 0.85, vAlong + (st-0.5)*0.22); else if (uMode > 1.5 && uMode < 2.5) w = 1.0 - smoothstep(0.12, 0.42, vAlong + (st-0.5)*0.16);
          else if (uMode > 2.5 && uMode < 3.5) w = smoothstep(0.42, 0.72, hm.r*0.72 + fine*0.34)*(0.35 + 0.65*smoothstep(0.3, 0.62, cs_n(vec2(vLock*31.0 + th*7.0, vHead.y*0.3 + vLock*7.0))))*0.9; else if (uMode > 3.5) w = smoothstep(0.62, 0.45, abs(abs(th)-0.75))*smoothstep(0.0, 0.25, vAlong);
          c = mix(c, uHair2, w); if (uHx.x > 0.5) c = mix(c, uTipC, smoothstep(uHx.y-0.28, uHx.y+0.28, vAlong)); if (uHx.z > 0.001) c = mix(c, uStrC, smoothstep(1.0-uHx.z*0.75, 1.05-uHx.z*0.45, cs_n(vec2(vLock*61.0 + th*24.0, vHead.y*0.6 + vLock*5.0))));
          c = mix(c, vec3(0.56, 0.55, 0.52), smoothstep(1.0-uGrey, 1.45-uGrey, 0.55*fine + 0.3*hm.r + 0.3*st)*0.96);
          if (uStreak > 0.0) c = mix(c, vec3(0.5, 0.49, 0.46), uStreak*smoothstep(0.24, 0.05, abs(vHead.x) + (fine-0.5)*0.12)*(0.45+0.55*hm.r));
          hrK = hm.r; c *= mix(pow(0.42 + 1.16*hm.r, 1.5)*(0.86 + 0.28*fine), (0.10 + 0.95*hm.r*hm.r + 0.22*hm.r)*(0.62 + 0.76*fine), min(uRich, 1.0)); if (uRich > 1.5) c *= 0.95 + 0.35*hm.r;
          if (vFp.y > uFadeY.x) hm.a *= smoothstep(0.42, 0.6, 1.0 - (vFp.y-uFadeY.x)/(uFadeY.y-uFadeY.x) + (cs_n(vec2(vFp.z*2300.0+vFp.x*600.0, vFp.y*260.0))*0.6 + cs_n(vec2(vFp.z*4200.0, vFp.y*700.0))*0.4 - 0.5)*1.05); c *= 0.34 + 0.66*vAO; diffuseColor.rgb *= c; diffuseColor.a *= hm.a; }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); { vec3 ve = normalize(vViewPosition); float nv = dot(normal, ve); if (nv < 0.15) normal = normalize(normal + ve*(0.15 - nv)*1.3); } vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 T0 = vDown - normal*dot(vDown, normal); float lie = smoothstep(0.12, 0.55, length(T0)); vec3 T = normalize(T0 + normal*(hrK-0.5)*0.55 + 1e-4), V = normalize(vViewPosition); vec3 tone = mix(mix(vec3(1.0), diffuseColor.rgb*3.0 + 0.12, 0.7), (diffuseColor.rgb*4.0 + 0.03)*(0.3 + 1.6*hrK*hrK), step(0.5, uRich));      // light runs along the strands
          #if NUM_DIR_LIGHTS > 0
          { vec3 Hh = normalize(directLight.direction + V); float th1 = dot(T, Hh), sp = pow(max(0.0, 1.0 - th1*th1), 26.0), wrap = smoothstep(-0.25, 0.4, dot(normal, directLight.direction)); reflectedLight.directSpecular += directLight.color*tone*sp*wrap*(0.02+0.18*uHx.w)*vAO*lie*(0.4+hrK); }
          #endif
          { vec3 Hh = normalize(vec3(0.0, 0.7, 0.35) + V); float th1 = dot(T, Hh); reflectedLight.indirectSpecular += tone*pow(max(0.0, 1.0 - th1*th1), 14.0)*0.022*vAO*lie*hrK; }
          if (uRich > 0.5) { reflectedLight.directSpecular = min(reflectedLight.directSpecular*(0.2+1.2*hrK*hrK), diffuseColor.rgb*0.55 + 0.03 + 0.05*uHx.w); reflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular*(0.1+0.55*hrK*hrK), diffuseColor.rgb*0.35 + 0.012); } }`);
  });
}
// brows laid hair by hair
export const strandMat = (color, blink, far) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }), 'person-strands' + (blink ? 'b' : '') + (far ? 'f' : ''), ((s) => { if (far) s.fragmentShader = s.fragmentShader.replace('void main() {', `void main() {\n if (length(vViewPosition) > ${far.toFixed(1)}) discard;`); s.fragmentShader = s.fragmentShader.replace('clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0)', '1.0').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.15; reflectedLight.indirectSpecular *= 0.0;'); if (!blink) return; s.uniforms.uBlink = blink; s.vertexShader = 'attribute vec3 aLid; uniform float uBlink;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += aLid*uBlink;'); }));
// brows and lashes: thin cards that melt into the skin
export function wispMat(it, color, opacity, div, blink, under) {
  const m = new THREE.MeshStandardMaterial({ map: Wd.texture(it.tex.m, 1), color, transparent: true, opacity, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  return atmo(m, 'person-wisp' + (under ? 'u' : ''), (sh) => { if (under) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.a *= mix(0.3, 1.0, smoothstep(1.4, 2.6, length(vViewPosition)));'); sh.uniforms.uBlink = blink || { value: 0 }; sh.vertexShader = 'attribute vec3 aLid; uniform float uBlink;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += aLid*uBlink;'); sh.fragmentShader = sh.fragmentShader.replace('clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0)', '1.0').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;'); });      // no shine: a bright edge on a lash reads as a white dash
}

/* ---------- where a hat's edge runs: angle round the head (0 = face) to height over the skull centre, on this head ---------- */
export function hatLine(look, it, M, k) {
  const kind = look.hat?.kind; if (!kind || kind === 'none') return null;
  if (it) { const n = it.line.length, rd = (A) => (a) => { const f = ((a / (2 * Math.PI) + 0.5) * n - 0.5 + n) % n, i = Math.floor(f), u = f - i; return (A[i % n] * (1 - u) + A[(i + 1) % n] * u) * k; }; return { lo: rd(it.line), hi: rd(it.ltop), open: !!it.open }; }
  const f = region('hat', look, M), L = M.L.skull;                    // the older hats are regions of the scalp: find their edge
  const edge = (a, from, to) => { for (let y = from; from < to ? y < to : y > to; y += from < to ? 0.004 : -0.004) if (f(Math.sin(a) * 0.078, L.y + y, L.z + Math.cos(a) * 0.095, 1) > 0) return y; return from < to ? 0.1 : -0.1; };
  const lo = [], hi = []; for (let i = 0; i < 72; i++) { const a = (i + 0.5) / 72 * 2 * Math.PI - Math.PI; lo.push(edge(a, -0.09, 0.1)); hi.push(kind === 'headband' ? edge(a, 0.1, -0.09) : 0.14); }
  return hatLine(look, { line: lo, ltop: hi, open: kind === 'headband' }, M, k);
}

// lay a hairstyle on this head. X: { D, P (body), over (body with clothes), piv, look, M, hat: hatLine() }
export function fitHair(it, X) {
  const { D, P, over, piv, look, hat } = X, h = look.hair || {}, nv = it.nv, pos = Wd.place(it, P), eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), top = point(P, 'top', new THREE.Vector3());
  const C = new THREE.Vector3(0, (eL.y + eR.y) / 2 + 0.025, eL.z - 0.075), jawY = point(P, 'jaw', new THREE.Vector3()).y, coll = collider(over, D, piv, null, C.z, jawY), ry = Math.max(0.07, top.y - C.y), earY = C.y - 0.03;
  let y0 = 9, y1 = -9, x1 = 0; for (let v = 0; v < nv; v++) { y0 = Math.min(y0, pos[v * 3 + 1]); y1 = Math.max(y1, pos[v * 3 + 1]); }
  const hangs = y0 < jawY - 0.03, len = h.len ?? 0.5, vol = h.vol ?? 0, stretch = len < 0.5 ? 0.55 + 0.9 * len : 1 + (len - 0.5) * 1.1, thick = (1 + vol * 0.55) * (hangs ? 1 : 0.7 + 0.6 * len), wide = 1 + vol * 0.16;
  const cut = hat ? new Float32Array(nv * 2) : null, along = new Float32Array(nv), headA = new Float32Array(nv * 3), hw = new Float32Array(nv), R0 = coll.radius(C.y, Math.PI / 2) || 0.078, Z0 = coll.radius(C.y, 0) || 0.095;
  const out0 = new Float32Array(nv);
  for (let v = 0; v < nv; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; const dx = x, dy = y - C.y, dz = z - C.z, rho = Math.hypot(dx, dy, dz) || 1e-5, a = Math.atan2(dx, dz);
    // thickness over the skull: a rounded head above ear height, and straight down from there
    const ux = dx / rho, uy = dy / rho, uz = dz / rho, r = Math.hypot(dx, dz);
    if (y > jawY - 0.04) {
      const w = ss(jawY - 0.04, jawY + 0.03, y);
      if (dy > 0) { const s0 = 1 / Math.sqrt((ux / R0) ** 2 + (uz / Z0) ** 2 + (uy / ry) ** 2), ex = rho - s0; out0[v] = Math.max(0, ex); if (ex > 0) { const k = (s0 + ex * thick) / rho; x = dx * k; y = C.y + dy * k; z = C.z + dz * k; } }
      else { const R = 1 / Math.sqrt((Math.sin(a) / R0) ** 2 + (Math.cos(a) / Z0) ** 2) * (1 + dy * 1.2), ex = r - R; out0[v] = Math.max(0, ex); if (ex > 0) { const k = (R + ex * (1 + (thick - 1) * w)) / r; x = dx * k; z = C.z + dz * k; } }
    } else { out0[v] = 0.05; }
    if (hangs && y < earY) { const w = ss(0, 0.12, earY - y); x *= 1 + (wide - 1) * w; z = piv.neck.z + (z - piv.neck.z) * (1 + (wide - 1) * w); y = earY + (y - earY) * (stretch < 1 ? stretch + (1 - stretch) * (1 - ss(0, 0.1, earY - y)) : stretch); }
    // under a hat: pressed to the head at its edge, and cut away above it
    if (hat) {
      const lo = hat.lo(a), hi = hat.hi(a), e = y - C.y, r2 = Math.hypot(x, z - C.z), R = (coll.radius(y, a) || R0) - 0.002;
      const near = hat.open ? 1 - Math.max(ss(0, 0.035, lo - e), ss(0, 0.03, e - hi)) : 1 - ss(0.004, 0.06, lo - e), lim = R + 0.003 + (1 - near) * 0.08;
      if (near > 0 && e > -0.12 && r2 > lim) { x *= lim / r2; z = C.z + (z - C.z) * lim / r2; }
      cut[v * 2] = Math.min(lo + 0.006 - e, y > jawY ? (Math.abs(a) - 0.64) * 0.09 : 1);      // nothing hangs in the eyes from under a hat
       cut[v * 2 + 1] = hat.open ? e - hi + 0.007 : -1;
    }
    if (h.wide || h.deep || h.up) { x *= 1 + (h.wide || 0) * 0.14; z = C.z + (z - C.z) * (1 + (h.deep || 0) * 0.14); if (!hat) y += (h.up || 0) * 0.012; }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; x1 = Math.max(x1, out0[v]);
  }
  // off the neck, collar and shoulders
  const mv = new Float32Array(nv * 3), q = new THREE.Vector3();
  const clear = (m) => { for (let v = 0; v < nv; v++) { const y = pos[v * 3 + 1]; if (y > jawY + 0.015) { mv[v * 3] = mv[v * 3 + 1] = mv[v * 3 + 2] = 0; continue; } q.set(pos[v * 3], y, pos[v * 3 + 2]); coll(q, m * ss(jawY + 0.015, jawY - 0.03, y)); mv[v * 3] = q.x - pos[v * 3]; mv[v * 3 + 1] = q.y - y; mv[v * 3 + 2] = q.z - pos[v * 3 + 2]; } };
  if (y0 < jawY) for (const [m, its] of [[0.01, 6], [0.006, 2], [0.004, 0]]) {
    clear(m);
    for (let r = 0; r < its; r++) { const c = mv.slice(); for (let v = 0; v < nv; v++) { const a = it.adjS[v], b = it.adjS[v + 1]; if (a === b) continue; for (let o = 0; o < 3; o++) { let s = 0; for (let k = a; k < b; k++) s += c[it.adj[k] * 3 + o]; mv[v * 3 + o] = c[v * 3 + o] * 0.35 + s / (b - a) * 0.65; } } }
    for (let i = 0; i < mv.length; i++) pos[i] += mv[i];
  }
  // light it as a mass of hair rather than as single cards: normals lean away from the head
  const nor = Wd.normals(it, pos), yB = Math.min(jawY, y0), lowY = hangs ? earY + (y0 - earY) * stretch : y0;
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], t = ss(jawY - 0.02, jawY + 0.05, y), cz = piv.neck.z + (C.z - piv.neck.z) * t;
    let ox = x, oy = Math.max(-0.02, y - C.y) * 0.9 * t, oz = z - cz; const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
    const s = nor[v * 3] * ox + nor[v * 3 + 1] * oy + nor[v * 3 + 2] * oz < 0 ? -1 : 1, b = 0.62; let nx = nor[v * 3] * s * (1 - b) + ox * b, ny = nor[v * 3 + 1] * s * (1 - b) + oy * b, nz = nor[v * 3 + 2] * s * (1 - b) + oz * b; const m = Math.hypot(nx, ny, nz) || 1;
    nor[v * 3] = nx / m; nor[v * 3 + 1] = ny / m; nor[v * 3 + 2] = nz / m;
    headA[v * 3] = x / 0.1; headA[v * 3 + 1] = (y - C.y) / 0.1; headA[v * 3 + 2] = (z - C.z) / 0.1;
    along[v] = hangs ? clamp((y1 - 0.02 - y) / (y1 - 0.02 - lowY), 0, 1) : clamp(out0[v] / (x1 || 1), 0, 1);
    hw[v] = hangs ? 0.95 * ss(earY - 0.01, Math.min(lowY, earY - 0.2), y) : 0;
  }
  return { pos, nor, cut, along, headA, hw, hangs, jawY, C };
}
// long hair follows the chest and back as much as the head, so turning the head does not sweep it through the shoulders
export function hairSkin(it, D, pos, jawY) {
  const n = it.nv, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), B = D.boneIndex; for (let v = 0; v < n; v++) { const t = ss(jawY + 0.01, jawY - 0.16, pos[v * 3 + 1]) * 0.86; si[v * 4] = B.head; si[v * 4 + 1] = B.neck; si[v * 4 + 2] = B.spine3; sw[v * 4] = 1 - t; sw[v * 4 + 1] = t * 0.3; sw[v * 4 + 2] = t * 0.7; } return { si, sw };
}

// a beard: longer beards are pulled down from the chin and laid on the chest
export function fitBeard(it, X) {
  const { D, P, over, piv, look } = X, nv = it.nv, pos = Wd.place(it, P), eL = point(P, 'eye.L', new THREE.Vector3()), C = new THREE.Vector3(0, eL.y + 0.025, eL.z - 0.075), jawY = point(P, 'jaw', new THREE.Vector3()).y, len = look.beard?.len ?? 0.4;
  const L = D.feat.L, m0 = L.mouth.y - L.eyeL.y, mouthY = eL.y + m0 * (eL.y - jawY) / (L.eyeL.y - L.jaw.y), yS = mouthY - 0.02, k = it.long ? it.long * (0.6 + len * 0.8) : 0.72 + len * 0.7; let y0 = 9;
  for (let v = 0; v < nv; v++) { const y = pos[v * 3 + 1]; if (y < yS) { const t = yS - y, f = ss(0, 0.03, t); pos[v * 3 + 1] = yS - t * (1 + (k - 1) * f); if (it.long) pos[v * 3] *= 1 + 0.25 * f * Math.min(1, (it.long - 1) * 0.5); } y0 = Math.min(y0, pos[v * 3 + 1]); }
  const coll = collider(over, D, piv, null, C.z, jawY), q = new THREE.Vector3(), hw = new Float32Array(nv), headA = new Float32Array(nv * 3), along = new Float32Array(nv);
  if (y0 < jawY - 0.02) { const mv = new Float32Array(nv * 3); for (const its of [8, 2, 0]) { for (let v = 0; v < nv; v++) { const y = pos[v * 3 + 1]; q.set(pos[v * 3], y, pos[v * 3 + 2]); if (y < jawY - 0.025) { const a = Math.atan2(q.x, q.z - coll.cz(y)), R = coll.radius(y, a) + 0.007, r = Math.hypot(q.x, q.z - coll.cz(y)); if (R > 0.02 && r < R) q.z += (R - r) * 1.05; } mv[v * 3 + 2] = q.z - pos[v * 3 + 2]; }
    for (let r = 0; r < its; r++) { const c = mv.slice(); for (let v = 0; v < nv; v++) { const a = it.adjS[v], b = it.adjS[v + 1]; if (a === b) continue; let s = 0; for (let i = a; i < b; i++) s += c[it.adj[i] * 3 + 2]; mv[v * 3 + 2] = Math.max(c[v * 3 + 2] * 0.8, c[v * 3 + 2] * 0.4 + s / (b - a) * 0.6); } }
    for (let v = 0; v < nv; v++) pos[v * 3 + 2] += mv[v * 3 + 2]; } }
  const nor = Wd.normals(it, pos);
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], l0 = Math.hypot(x, z - C.z + 0.02) || 1, ox = x / l0, oy = -0.15, oz = (z - C.z + 0.02) / l0, s = nor[v * 3] * ox + nor[v * 3 + 1] * oy + nor[v * 3 + 2] * oz < 0 ? -1 : 1, b = 0.55, nx = nor[v * 3] * s * (1 - b) + ox * b, ny = nor[v * 3 + 1] * s * (1 - b) + oy * b, nz = nor[v * 3 + 2] * s * (1 - b) + oz * b, m = Math.hypot(nx, ny, nz) || 1;
    nor[v * 3] = nx / m; nor[v * 3 + 1] = ny / m; nor[v * 3 + 2] = nz / m; headA[v * 3] = x / 0.1; headA[v * 3 + 1] = (y - C.y) / 0.1; headA[v * 3 + 2] = (z - C.z) / 0.1;
    along[v] = clamp((yS - y) / Math.max(0.02, yS - y0), 0, 1); hw[v] = y0 < jawY - 0.04 ? 0.9 * ss(jawY + 0.005, Math.min(y0, jawY - 0.1), y) : 0;
  }
  return { pos, nor, along, headA, hw, jawY, hangs: y0 < jawY - 0.04 };
}
export const hairExtra = (h, it) => ({ aAlong: [1, h.along], aLock: [1, it.lock || new Float32Array(it.nv)], aHead: [3, h.headA], hw: [1, h.hw], ...(h.cut ? { aCut: [2, h.cut] } : {}) });
export const browColor = (look) => { const h = mix3(rgb(look.hair?.color || '#3a2a1e'), [40, 30, 24], 0.3); return lin(look.browColor ? rgb(look.browColor) : mix3(h, [176, 174, 168], (look.hair?.grey || 0) * 0.75)); };
export const beardColor = (look) => look.beard?.color ? rgb(look.beard.color) : mix3(rgb(look.hair?.color || '#3a2a1e'), [0, 0, 0], 0.08);
export { hairColor };
