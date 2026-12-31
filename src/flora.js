// The plant and rock generator. Trees are grown limb by limb and dressed with sprays of real scanned leaves (tools/foundry/sprays.py);
// ferns, weeds, rocks and dead wood are photoscans cut down to game size (tools/foundry/scans.mjs).
// Every species comes in variants, every variant in levels of detail:  S[name] = { v: [{ lods: [[{ geo, mat }]], reach, h, cell }], far: [end of each level in metres] }
import * as THREE from 'three';
import { rng, file } from './util.js';
import SCANS from '../data/scans.json';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const lerp1 = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.s = []; }      // s: the sprays, see thinned()
  vert(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); if (this.g) g.setAttribute('aGrow', new THREE.BufferAttribute(this.g, 4));
    return g;
  }
}
// a branch or trunk swept along points; rad(t, angle) lets trunks flare into roots
function tube(b, pts, rad, radial, segs, { vs = 0.4, around, shade = 1, dark = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts), F = curve.computeFrenetFrames(segs, false), len = curve.getLength(), base = b.p.length / 3, P = V(0, 0, 0), n = V(0, 0, 0);
  around ??= Math.max(1, Math.round(rad(0.3, 0) * 5));
  for (let k = 0; k <= segs; k++) {
    const t = k / segs; curve.getPoint(t, P);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2; n.copy(F.normals[k]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[k], Math.sin(a));
      const r = rad(t, a); b.vert(P.x + n.x * r, P.y + n.y * r, P.z + n.z * r, n.x, n.y, n.z, j / radial * around, t * len * vs, shade * (dark ? 1 - dark * (1 - sm(0, 0.12, t)) : 1));
    }
  }
  const w = radial + 1;
  for (let k = 0; k < segs; k++) for (let j = 0; j < radial; j++) { const a = base + k * w + j; b.i.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
}
// one leafy spray: a card that starts at o, runs along dir and droops; its normal follows the crown so the tree is lit as a volume
const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), Q = V(0, 0, 0);
function spray(b, o, dir, roll, len, wid, cell, droop, shade, nrm, rows = 2, tent = 0) {
  Y.copy(dir).normalize(); X.crossVectors(Y, UP); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize().applyAxisAngle(Y, roll); Z.crossVectors(X, Y);
  const u0 = (cell & 1) * 0.5 + 0.004, v0 = (cell & 2 ? 0 : 0.5) + 0.002, U = 0.492, W = 0.494, cols = tent ? 2 : 1, base = b.p.length / 3, i0 = b.i.length;
  for (let k = 0; k <= rows; k++) {
    const t = k / rows, s = typeof shade === 'function' ? shade(t) : shade;
    for (let j = 0; j <= cols; j++) {
      const q = j / cols - 0.5; Q.copy(o).addScaledVector(Y, len * t).addScaledVector(X, wid * q); Q.y -= droop * len * t * t; if (tent) Q.addScaledVector(Z, (Math.abs(q) * -2 + 0.5) * tent * wid);
      b.vert(Q.x, Q.y, Q.z, nrm.x + X.x * q * 0.5, nrm.y, nrm.z + X.z * q * 0.5, u0 + U * (q + 0.5), v0 + W * t, s);
    }
  }
  const w = cols + 1; for (let k = 0; k < rows; k++) for (let j = 0; j < cols; j++) { const a = base + k * w + j; b.i.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  b.s.push({ v: base, n: (rows + 1) * w, w, i0, i1: b.i.length, o: [o.x + Y.x * len * 0.5, o.y + Y.y * len * 0.5 - droop * len * 0.25, o.z + Y.z * len * 0.5] });
}
// Far away a plant needs fewer leaves, but it must not change shape on the way. So one spray in `every` is kept and slowly grows, while the others
// shrink into their twigs one after another (aGrow, read by the leaf shader). At the far end of that only the kept ones are left, and the simpler
// level is exactly those: the hand-over cannot be seen. Round crowns grow every spray from its middle; needles, grass and painted plants only get wider
function thinned(b, every, k, round) {
  const nv = b.p.length / 3, g = b.g = new Float32Array(nv * 4), L = new Builder(); for (let i = 0; i < nv; i++) g[i * 4 + 3] = 1;
  b.s.forEach((s, q) => {
    const keep = q % every === 0, h = 0.02 + 0.98 * ((q * 0.618034) % 1), at = L.p.length / 3;
    for (let i = 0; i < s.n; i++) {
      const v = (s.v + i) * 3, row = s.v + i - (i % s.w), mid = row + (s.w >> 1), c = round ? s.o : s.w === 2 ? [0, 1, 2].map((a) => (b.p[row * 3 + a] + b.p[row * 3 + 3 + a]) / 2) : [b.p[mid * 3], b.p[mid * 3 + 1], b.p[mid * 3 + 2]], o = (s.v + i) * 4;
      const e = keep ? c : s.o; g[o] = e[0]; g[o + 1] = e[1]; g[o + 2] = e[2]; g[o + 3] = keep ? k : -h;
      if (keep) { for (let a = 0; a < 3; a++) { L.p.push(c[a] + (b.p[v + a] - c[a]) * k); L.n.push(b.n[v + a]); L.c.push(b.c[v + a]); } L.u.push(b.u[(s.v + i) * 2], b.u[(s.v + i) * 2 + 1]); }
    }
    if (keep) for (let i = s.i0; i < s.i1; i++) L.i.push(b.i[i] - s.v + at);
  });
  return L;
}
const ang = (a, up) => V(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));

/* ---------- broadleaf trees ---------- */
function hardwood(o, seed) {
  const r = rng(seed), W = [new Builder(), new Builder()], L = [new Builder(), new Builder()], rd0 = (L[0].round = true), H = o.h, R = o.rad, cb = o.crown, C = V(0, H * (cb + (1 - cb) * 0.5), 0), ry = H * (1 - cb) * 0.62, rx = o.spread * 1.25;
  const lean = V((r() - 0.5) * o.lean * 2, 0, (r() - 0.5) * o.lean * 2), pts = []; let wx = 0, wz = 0;
  for (let k = 0; k <= 6; k++) { const t = k / 6; if (k > 1) { wx += (r() - 0.5) * o.gnarl; wz += (r() - 0.5) * o.gnarl; } pts.push(V(lean.x * t + wx, k ? H * 0.94 * t : -0.5, lean.z * t + wz)); }
  const trunk = new THREE.CatmullRomCurve3(pts), lobes = 3 + (r() * 3 | 0), ph = r() * 7, bump = r() * 7;
  const rad = (t, a) => { const y = Math.max(0, t * H * 0.94), fl = Math.exp(-y / (R * 2.4)) * o.flare; return R * (1 - 0.8 * Math.pow(t, 0.85)) * (1 + 0.05 * Math.sin(a * 3 + y * 0.8 + bump)) + R * fl * (0.45 + 0.75 * Math.pow(0.5 + 0.5 * Math.cos(a * lobes + ph), 2)); };
  tube(W[0], pts, rad, 12, 16, { vs: 0.34, dark: 0.45, around: Math.max(1, Math.round(R * 6)) }); tube(W[1], pts, rad, 6, 6, { vs: 0.34, dark: 0.45, around: Math.max(1, Math.round(R * 6)) });
  const shadeAt = (p) => { const d = Math.hypot((p.x - lean.x * 0.7) / rx, (p.y - C.y) / ry, (p.z - lean.z * 0.7) / rx); return (0.34 + 0.72 * sm(0.25, 1.0, d)) * (0.74 + 0.3 * sm(-0.9, 0.7, (p.y - C.y) / ry)); };
  const nrm = (p) => V((p.x - lean.x * 0.7) / rx, (p.y - C.y) / ry * 0.75 + 0.5, (p.z - lean.z * 0.7) / rx).normalize();
  const perch = (W[0].perch = []);                               // where a bird can sit: points along the big limbs { x, y, z on the bark, r, a: way the limb runs }
  let n1 = 0; const leafy = (p, d, big = 1) => {
    const n = nrm(p), s = shadeAt(p), ln = o.spray * (0.8 + r() * 0.45) * big;
    spray(L[0], p, d, (r() - 0.5) * 1.5, ln, ln, r() * 4 | 0, 0.12 + r() * 0.3, (t) => s * (0.8 + 0.25 * t), n, 2);
    if (n1++ % o.thin === 0) { const k = ln * o.fat; spray(L[1], p.clone().addScaledVector(d, -k * 0.2), d, (r() - 0.5) * 1.6, k, k, r() * 4 | 0, 0.15, s * 0.97, n, 1); }
  };
  const limb = (from, a, up, len, r0, depth) => {
    const mid = from.clone().addScaledVector(ang(a, up - 0.12), len * 0.5).add(V((r() - 0.5) * len * 0.16, 0, (r() - 0.5) * len * 0.16)), end = mid.clone().addScaledVector(ang(a + (r() - 0.5) * 0.7, up + 0.22), len * 0.52), P = [from, mid, end];
    tube(W[0], P, (t) => r0 * (1 - 0.78 * t) + 0.004, depth ? 4 : 6, depth ? 3 : 5, { shade: 0.8, around: 1 }); if (!depth) tube(W[1], P, (t) => r0 * 1.15 * (1 - 0.7 * t) + 0.01, 3, 2, { shade: 0.75, around: 1 });
    const c = new THREE.CatmullRomCurve3(P), dir = (t) => c.getTangent(t);
    if (!depth) {
      for (const t of [0.3, 0.5, 0.68]) { const p = c.getPoint(t), q = c.getTangent(t), rr = r0 * (1 - 0.78 * t) + 0.004; if (Math.abs(q.y) < 0.86) perch.push({ x: p.x, y: p.y + rr * Math.sqrt(1 - q.y * q.y), z: p.z, r: rr, a: Math.atan2(q.x, q.z) }); }
      const n = Math.max(2, Math.round(len * o.subs)); for (let i = 0; i < n; i++) { const t = 0.28 + 0.66 * (i + r() * 0.5) / n, q = i % 2 ? 1 : -1; limb(c.getPoint(t), a + q * (0.6 + r() * 0.5), up * 0.6 + (r() - 0.35) * 0.55, len * (0.5 - 0.24 * t) * (0.8 + r() * 0.4), r0 * 0.42, 1); }
      for (let i = 0; i < 3; i++) leafy(end, ang(a + (i - 1) * 0.75, up * 0.5 + (r() - 0.3) * 0.6));
    } else {
      const k = Math.max(3, Math.round(len * o.dense)); for (let i = 0; i < k; i++) { const t = 0.3 + 0.7 * (i + r() * 0.6) / k; leafy(c.getPoint(Math.min(1, t)), dir(Math.min(0.99, t)).applyAxisAngle(UP, (i % 2 ? 1 : -1) * (0.3 + r() * 0.7)).add(V(0, (r() - 0.45) * 0.7, 0)).normalize()); }
    }
  };
  let a = r() * 7;
  for (let i = 0; i < o.limbs; i++) {
    const k = i / (o.limbs - 1), t = cb + (0.96 - cb) * k, prof = Math.sin(Math.PI * Math.min(1, 0.24 + k * 0.72)); a += 2.4 + (r() - 0.5) * 0.7;
    limb(trunk.getPoint(Math.min(0.99, t)), a, o.up0 + (o.up1 - o.up0) * k + (r() - 0.5) * 0.2, o.spread * (0.42 + 0.62 * prof) * (0.85 + r() * 0.3), rad(t, 0) * (0.62 - 0.1 * k), 0);
  }
  const top = trunk.getPoint(1); for (let i = 0; i < 7; i++) leafy(top.clone().add(V((r() - 0.5) * 0.6, -r() * 0.8, (r() - 0.5) * 0.6)), ang(i * 0.9 + r(), 0.35 + r() * 0.7));
  // a few dead twigs and stubs low on forest trunks
  for (let i = 0; i < o.stubs; i++) { const t = 0.16 + r() * (cb - 0.14), p = trunk.getPoint(t), A = r() * 7, l = 0.25 + r() * 0.9; tube(W[0], [p, p.clone().addScaledVector(ang(A, 0.35), l * 0.6), p.clone().addScaledVector(ang(A + 0.3, 0.1), l)], (q) => 0.022 * (1 - 0.8 * q), 4, 3, { shade: 0.7, around: 1 }); }
  return [W, L];
}

/* ---------- conifers ---------- */
function conifer(o, seed) {
  const r = rng(seed), W = [new Builder(), new Builder()], L = [new Builder(), new Builder()], D = new Builder(), H = o.h, R = o.rad, pts = [V(0, -0.5, 0), V((r() - 0.5) * 0.14, H * 0.33, (r() - 0.5) * 0.14), V((r() - 0.5) * 0.2, H * 0.68, (r() - 0.5) * 0.2), V(0, H, 0)], c = new THREE.CatmullRomCurve3(pts), ph = r() * 7;
  if (o.shape === 'pine') L[0].round = L[0].pine = true;
  const rad = (t, a) => R * (1 - 0.93 * t) + R * 0.55 * Math.exp(-Math.max(0, t * H) / (R * 2.2)) * (0.5 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(a * 4 + ph), 2));
  tube(W[0], pts, rad, 10, 12, { vs: 0.36, dark: 0.45, around: Math.max(1, Math.round(R * 6)) }); tube(W[1], pts, rad, 5, 4, { vs: 0.36, dark: 0.45, around: Math.max(1, Math.round(R * 6)) });
  const span = H * (1 - o.from), tiers = Math.max(5, Math.round(span / o.gap));
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y = H * o.from + span * k * 0.985, n = o.n + (r() * 2 | 0), prof = o.shape === 'pine' ? Math.sin(Math.PI * Math.min(1, 0.3 + 0.68 * k)) * (0.75 + r() * 0.5) : (1 - k * 0.93) * (0.82 + 0.36 * r()) * (k < 0.12 ? 0.75 + k * 2 : 1);
    for (let i = 0; i < n; i++) {
      if (r() < o.gaps) continue;
      const a = i / n * 6.283 + t * 2.4 + (r() - 0.5) * 0.6, len = Math.max(0.22, o.wide * prof * (0.8 + r() * 0.4)), up = o.up0 + (o.up1 - o.up0) * k + (r() - 0.5) * 0.16, d = ang(a, up), p = c.getPoint(Math.min(1, (y + 0.4) / (H + 0.4))), nn = V(Math.cos(a) * 0.75, 0.62, Math.sin(a) * 0.75).normalize(), s = 0.72 + 0.3 * k;
      const sh = (q) => s * (0.32 + 0.74 * q);
      if (o.shape === 'pine') {                                   // a long bare limb carrying brushes of needles at its end
        const e = p.clone().addScaledVector(d, len); tube(W[0], [p, p.clone().lerp(e, 0.5).add(V(0, -len * 0.04, 0)), e], (q) => 0.02 + R * 0.13 * (1 - q), 4, 3, { shade: 0.75, around: 1 }); tube(W[1], [p, p.clone().lerp(e, 0.5).add(V(0, -len * 0.04, 0)), e], (q) => (0.02 + R * 0.13 * (1 - q)) * 1.15, 3, 1, { shade: 0.75, around: 1 });
        for (let j = 0; j < 4; j++) { const f = 0.45 + j * 0.17, q = p.clone().lerp(e, f), z = o.spray * (0.85 + r() * 0.35); spray(L[0], q, ang(a + (j % 2 ? 0.75 : -0.75) * (j < 3 ? 1 : 0.2), up + 0.25 + r() * 0.3), (r() - 0.5) * 1.2, z, z, r() * 4 | 0, 0.08, (v) => s * (0.55 + 0.45 * v), nn, 2, 0.12); }
        if (i % 2 === 0 || n < 5) { const z = Math.min(len * 1.1, o.spray * 2.3); spray(L[1], p.clone().lerp(e, 0.3), d, (r() - 0.5) * 0.7, z, z, r() * 4 | 0, 0.05, s * 0.9, nn, 1); }
      } else {
        spray(L[0], p, d, (r() - 0.5) * 0.5, len, len * o.fat, r() * 4 | 0, o.droop * (1 - 0.6 * k), sh, nn, 3, 0.16);
        if (len > 1.1) spray(L[0], p.clone().addScaledVector(d, len * 0.3).add(V(0, -0.05, 0)), ang(a + (r() < 0.5 ? 0.55 : -0.55), up - 0.1), (r() - 0.5) * 0.8, len * 0.62, len * 0.6 * o.fat, r() * 4 | 0, o.droop, (q) => s * (0.42 + 0.5 * q), nn, 2, 0.14);
        if ((i + t) % 2 === 0 || k > 0.85) spray(L[1], p, d, (r() - 0.5) * 0.6, len * 1.05, len * o.fat * 1.5, r() * 4 | 0, o.droop * 0.6, sh, nn, 1);
      }
    }
  }
  { const perch = (W[0].perch = [{ x: 0, y: H * 0.985, z: 0, r: 0.03, a: 0, top: 1 }]), pine = o.shape === 'pine'; const q = rng(seed + 5); for (let k = 0; k < 14; k++) { const y = lerp1(o.from + 0.08, 0.93, k / 13) * H, a = q() * 6.283, w = o.wide * (pine ? 0.42 : 0.4 * (1 - y / H) + 0.05), up = o.up0 + (o.up1 - o.up0) * (y / H), p = c.getPoint(Math.min(1, (y + 0.4) / (H + 0.4))); if (w > 0.16 && o.wide > 1) perch.push({ x: p.x + Math.cos(a) * w, y: p.y + Math.sin(up) * w + 0.03, z: p.z + Math.sin(a) * w, r: 0.03, a: Math.atan2(Math.cos(a), Math.sin(a)) }); } }      // the very top, and boughs near the trunk
  for (let i = 0; i < 4; i++) for (const q of L) spray(q, V(0, H - 0.7, 0), ang(i * 1.57 + 0.4, 1.32), 0, 0.95, 0.5, i, 0, 0.95, V(Math.cos(i * 1.57) * 0.6, 0.7, Math.sin(i * 1.57) * 0.6), 1);
  // dead lower branches, broken off at all lengths
  const dead = Math.round(o.from * H * (o.dead ?? 1.6)); for (let i = 0; i < dead; i++) { const y = 0.9 + r() * Math.max(0.2, o.from * H - 0.9), p = c.getPoint((y + 0.4) / (H + 0.4)), A = r() * 7, l = (0.25 + r() * r() * 1.5) * Math.min(1, R * 6), e = p.clone().addScaledVector(ang(A, 0.05 - r() * 0.4), l); tube(D, [p, p.clone().lerp(e, 0.5).add(V(0, 0.05, 0)), e], (q) => 0.018 * (1 - 0.75 * q), 3, 3, { shade: 0.65, around: 1 }); }
  W[0].dead = D; return [W, L];
}

/* ---------- shrubs: crooked stems, sprays at the ends ---------- */
function shrub(o, seed) {
  const r = rng(seed), W = [new Builder(), new Builder()], L = [new Builder(), new Builder()], rd0 = (L[0].round = true); let n1 = 0;
  for (let i = 0; i < o.stems; i++) {
    const a = o.arch ? (r() - 0.5) * 1.1 : i / o.stems * 6.283 + r() * 0.8, reach = o.r * (0.45 + r() * 0.6), h = o.h * (0.62 + r() * 0.42), z0 = o.arch ? (r() - 0.5) * 2.2 : 0;
    const A = V((r() - 0.5) * 0.3 * o.r, -0.25, z0 * 0.5 + (r() - 0.5) * 0.3 * o.r), E = V(Math.cos(a) * reach * (o.arch ? 1.5 : 1), h, z0 + Math.sin(a) * reach), M = A.clone().lerp(E, 0.45).add(V((r() - 0.5) * 0.35 * o.r - (o.arch ? 0.45 : 0), h * 0.16, (r() - 0.5) * 0.35 * o.r)), P = [A, M, E], c = new THREE.CatmullRomCurve3(P);
    tube(W[0], P, (t) => o.stem * (1 - 0.72 * t), 5, 6, { vs: 0.8, shade: 0.72, around: 1 }); tube(W[1], P, (t) => o.stem * 1.2 * (1 - 0.6 * t), 3, 2, { vs: 0.8, shade: 0.7, around: 1 });
    for (let j = 0; j < o.sprays; j++) {
      const t = o.t0 + (1 - o.t0) * (j + r() * 0.6) / o.sprays, p = c.getPoint(Math.min(1, t)), A2 = j * 2.4 + r(), out = V(p.x / o.r * 0.5 + Math.cos(A2) * 0.8, 0, p.z / o.r * 0.5 + Math.sin(A2) * 0.8), d = V(out.x, 0.25 + r() * 0.75, out.z).normalize(), ln = o.spray * (0.75 + r() * 0.5), y = p.y / o.h, s = 0.36 + 0.66 * sm(0.15, 1, y * 0.75 + Math.hypot(p.x, p.z - z0) / o.r * 0.35), nn = V(p.x / o.r * 0.6 + d.x * 0.5, 0.75, (p.z - z0) / o.r * 0.6 + d.z * 0.5).normalize();
      spray(L[0], p, d, (r() - 0.5) * 1.4, ln, ln, r() * 4 | 0, 0.2, (q) => s * (0.72 + 0.32 * q), nn, 2);
      if (n1++ % 2 === 0) spray(L[1], p.clone().addScaledVector(d, -ln * 0.3), d, (r() - 0.5) * 1.4, ln * 1.65, ln * 1.65, r() * 4 | 0, 0.1, s, nn, 1);
    }
  }
  return [W, L];
}
// a clump of grass: cards leaning out from the middle, bent by their own weight
function tuft(n, w, h, seed, rows, lean = 0.35) {
  const b = new Builder(), r = rng(seed);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.5, d = V(Math.cos(a) * lean * (0.5 + r()), 1, Math.sin(a) * lean * (0.5 + r())).normalize(), o = V(Math.cos(a) * 0.07, -0.04, Math.sin(a) * 0.07), k = 0.8 + r() * 0.4; spray(b, o, d, (r() - 0.5) * 0.5, h * k, w * k, i % 4, 0.1 + r() * 0.12, (t) => 0.36 + 0.68 * t, V(Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25).normalize(), rows); }
  return b;
}

/* ---------- photoscans ---------- */
let bin = null;
export async function loadScans() { const r = await fetch(file('assets/gen/scans.bin')); if (!r.ok) throw new Error('scans ' + r.status); bin = await r.arrayBuffer(); }
function scan(name, lod, { scale = 1, cell = -1, rot = null, sy = 1, shade = 0 } = {}) {
  const s = SCANS[name], l = s.lods[Math.min(lod, s.lods.length - 1)], P = new Int16Array(bin, l.p, l.v * 4), N = new Int8Array(bin, l.n, l.v * 4), U = new Uint16Array(bin, l.u, l.v * 2), I = new Uint16Array(bin, l.x, l.i);
  const p = new Float32Array(l.v * 3), n = new Float32Array(l.v * 3), u = new Float32Array(l.v * 2), c = new Float32Array(l.v * 3), v = V(0, 0, 0), k = scale / 32767;
  for (let i = 0; i < l.v; i++) {
    v.set(P[i * 4] * k, P[i * 4 + 1] * k * sy, P[i * 4 + 2] * k); if (rot) v.applyEuler(rot); v.toArray(p, i * 3);
    const t = shade ? 1 - shade * (1 - sm(0, 0.55, v.y / scale)) : 1; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = t;
    v.set(N[i * 4], N[i * 4 + 1] / sy, N[i * 4 + 2]); if (rot) v.applyEuler(rot); v.normalize().toArray(n, i * 3);
    let a = U[i * 2] / 65535, b = U[i * 2 + 1] / 65535; if (cell >= 0) { a = (Math.min(0.996, Math.max(0.004, a)) + (cell & 1)) / 2; b = (Math.min(0.996, Math.max(0.004, b)) + (cell >> 1)) / 2; } u[i * 2] = a; u[i * 2 + 1] = b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1));
  return g;
}

/* ---------- the catalogue ---------- */
export function makeFlora(covers = new Set()) {
  // how a plant of n sprays is thinned down to about m of them
  const thin = (lods) => { if (lods.length < 2) return lods; const out = lods.slice(); lods[0].forEach(([b, mat]) => { if (!b.s?.length || b.s.reduce((q, s) => q + s.n, 0) !== b.p.length / 3) return; const j = lods[1].findIndex(([q, m]) => m === mat && q.s?.length); if (j < 0) return; const every = b.pine ? 2 : Math.max(2, Math.min(3, Math.round(b.s.length / lods[1][j][0].s.length))); out[1] = out[1].slice(); out[1][j] = [thinned(b, every, b.round ? Math.sqrt(every) * 0.9 : Math.min(1.6, every * 0.72), !!b.round), mat]; }); return out; };
  const S = {}; let cell = 0;
  // far: where each level of detail ends (metres, before the quality setting stretches it); imp: takes over as a baked picture after the last one
  const add = (name, variants, far, imp = false) => {
    const perches = variants.map((l) => l[0].map(([b]) => b.perch).find(Boolean) || null); variants = variants.map(thin); S[name] = { far, imp, v: variants.map((lods, vi) => {
      const v = { lods: lods.map((parts) => parts.filter(([b]) => b.p ? b.p.length : b.attributes.position.count).map(([b, mat]) => ({ geo: b.p ? b.geo() : b, mat }))), cell: imp ? (vi ? cell - 1 : cell++) : -1, same: vi > 0, reach: 0, h: 0, perch: perches[vi] };
      for (const { geo } of v.lods[0]) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { v.reach = Math.max(v.reach, Math.hypot(P.getX(i), P.getZ(i))); v.h = Math.max(v.h, P.getY(i)); } }
      v.lods.forEach((parts, k) => { for (const { geo } of parts) { const n = geo.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = k ? far[k - 1] : 0; a[i * 2 + 1] = k < v.lods.length - 1 ? far[k] : imp ? -far[k] : far[k] + (covers.has(name) ? 2000 : 1000); } geo.setAttribute('aLod', new THREE.BufferAttribute(a, 2)); } });
      return v;
    }) };
  };
  const tree = (gen, o, bark, leaf, seeds) => seeds.map((s) => { const [W, L] = gen(o, s); return [[[W[0], bark], ...(W[0].dead ? [[W[0].dead, 'barkPale']] : []), [L[0], leaf]], [[W[1], bark], [L[1], leaf]]]; });
  const HW = { lean: 0.7, gnarl: 0.55, flare: 0.75, subs: 1.5, dense: 3.6, thin: 3, fat: 2.0, stubs: 4 }, T = [24, 58];
  add('oak', tree(hardwood, { ...HW, h: 17, rad: 0.33, crown: 0.42, spread: 3.7, limbs: 11, up0: 0.18, up1: 1.0, spray: 1.05, gnarl: 0.8 }, 'bark', 'oak', [11, 12]), T, true);
  add('maple', tree(hardwood, { ...HW, h: 18.5, rad: 0.3, crown: 0.46, spread: 3.3, limbs: 11, up0: 0.5, up1: 1.15, spray: 1.1 }, 'bark', 'maple', [21, 22]), T, true);
  add('beech', tree(hardwood, { ...HW, h: 14.5, rad: 0.24, crown: 0.3, spread: 3.6, limbs: 12, up0: 0.2, up1: 0.95, spray: 0.98, flare: 0.95 }, 'barkPale', 'beech', [31]), T, true);
  add('birch', tree(hardwood, { ...HW, h: 14, rad: 0.17, crown: 0.42, spread: 2.5, limbs: 11, up0: 0.55, up1: 1.1, spray: 0.9, lean: 1.3 }, 'barkBirch', 'birch', [41]), T, true);
  // tulip poplar: the tallest tree of the southern coves, a bare straight column under a narrow crown; hickory (also ash, cherry, basswood): tall and slim; yellow and sweet birch, aspen
  add('poplar', tree(hardwood, { ...HW, h: 26, rad: 0.33, crown: 0.6, spread: 3.2, limbs: 10, up0: 0.35, up1: 1.15, spray: 1.2, lean: 0.2, gnarl: 0.18, stubs: 5, flare: 0.5 }, 'bark', 'maple', [25]), T, true);
  add('hickory', tree(hardwood, { ...HW, h: 21, rad: 0.25, crown: 0.52, spread: 2.9, limbs: 11, up0: 0.25, up1: 1.1, spray: 1.08, lean: 0.35, gnarl: 0.35, stubs: 6, flare: 0.5 }, 'bark', 'beech', [35]), T, true);
  add('ybirch', tree(hardwood, { ...HW, h: 17, rad: 0.24, crown: 0.4, spread: 3.3, limbs: 11, up0: 0.35, up1: 1.05, spray: 0.98, gnarl: 0.6, flare: 1.0 }, 'barkPale', 'birch', [45]), T, true);
  { const [W, L] = hardwood({ ...HW, h: 17, rad: 0.17, crown: 0.6, spread: 2.2, limbs: 9, up0: 0.5, up1: 1.1, spray: 1, lean: 0, gnarl: 0, stubs: 0, flare: 0.35 }, 74); add('trunk', [[[[W[0], 'bark'], [L[0], 'oak']], [[W[1], 'bark'], [L[1], 'oak']]]], T, true); }     // the blazed tree beside the tread: straight, no twigs in your face. A leafy tree like those above, so it must stay among them (bake.broad)
  add('sapling', tree(hardwood, { ...HW, h: 6.6, rad: 0.065, crown: 0.3, spread: 1.5, limbs: 9, up0: 0.25, up1: 0.95, spray: 0.6, lean: 0.9, gnarl: 0.45, subs: 2.2, dense: 5, flare: 0.4, stubs: 1 }, 'bark', 'beechKeep', [51]), [18, 46], true);
  const bush = (o, leaf, seeds) => seeds.map((s) => { const [W, L] = shrub(o, s); return [[[W[0], 'bark'], [L[0], leaf]], [[W[1], 'bark'], [L[1], leaf]]]; }), B = [13, 44];
  add('azalea', bush({ stems: 6, r: 0.9, h: 2.0, stem: 0.024, sprays: 8, spray: 0.6, t0: 0.35 }, 'azalea', [84]), B, true);
  add('bush', bush({ stems: 7, r: 0.75, h: 1.25, stem: 0.014, sprays: 7, spray: 0.5, t0: 0.25 }, 'bush', [85, 86]), B, true);
  const CF = { shape: 'spruce', n: 5, gap: 0.5, droop: 0.24, fat: 0.62, up0: -0.12, up1: 0.5, gaps: 0.06 };
  add('spruce', tree(conifer, { ...CF, h: 13, rad: 0.21, wide: 2.3, from: 0.2 }, 'barkFir', 'needle', [61]), T, true);
  add('fir', tree(conifer, { ...CF, h: 9.5, rad: 0.14, wide: 1.75, from: 0.1, gap: 0.42 }, 'barkFir', 'needle', [62]), T, true);
  add('tallspruce', tree(conifer, { ...CF, h: 20, rad: 0.3, wide: 2.3, from: 0.46, gap: 0.6 }, 'barkFir', 'needle', [63]), T, true);
  add('hemlock', tree(conifer, { ...CF, h: 16, rad: 0.27, wide: 2.9, from: 0.12, gap: 0.55, droop: 0.38, fat: 0.72, up0: -0.05, up1: 0.35, gaps: 0.12 }, 'barkFir', 'needle', [64]), T, true);
  add('whitepine', tree(conifer, { ...CF, shape: 'pine', h: 23, rad: 0.36, wide: 3.3, from: 0.42, gap: 1.05, n: 4, up0: 0.05, up1: 0.7, spray: 1.35, gaps: 0.1 }, 'barkFir', 'pine', [65]), T, true);
  add('pitchpine', tree(conifer, { ...CF, shape: 'pine', h: 10.5, rad: 0.21, wide: 2.3, from: 0.36, gap: 0.75, n: 3, up0: 0.0, up1: 0.8, spray: 1.1, gaps: 0.16, dead: 2.4 }, 'barkFir', 'pine', [66]), T, true);
  add('pole', tree(hardwood, { ...HW, h: 18, rad: 0.18, crown: 0.66, spread: 2.0, limbs: 8, up0: 0.5, up1: 1.15, spray: 0.95, lean: 0.5, stubs: 9, flare: 0.5 }, 'bark', 'oak', [71]), T, true);
  { const [W] = conifer({ ...CF, h: 11, rad: 0.17, wide: 0.4, from: 0.98, dead: 4.5 }, 72); add('snag', [[[[W[0], 'barkPale'], [W[0].dead, 'barkPale']], [[W[1], 'barkPale']]]], T, true); }
  add('krumm', tree(conifer, { ...CF, h: 2.0, rad: 0.07, wide: 1.25, from: 0.02, gap: 0.17, n: 6, dead: 0 }, 'barkFir', 'needle', [73]), [16, 60], true);
  add('rhodo', bush({ stems: 7, r: 1.6, h: 5.2, stem: 0.075, sprays: 11, spray: 0.82, t0: 0.42, arch: true }, 'rhodo', [81]), [18, 60], true);
  add('laurel', bush({ stems: 6, r: 0.95, h: 1.9, stem: 0.035, sprays: 9, spray: 0.56, t0: 0.3 }, 'laurel', [82, 83]), B, true);
  add('greenrhodo', bush({ stems: 6, r: 1.05, h: 2.0, stem: 0.045, sprays: 8, spray: 0.74, t0: 0.32 }, 'rhodo', [87, 88]), B, true);

  const sc = (name, mat, o) => SCANS[name].lods.map((_, k) => [[scan(name, k, o), mat]]);
  add('fern', ['fern0', 'fern1', 'fern2'].map((n, i) => sc(n, 'fern', { scale: [0.62, 0.58, 0.46][i], sy: 1.35, shade: 0.45 })), [6.5, 17, 90]);
  add('evfern', ['fern0', 'fern2'].map((n, i) => sc(n, 'evfern', { scale: [0.4, 0.3][i], shade: 0.5 })), [6, 15, 90]);
  add('herb', [...['weed0', 'weed1', 'weed2'].map((n, i) => sc(n, 'weed', { scale: [0.3, 0.24, 0.2][i], sy: 1.25, shade: 0.4 })), ...['nettle0', 'nettle1'].map((n, i) => sc(n, 'nettle', { scale: [0.52, 0.36][i], shade: 0.5 }))], [9, 90]);
  { const mk = (n, s) => { const b = new Builder(), r = rng(91); for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.05 + 0.2 * Math.sqrt(i / n); spray(b, V(Math.cos(a) * d, 0.0, Math.sin(a) * d), ang(a + r(), 0.3 + r() * 0.4), (r() - 0.5) * 0.6, s, s, r() * 4 | 0, 0.25, 0.55 + r() * 0.4, V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), 1); } return b; }; add('galax', [[[[mk(11, 0.24), 'galax']], [[mk(4, 0.42), 'galax']]]], [9, 90]); }
  const gr = (mat, w, h, lean) => [0, 1].map((v) => [[[tuft(6, w, h, 101 + v, 3, lean), mat]], [[tuft(3, w * 1.25, h, 111 + v, 1, lean * 0.6), mat]]]);
  add('grass', gr('grass', 0.52, 0.42, 0.42), [10, 90]); add('drygrass', gr('drygrass', 0.72, 0.6, 0.36), [10, 90]); add('meadow', gr('meadow', 0.72, 0.6, 0.36), [10, 90]);

  const RK = [16, 45, 140];
  add('rock', [0, 1, 3].map((i) => sc('rock' + i, 'srock', { cell: i, scale: 1.05, sy: 1.15 })), RK); add('slab', [2, 1].map((i) => sc('rock' + i, 'srock', { cell: i, scale: 1.05, sy: 0.9 })), RK);
  add('mossrock', [0, 1, 2, 3].map((i) => sc('moss' + i, 'smoss', { cell: i, scale: 1.05, sy: 1.0 })), RK); add('stone', [2, 0].map((i) => sc('rock' + i, 'srock', { cell: i, scale: 1.05, sy: 0.75 }).slice(1)), [14, 90]);
  // the high Smokies: boulders and tree feet buried in feather moss, and its loose fronds along the ground
  add('mossmound', [0, 1, 2, 3].map((i) => sc('moss' + i, 'fernrock', { cell: i, scale: 1.05, sy: 1.0 })), RK);
  add('feather', ['fern2', 'fern0'].map((n, i) => [[[scan(n, 2, { scale: [0.16, 0.17][i], sy: 0.75, shade: 0.55 }), 'evfern']]]), [10]);
  add('stick', [0, 1, 2].map((i) => sc('stick' + i, 'swood', { cell: 3, scale: [0.75, 0.62, 0.5][i], rot: new THREE.Euler(0, Math.PI / 2, 0) })), [9, 90]);
  add('log', [sc('log0', 'smosslog', { cell: 0, scale: 2.2 }), sc('log1', 'smosslog', { cell: 1, scale: 2.0 })], RK); add('stump', [sc('stump', 'smosslog', { cell: 2, scale: 0.75, sy: 1.25 })], RK);
  const post = (name, mat, pts, rad, n, segs, o) => { const b = new Builder(); tube(b, pts, () => rad, n, segs, o); for (const s of [0, 1]) { const e = pts[s ? pts.length - 1 : 0], q = pts[s ? pts.length - 2 : 1], ax = e.clone().sub(q).normalize(), u = Math.abs(ax.y) > 0.9 ? V(1, 0, 0) : UP.clone(), v = V(0, 0, 0).crossVectors(ax, u).normalize(), w = V(0, 0, 0).crossVectors(ax, v), c = b.vert(e.x, e.y, e.z, ax.x, ax.y, ax.z, 0.5, 0.5, 0.95); let pr = null; for (let j = 0; j <= n; j++) { const a = j / n * 6.283, p = e.clone().addScaledVector(v, Math.cos(a) * rad).addScaledVector(w, Math.sin(a) * rad), k = b.vert(p.x, p.y, p.z, ax.x, ax.y, ax.z, 0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, 0.75); if (pr !== null) b.i.push(c, k, pr); pr = k; } } add(name, [[[[b, mat]]]], [90]); };
  post('step', 'mosslog', [V(-0.95, 0, 0), V(0, 0.02, 0.02), V(0.95, 0, 0)], 0.11, 10, 5, { vs: 0.6, around: 1 }); post('bogboard', 'plank', [V(-1.05, 0, 0), V(0, 0, 0), V(1.05, 0, 0)], 0.075, 5, 2, { vs: 0.6, around: 1 }); post('root', 'bark', [V(-1.1, -0.05, 0.1), V(-0.4, 0.02, -0.1), V(0.3, 0.015, 0.1), V(1.1, -0.06, -0.1)], 0.05, 7, 9, { vs: 0.7, around: 1 }); post('post', 'bark', [V(0, -0.4, 0), V(0, 0.7, 0), V(0, 1.55, 0)], 0.075, 9, 2, { vs: 0.6, around: 1 });
  { const b = new Builder(), k = [[-0.027, -0.077], [0.027, -0.077], [0.027, 0.077], [-0.027, 0.077]].map(([x, y]) => b.vert(x, y, 0, 0, 0, 1, x * 9 + 0.5, y * 6 + 0.5, 1)); b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); add('blaze', [[[[b, 'blaze']]]], [60]); }
  return { S, cells: cell };
}
