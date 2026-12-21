// More real places on the trail, added with the traditions update: fire towers, the Audie Murphy Monument, the Guillotine, Knife Edge,
// Lehigh Gap, the Pochuck boardwalk, the Trailside Zoo, A.T.C. headquarters, the rungs below Dragon's Tooth and the Nolichucky washout.
// Likenesses from written descriptions. Local space: +z is up the trail, +x the side that falls away (see buildSite in landmarks.js).
import * as THREE from 'three';
import * as D from './data.js';
import { box, cyl, crag, label, tinted, plain } from './landmarks.js';
import { atmo } from './sky.js';
import { finder } from './fontana.js';
import { Kit, house, sign, mats, tex } from './damascus.js';
import { bear, reedClump } from './critters.js';
import { smooth, clamp } from './util.js';

const text = (c, lines, w, h, bg, fg, x, y, z, ry = Math.PI) => { const p = label(lines, w, h, bg, fg); p.position.set(x, y, z); p.rotation.y = ry; c.G.add(p); return p; };
// work in plain scene coordinates inside a site's (mirrored) group
const plainRoot = (c) => { const r = new THREE.Group(); c.G.updateMatrix(); r.matrixAutoUpdate = false; r.matrix.copy(c.G.matrix).invert(); c.G.add(r); return r; };
const pathLine = (s0, s1, st) => { const l = []; for (let s = s0; s <= s1; s += st) { const a = D.pathPos(s - 4, {}), b = D.pathPos(s + 4, {}), p = D.pathPos(s, {}), n = Math.hypot(b.x - a.x, b.z - a.z) || 1; l.push({ x: p.x, y: p.y, z: p.z, tx: (b.x - a.x) / n, tz: (b.z - a.z) / n }); } return l; };

// a flat band of ground along the trail, w metres to each side, fading out at its edges
function band(root, line, w, map, tile, dy, fade, y = (p) => p.y) {
  const p = [], uv = [], col = [], idx = [], X = fade ? [-1, -0.6, 0.6, 1] : [-1, 1], n = X.length; let run = 0;
  line.forEach((a, i) => { if (i) run += Math.hypot(a.x - line[i - 1].x, a.z - line[i - 1].z); X.forEach((k) => { const r = k * w; p.push(a.x - a.tz * r, y(a, r) + dy, a.z + a.tx * r); uv.push(r / tile, run / tile); col.push(1, 1, 1, fade && (Math.abs(k) === 1 || i === 0 || i === line.length - 1) ? 0 : 1); }); if (i) for (let j = 0; j < n - 1; j++) { const q = (i - 1) * n + j; idx.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, atmo(new THREE.MeshStandardMaterial({ map, roughness: 0.95, vertexColors: true, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), 'dam')); m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m;
}
export const PLACES = [
  { m: 99.9, kind: 'firetower', name: 'Albert Mountain fire tower' }, { m: 130.4, kind: 'firetower', name: 'Wesser Bald tower' }, { m: 344.62, kind: 'washout', name: 'Nolichucky River' }, { m: 693.35, kind: 'murphy', name: 'Audie Murphy Monument' },
  { m: 704.12, kind: 'rungs', name: 'Dragon’s Tooth rungs' }, { m: 771.96, kind: 'guillotine', name: 'The Guillotine' }, { m: 1026.74, kind: 'atchq', name: 'A.T.C. Headquarters' }, { m: 1250.42, kind: 'knifeedge', name: 'Knife Edge' },
  { m: 1261.62, kind: 'lehigh', name: 'Lehigh Gap' }, { m: 1358.98, kind: 'pochuck', span: 640, name: 'Pochuck Boardwalk' }, { m: 1408.5, kind: 'zoo', name: 'Trailside Zoo' }
];
export const REAL = {
  firetower(c) {
    const steel = plain(0x8d9498, 0.5), wood = plain(0x7a6a52), roof = plain(0x5a4a3c), glass = plain(0x4a6470, 0.2), x = 7.5, z = 4, y = c.h(x, z), H = 11; c.clear(x, z, 15); c.clear(0, 0, 12); for (const o of [-14, -26, 13]) { const [a, b] = c.trail(o, 3); c.clear(a, b, 9); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const l = box(c.G, steel, 0.16, H + 0.4, 0.16, x + a * 1.95, y + H / 2, z + b * 1.95); l.rotation.set(-b * 0.055, 0, a * 0.055); cyl(c.G, plain(0xb0aa9c), 0.35, 0.45, 0.7, x + a * 2.28, c.h(x + a * 2.28, z + b * 2.28) + 0.1, z + b * 2.28, 10); }
    for (let k = 0; k < 4; k++) { const yy = y + 1.4 + k * 2.6, w = 4.3 - k * 0.32; for (const s of [-1, 1]) { box(c.G, steel, w, 0.08, 0.08, x, yy, z + s * w / 2); box(c.G, steel, 0.08, 0.08, w, x + s * w / 2, yy, z); box(c.G, steel, Math.hypot(w, 2.6), 0.05, 0.05, x, yy + 1.3, z + s * w / 2, 0, s * Math.atan2(2.6, w)); box(c.G, steel, 0.05, 0.05, Math.hypot(w, 2.6), x + s * w / 2, yy + 1.3, z, 0, 0, s * Math.atan2(2.6, w)); }
      const up = k % 2 ? -1 : 1; for (let i = 0; i < 9; i++) box(c.G, wood, 0.75, 0.06, 0.26, x + (up > 0 ? -0.5 : 0.5), y + k * 2.6 + 0.29 * (i + 1), z + up * (-1.1 + i * 0.27)); box(c.G, wood, 1.9, 0.08, 0.8, x, y + (k + 1) * 2.6, z + up * 1.5); }
    box(c.G, wood, 4.4, 0.18, 4.4, x, y + H, z); for (const s of [-1, 1]) { box(c.G, steel, 4.4, 0.06, 0.06, x, y + H + 1, z + s * 2.15); box(c.G, steel, 0.06, 0.06, 4.4, x + s * 2.15, y + H + 1, z); }
    box(c.G, wood, 3.1, 1, 3.1, x, y + H + 0.6, z); box(c.G, glass, 3.05, 1.1, 3.05, x, y + H + 1.6, z); for (const a of [-1, 1]) for (const b of [-1, 1]) box(c.G, wood, 0.14, 1.2, 0.14, x + a * 1.5, y + H + 1.6, z + b * 1.5); cyl(c.G, roof, 0.1, 2.7, 1.2, x, y + H + 2.8, z, 4).rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i++) crag(c.G, tinted(c.M.rock, 0xb8b2a4), 0.8 + c.R(), 0.4, 0.8 + c.R(), 2.5 + c.R() * 9, c.h(5, -3 + i * 2) + 0.05, -4 + i * 2.2, i * 7, 0.35, c.R() * 6);
  },
  washout(c) {
    const o = plain(0xe8641c), w = plain(0xf4f1e6), x = 1.6, y = c.h(x, 2);
    for (const e of [-1.1, 1.1]) for (const f of [-0.3, 0.3]) box(c.G, w, 0.07, 1.15, 0.07, x + e, y + 0.55, 2 + f, 0, 0, -f * 0.7); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) box(c.G, i % 2 ? w : o, 0.42, 0.22, 0.05, x - 1.05 + i * 0.42, y + 0.65 + j * 0.42, 2);
    text(c, ['BRIDGE OUT', 'A.T. HIKERS: FOLLOW DETOUR', 'OR SHUTTLE AROUND'], 1.5, 0.75, '#f0c22a', '#1a1a1a', x, y + 1.75, 1.95);
    for (let i = 0; i < 16; i++) { const a = c.R() * 6, b = 3 + c.R() * 9; cyl(c.G, tinted(c.M.rock, 0x8a7a64), 0.1 + c.R() * 0.12, 0.16 + c.R() * 0.14, 3 + c.R() * 4, 3 + c.R() * 6, c.h(5, b) + 0.3 + c.R() * 0.9, b, 7).rotation.set(1.3 + c.R() * 0.5, a, c.R()); }      // flood debris
  },
  murphy(c) {
    const st = tinted(c.M.rock, 0xd6d2c8), x = 3.6, z = 3, y = c.h(x, z); c.clear(x, z, 5.5); c.clear(1.5, 0, 4);
    box(c.G, tinted(c.M.stonewall, 0xe0dccf), 3.4, 0.25, 2.2, x, y + 0.08, z); box(c.G, st, 1.55, 0.35, 0.6, x, y + 0.35, z); box(c.G, st, 1.3, 1.35, 0.28, x, y + 1.15, z);
    text(c, ['AUDIE LEON MURPHY', 'MEDAL OF HONOR · U.S. ARMY', 'DIED NEAR THIS SITE MAY 28, 1971'], 1.12, 0.8, '#b9b5aa', '#2b2a27', x, y + 1.25, z - 0.15);
    for (let i = 0; i < 26; i++) { const s = 0.05 + c.R() * 0.08; crag(c.G, c.rock, s, s * 0.6, s, x - 0.75 + c.R() * 1.5, y + 0.55 + (i % 3) * 0.02, z - 0.2 - c.R() * 0.12, i, 0.3); }
    for (const e of [-1.2, 1.15]) { cyl(c.G, plain(0x8a7a5a), 0.012, 0.012, 0.75, x + e, y + 0.5, z - 0.6, 5); for (let k = 0; k < 5; k++) box(c.G, plain(k % 2 ? 0xf4f1ea : 0xb3262b), 0.34, 0.044, 0.01, x + e + 0.18, y + 0.86 - k * 0.044, z - 0.6); box(c.G, plain(0x26356a), 0.14, 0.12, 0.014, x + e + 0.08, y + 0.83, z - 0.6); }
    box(c.G, plain(0x7a5a3c), 1.7, 0.09, 0.4, x + 0.2, y + 0.45, z - 3); for (const e of [-0.6, 0.9]) box(c.G, plain(0x7a5a3c), 0.12, 0.45, 0.36, x + e, y + 0.2, z - 3);
  },
  rungs(c) {
    const q = tinted(c.M.rock, 0xcdbfa6), iron = plain(0x4a3a30, 0.5); for (let i = 0; i < 5; i++) crag(c.G, q, 2.3, 2.6 - i * 0.2, 1.7, 2.6, c.h(2.6, i * 2.4) + 1.1, i * 2.4, i * 5, 0.24, 0.2, 0); for (let i = 0; i < 4; i++) crag(c.G, q, 1.2, 1.3, 1.5, -2.2, c.h(-2.2, i * 3) + 0.4, i * 3, i * 9, 0.3);
    for (let i = 0; i < 5; i++) { const y = c.h(0.8, 1) + 0.5 + i * 0.4, z = 1 + i * 0.12; box(c.G, iron, 0.05, 0.05, 0.42, 0.55, y, z); for (const s of [-0.2, 0.2]) box(c.G, iron, 0.35, 0.04, 0.04, 0.72, y, z + s); } c.clear(0, 4, 5);
  },
  guillotine(c) {
    const q = tinted(c.M.rock, 0xb4b0a4), y = c.h(0, 0); c.clear(0, 0, 6);
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) crag(c.G, q, 1.2, 2.7 + c.R() * 0.8, 1.35, s * (2.0 + c.R() * 0.25), c.h(s * 2, i * 1.7) + 1.3, i * 1.7, i * 7 + s * 3, 0.2, 0, s * 0.05);
    crag(c.G, tinted(c.M.rock, 0xa8a294), 1.6, 0.95, 1.5, 0.05, y + 3.55, 0.2, 77, 0.26, 0.5, 0.12); crag(c.G, q, 0.5, 0.4, 0.5, -0.7, y + 2.75, -1.5, 5, 0.3);
  },
  knifeedge(c) {
    const q = tinted(c.M.rock, 0xcfc8ba); for (let o = -34; o <= 34; o += 1.7) for (const s of [-1, 1]) { const [x, z] = c.trail(o, s * (1.15 + c.R() * 0.7)), k = 0.55 + c.R() * 0.8; crag(c.G, q, k * 1.1, 0.35 + c.R() * 0.75, k * 1.6, x + s * 0.25, c.h(x, z) + 0.15, z, o * 3 + s, 0.22, c.R() * 0.5, s * (0.35 + c.R() * 0.3)); if (c.R() < 0.6) { const [a, b] = c.trail(o, s * (2.6 + c.R() * 2.5)); crag(c.G, q, 0.9, 0.7, 1.3, a, c.h(a, b) + 0.1, b, o, 0.25, c.R(), s * 0.5); } }
    for (let o = -36; o <= 36; o += 9) { const [x, z] = c.trail(o, 0); c.clear(x, z, 6.5); }
  },
  lehigh(c) {
    const q = tinted(c.M.rock, 0xc9b9a0); for (let o = -6; o < 90; o += 2.6) { const s = c.R() < 0.5 ? -1 : 1, k = 0.8 + c.R() * 1.6, [x, z] = c.trail(o, s * (1.6 + k * 0.7 + c.R() * 3.5)); crag(c.G, q, k, k * 0.75, k, x, c.h(x, z) + k * 0.2, z, o, 0.32, c.R() * 6); const [a, b] = c.trail(o + 1, (c.R() - 0.5) * 1.1); if (c.R() < 0.5) crag(c.G, q, 0.45, 0.2, 0.45, a, c.h(a, b) + 0.02, b, o + 5, 0.25, c.R() * 6); }
    for (let o = -4; o < 90; o += 10) { const [x, z] = c.trail(o, 0); c.clear(x, z, 9); } for (let i = 0; i < 9; i++) { const [x, z] = c.trail(i * 9, (c.R() < 0.5 ? -1 : 1) * (5 + c.R() * 5)); cyl(c.G, plain(0x9a9488), 0.05, 0.13, 3 + c.R() * 3, x, c.h(x, z) + 1.6, z, 6).rotation.z = (c.R() - 0.5) * 0.4; }     // bleached snags
  },
  pochuck(c) {
    const root = plainRoot(c), S0 = 1358.64 * D.MI, S1 = 1359.36 * D.MI, line = pathLine(S0, S1, 4), f = finder(line), N = line.length; for (let k = 0; k < 24; k++) for (let i = 1; i < N - 1; i++) line[i].y = (line[i - 1].y + 2 * line[i].y + line[i + 1].y) / 4;
    const up = (i) => 0.42 * smooth(0, 2.5, i) * (1 - smooth(N - 3.5, N - 1, i)), br = Math.round((1359.24 * D.MI - S0) / 4), lift = (i) => up(i) + 1.1 * (1 - smooth(4, 9, Math.abs(i - br))), q = { x: 0 };
    const at = (x, z) => { const h = f(x, z), i = h.i + h.t, A = line[h.i], B = line[h.i + 1]; q.d = h.d; q.i = i; q.y = A.y + (B.y - A.y) * h.t + lift(i); q.low = A.y + (B.y - A.y) * h.t; q.end = i <= 0.001 || i >= N - 1.001; return q; };
    const mid = line[N >> 1]; c.pad({ x: mid.x, z: mid.z, r: -999, shape: (x, z, h) => { if (Math.abs(x - mid.x) > 760 || Math.abs(z - mid.z) > 760) return h; const p = at(x, z); if (p.end) return h; return p.d < 0.85 ? p.y : p.d < 12 ? p.low - 0.25 + (h - p.low + 0.25) * smooth(3, 12, p.d) : h; }, under: (x, z, h) => { if (Math.abs(x - mid.x) > 760 || Math.abs(z - mid.z) > 760) return h; const p = at(x, z); if (p.end) return h; const w = p.low - 0.25 - 0.9 * (1 - smooth(4, 8, Math.abs(p.i - br))); return p.d < 12 ? w + (h - w) * smooth(3, 12, p.d) : h; }, avoid: (x, z, m) => { if (Math.abs(x - mid.x) > 760 || Math.abs(z - mid.z) > 760) return false; const p = at(x, z); return !p.end && p.d < (m > 3 ? 40 : 15 + m); } });
    const wood = atmo(new THREE.MeshStandardMaterial({ color: 0x9a8a70, roughness: 0.92 }), 'flat'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
    const inst = (geo, list) => { const im = new THREE.InstancedMesh(geo, wood, list.length); list.forEach(([x, y, z, ry, rx = 0, sz = 1], i) => im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), one.set(1, 1, sz)))); one.set(1, 1, 1); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im); };
    const planks = [], posts = [], rails = [], tone = [], pt = (i, r, dy) => { i = clamp(i, 0, N - 1.001); const a = line[i | 0], b = line[(i | 0) + 1], k = i % 1; return [a.x + (b.x - a.x) * k - a.tz * r, a.y + (b.y - a.y) * k + lift(i) + dy, a.z + (b.z - a.z) * k + a.tx * r, Math.atan2(a.tx, a.tz)]; };
    for (let i = 0; i < N - 1; i += 0.0525) { const p = pt(i, 0, -0.03); planks.push(p); } for (let i = 0; i < N - 1; i += 0.6) for (const s of [-0.82, 0.82]) { posts.push(pt(i, s, 0.25)); if (i > br - 9 && i < br + 9) { const a = pt(i, s, 0.95), b = pt(i + 0.6, s, 0.95), l = Math.hypot(b[0] - a[0], b[2] - a[2]); rails.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], l), l + 0.05]); } else { const a = pt(i, s, 0.1), b = pt(i + 0.6, s, 0.1), l = Math.hypot(b[0] - a[0], b[2] - a[2]); rails.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], l), l + 0.05]); } }
    inst(new THREE.BoxGeometry(1.7, 0.05, 0.19), planks); inst(new THREE.BoxGeometry(0.1, 1.5, 0.1), posts.filter((p, i) => true).map(([x, y, z, r]) => [x, y - 0.65, z, r])); inst(new THREE.BoxGeometry(0.07, 0.09, 1), rails);
    const tall = [], cable = []; for (const e of [-5, 5]) for (const s of [-0.98, 0.98]) { const p = pt(br + e, s, 1.4); tall.push([p[0], p[1], p[2], p[3]]); } inst(new THREE.BoxGeometry(0.3, 5.4, 0.3), tall);
    for (const s of [-0.98, 0.98]) for (let i = -9; i < 9; i += 0.5) { const g = (j) => (Math.abs(j) <= 5 ? 1.0 + 3 * (j / 5) ** 2 : 4 - (Math.abs(j) - 5) * 0.95), a = pt(br + i, s, g(i)), b = pt(br + i + 0.5, s, g(i + 0.5)), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(b[0] - a[0], b[2] - a[2]); cable.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], h), l]); } inst(new THREE.BoxGeometry(0.05, 0.05, 1), cable);
    const rc = reedClump(), rl = []; band(root, line, 17, tex.grass(), 6, -0.17, true); for (let i = 0; i < 1700; i++) { const u = c.R() * (N - 2), a = pt(u, (c.R() < 0.5 ? -1 : 1) * (1.3 + c.R() * c.R() * 15), 0); rl.push([a[0], a[1] - lift(u) - 0.18, a[2], c.R() * 6, (c.R() - 0.5) * 0.12, 1]); } const im = new THREE.InstancedMesh(rc.geometry, rc.material, rl.length); rl.forEach(([x, y, z, ry, rx], i) => im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), new THREE.Vector3(1.3, 0.7 + c.R() * 0.6, 1.3)))); im.frustumCulled = false; im.receiveShadow = true; root.add(im);     // cattails and marsh grass
  },
  zoo(c) {
    const post = plain(0x3a4038, 0.6), roof = plain(0x5a4a3a), stone = tinted(c.M.stonewall, 0xd8d2c4), mesh = atmo(new THREE.MeshStandardMaterial({ color: 0x4a5048, transparent: true, opacity: 0.28, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false }), 'flat');
    const pen = (o, s, animal, name) => { const [x, z] = c.trail(o, s * 6.6), y = c.h(x, z); c.flat(x, z, 4, y); c.clear(x, z, 8); for (let i = 0; i < 4; i++) for (let k = 0; k <= 4; k++) { const a = -3.4 + k * 1.7, [px, pz] = [[a, -3.4], [a, 3.4], [-3.4, a], [3.4, a]][i]; box(c.G, post, 0.08, 3, 0.08, x + px, y + 1.5, z + pz); } for (const e of [-3.4, 3.4]) { for (const [w, d, px, pz] of [[6.8, 0.03, 0, e], [0.03, 6.8, e, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), mesh); m.position.set(x + px, y + 1.5, z + pz); c.G.add(m); box(c.G, post, Math.max(w, 0.08), 0.08, Math.max(d, 0.08), x + px, y + 3, z + pz); } } crag(c.G, tinted(c.M.rock, 0xb8b2a4), 1.6, 1.1, 1.3, x + 1.4, y + 0.4, z + 1.6, o, 0.3); box(c.G, stone, 1.8, 1.3, 1.6, x - 1.9, y + 0.6, z + 1.9); box(c.G, roof, 2.2, 0.14, 2, x - 1.9, y + 1.35, z + 1.9); if (animal) { const b = animal(); b.position.set(x + 0.3, y, z - 1); b.rotation.y = 2; c.G.add(b); let lt = null; c.ticks.push((t) => { const dt = lt === null ? 0.02 : Math.min(0.1, Math.max(0, t - lt)); lt = t; b.userData.beast?.update(dt, { graze: Math.sin(t * 0.2) > 0.2 ? 0.8 : 0, lookY: Math.sin(t * 0.5) * 0.6 }, 9); }); } const [lx, lz] = c.trail(o - 1.5, s * 2.2); text(c, [name], 0.9, 0.32, '#3f5a3a', '#f4efdc', lx, c.h(lx, lz) + 1.15, lz); box(c.G, post, 0.06, 1.1, 0.06, lx, c.h(lx, lz) + 0.5, lz + 0.05); };
    pen(12, 1, bear, 'BLACK BEARS'); pen(22, -1, bear, 'REHABILITATED: PLEASE DO NOT FEED'); pen(32, 1, null, 'RED FOX (NAPPING)');
    const [x, z] = c.trail(3, 1.9), y = c.h(x, z); text(c, ['TRAILSIDE ZOO', 'LOWEST POINT ON THE A.T.', '124 FEET'], 1.6, 0.85, '#5a3a22', '#f7efd4', x, y + 1.6, z); for (const e of [-0.75, 0.75]) box(c.G, plain(0x5a4030), 0.1, 2.1, 0.1, x + e, y + 1, z + 0.06);
    { const s0 = c.s - 12, s1 = c.s + 48, l = pathLine(s0, s1, 2), r = plainRoot(c); band(r, l, 1.25, tex.conc(), 2, 0.07, false, (a, q) => c.gy(a.x - a.tz * q, a.z + a.tx * q)); }
  },
  atchq(c) {
    const root = plainRoot(c), [lx, lz] = c.trail(6, 11), g = c.h(lx, lz); c.flat(lx, lz, 9, g); c.clear(lx, lz, 14); c.clear(2, 2, 7); const p = c.G.localToWorld ? (c.G.updateMatrixWorld(true), c.G.localToWorld(new THREE.Vector3(lx, 0, lz))) : null, o = c.G.localToWorld(new THREE.Vector3(...((q) => [q[0], 0, q[1]])(c.trail(6, 0))));
    const K = new Kit(), yaw = Math.atan2(o.x - p.x, o.z - p.z); K.at(p.x, g, p.z, yaw); house(K, { w: 12, d: 9, col: 0xd9d2c0, roof: 0x4c4f52, cross: true, sg: sign(['Appalachian Trail Conservancy', 'HEADQUARTERS · HARPERS FERRY'], '#22402f', '#f4efdc') }); K.box('conc', 0xc4beb0, 2.4, 0.08, 7, 0, 0.02, 3.4); K.box('paint', 0x5a4030, 0.1, 2.2, 0.1, 3.2, 1.1, 2.2); K.sign(sign(['GET YOUR PHOTO HERE', 'THRU-HIKERS WELCOME'], '#5a3a22', '#f7efd4'), 2, 0.34, 3.2, 1.9, 2.27); K.build(mats(), root);
  }
};
