import { zoneAt, zoneFade } from './places.js';
// Terrain (three levels of detail), streamed vegetation and distant tree impostors.
import { FAST, ORDER } from './fast.js';
import * as THREE from 'three';
import * as D from './data.js';
import { ATM } from './sky.js';
import { makeMaterials, bakeTrees, impostorMaterial, uHole, uHoleB, uGndR, uEdgeR, uImp, uOpen, uNorth, VISTA, VIEWS } from './materials.js';
import { makeVista } from './vista.js';
import { waterLevel } from './water.js';
export { uHoleB, uOpen };
import * as LAND from './land.js';
import { treadAt } from './bridges.js';
import { biomeAt, ownBiome, rockHere, emerald } from './biome.js';
import { sectionAt } from './sections.js';
import { makeFlora } from './flora.js';
import { rng, hash2, noise2, clamp, lerp, smooth } from './util.js';

const CH = 24, VN0 = 17, HALF_B = 1200, CELL_B = 12, FAR_HALF = 18600, CURVE = 14.8e6;
// r: how far real plants are grown (m); lod: stretches the distances at which plants change to simpler versions; imp: density of the distant woods, impR: how far they reach
export const QUALITY = {
  low: { r: 62, ground: 32, density: 0.62, imp: 0.5, impR: 520, lod: 0.82, shadow: 1024, pr: 1.25, msaa: 0, det: 0 },
  med: { r: 84, ground: 48, density: 0.85, imp: 0.85, impR: 700, lod: 0.92, shadow: 1536, pr: 1.35, msaa: 2, det: 1 },
  high: { r: 108, ground: 66, density: 1, imp: 1.1, impR: 900, lod: 1.15, shadow: 2048, pr: 1.8, msaa: 4, det: 1 },
  // Ultra: for flagship phones and gaming PCs. Wider and denser woods (pack < 1 packs the scatter grids tighter), finer terrain mesh (vn),
  // 4K sun shadows over a wider box, volumetric fog and light shafts, sharper AO and soft focus (see post.js), sun flare.
  ultra: { r: 132, ground: 100, density: 1.25, imp: 1.6, impR: 1100, lod: 1.7, shadow: 4096, pr: 2.2, msaa: 4, ultra: true, vn: 25, pack: 0.86, shadowExt: 42, det: 2 }
};

/* ---------- where is the trail? ---------- */
const HS = 24;
let hash = new Map(), pts = [], win = { a: 0, b: 0, frame: -1 };
const key = (i, j) => i * 100003 + j;
export function buildPathIndex(s) {
  const a = Math.max(0, s - 3200), b = Math.min(D.TOTAL_M, s + 3200);
  hash = new Map(); pts = []; win = { a, b, frame: D.frame.id, s };
  const p = {};
  for (let u = a; u <= b + 3; u += 4) {
    D.pathPos(Math.min(u, D.TOTAL_M), p);
    const k = pts.length;
    pts.push({ x: p.x, y: p.y, z: p.z, s: u });
    const h = key(Math.floor(p.x / HS), Math.floor(p.z / HS));
    let l = hash.get(h); if (!l) hash.set(h, l = []); l.push(k);
  }
}
export function needsPathIndex(s) { return win.frame !== D.frame.id || Math.abs(s - win.s) > 900; }
const near = { d: 0, side: 0, y: 0, s: 0, x: 0, z: 0 };
export function nearest(x, z, R) {
  const i = Math.floor(x / HS), j = Math.floor(z / HS), n = Math.ceil(R / HS);
  let best = R * R, bk = -1;
  for (let ring = 0; ring <= n; ring++) {
    if (bk >= 0 && (ring - 1) * HS * (ring - 1) * HS > best) break;
    for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== ring) continue;
      const l = hash.get(key(i + a, j + b)); if (!l) continue;
      for (const k of l) { const p = pts[k], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bk = k; } }
    }
  }
  if (bk < 0) return null;
  let found = false;
  for (const k of [bk - 1, bk]) {
    const p = pts[k], q = pts[k + 1]; if (!p || !q) continue;
    const dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - p.x) * dx + (z - p.z) * dz) / L, 0, 1);
    const cx = p.x + dx * t, cz = p.z + dz * t, d = Math.hypot(x - cx, z - cz);
    if (!found || d < near.d) {
      found = true; near.d = d; near.side = (dx * (z - cz) - dz * (x - cx)) > 0 ? 1 : -1;   // +1 = right of travel
      near.y = lerp(p.y, q.y, t); near.s = lerp(p.s, q.s, t); near.x = cx; near.z = cz;
    }
  }
  return found ? near : null;
}

/* ---------- ground height ---------- */
let meshing = false;                                 // true while terrain meshes are built: solid structures (Fontana Dam) keep the drawn ground well under their deck
export const farBed = { fn: null };                  // lowers the distant terrain under big lakes (src/fontana.js)
export const clears = [];                            // where a camp keeps ferns and brush away {x,z,r}; the ground and the trees are left alone (wildcamp.js)
export const pads = [];                              // flattened shelter sites {x,z,y,r}
const demXZ = (x, z) => D.demNear(D.latOf(z), D.lonOf(x));
const deepK = (la, lo) => Math.min(LAND.waterK(la + 0.0002, lo), LAND.waterK(la - 0.0002, lo), LAND.waterK(la, lo + 0.00026), LAND.waterK(la, lo - 0.00026));      // 1 a good way out from the shore
export function groundH(x, z, info) {
  const la = D.latOf(z), lo = D.lonOf(x); let h = D.demNear(la, lo);
  const n = nearest(x, z, 160), ns = n ? n.s : -1, ny = n ? n.y : 0;      // (kept: a pad's shape may call nearest() too, which reuses the same object)
  let d = 999, side = 0; const wet = farBed.fn ? 0 : smooth(0.3, 0.75, LAND.waterK(la, lo));       // under water the bed is smooth and lies about a metre down
  if (n) {
    d = n.d; side = n.side;
    const nf = D.demFine(D.latOf(n.z), D.lonOf(n.x)), real = nf === nf; let k = 1;                 // real: the lidar ground is loaded here
    if (real && d < 60) { let f = D.demFine(la, lo); if (f === f) { if (wet > 0) f = Math.min(f, f + (h + 0.4 - f) * wet);      // (over a river the lidar sometimes caught the bridge)
      const w = 1 - smooth(42, 60, d); h = lerp(h, f, w); k = 1 - w * 0.72; } }
    const gap = n.y - nf;                                             // a path well above the measured ground is on a bridge: the banks stay as they are
    h += real ? gap * (1 - smooth(1.2, 2.6, gap)) * (1 - smooth(3, 26, d)) : (n.y - demXZ(n.x, n.z)) * (1 - smooth(10, 150, d));
    const rough = (noise2(x * 0.16, z * 0.16) - 0.5) * 1.5 + (noise2(x * 0.55, z * 0.55) - 0.5) * 0.35;
    const sunk = wet * Math.max(smooth(5, 14, d), real ? smooth(1.2, 2.6, gap) : 0);
    h += rough * smooth(1.3, 8, d) * k * (1 - sunk) - sunk * (1.1 + (wet > 0.96 ? deepK(la, lo) * 2.4 : 0));                              // small bumps the 3 m cells cannot hold
    const em = emerald(ns); if (em > 0 && d > 0.7) h += em * (1 - sunk) * smooth(0.6, 2.3, d) * (Math.pow(noise2(x * 0.27 + 7, z * 0.27), 1.6) * 1.15 + noise2(x * 0.6, z * 0.6 + 5) * 0.32 - 0.24) * (1 - smooth(60, 120, d));      // moss has grown over the boulders: round swells and hollows
    h += Math.min(Math.max(d - 0.9, 0), 2.5) * 0.16 * noise2(x * 0.07, z * 0.07);      // sunken tread
    const high = meshing && real ? smooth(1.2, 2.6, gap) : 0;                       // the drawn ground does not climb up to a high deck
    h = lerp(lerp(n.y, h, high) + (noise2(x * 1.3, z * 1.3) - 0.5) * 0.07, h, smooth(0.6, 3.2, d));
    h -= 0.09 * (1 - smooth(0.35, 0.95, d));
  } else {
    h += (noise2(x * 0.02, z * 0.02) - 0.5) * (LAND.canopy(la, lo) < 0 ? 6 : 0.8) * (1 - wet) - wet * (1.1 + (wet > 0.96 ? deepK(la, lo) * 2.4 : 0));
  }
  for (const p of pads) {
    if (p.shape) { h = (meshing && p.under ? p.under : p.shape)(x, z, h); continue; }   // creek beds sink the ground to the water
    if (p.carve) { h -= p.carve(x, z); continue; }   // cliffs cut below a viewpoint
    if (p.clear) continue;                      // cleared of plants only
    const q = Math.hypot(x - p.x, z - p.z);
    if (q < p.r + 7) h = lerp(p.y, h, p.keep && d < 6 ? Math.max(smooth(p.r, p.r + 7, q), 1 - smooth(1.6, 6, d)) : smooth(p.r, p.r + 7, q));      // keep: the trail holds its own level past a camp
  }
  if (info) { info.d = d; info.side = side; info.s = ns; info.y = n ? ny : h; }
  return h;
}

// water under your feet: { depth, y (its surface), sd }: creeks and Fontana Lake first, then the mapped lakes and rivers. The trail itself is never wet:
// the map's 22 m cells can lap over a path along the shore
const DRY = { depth: 0, y: -1e9, sd: 99 };
export function waterAt(x, z) {
  let h; for (const p of pads) if (p.wetAt) { const y = p.wetAt(x, z); if (y !== null) { h ??= groundH(x, z); if (y > h) return { depth: y - h, y, sd: -4 }; } }
  if (farBed.fn) return DRY; const la = D.latOf(z), lo = D.lonOf(x); if (LAND.waterK(la, lo) < 0.25) return DRY; const n = nearest(x, z, 6); if (n && n.d < 1.6) return DRY;
  const y = waterLevel(D, x, z); if (!(y === y)) return DRY; h ??= groundH(x, z); return y > h ? { depth: y - h, y, sd: -4 } : DRY;
}

/* ---------- vertex colouring shared by distant terrain ---------- */
const COL = new THREE.Color();
const calm = (c) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.setRGB(lerp(l, c.r, 0.75), lerp(l, c.g, 0.75), lerp(l, c.b, 0.8)); };
let farmland = false;                // set while the hiker is near the Pinnacle
function farColor(out, x, z, h, mi, lat, dPath) {
  if (h < 1) return { c: out.setRGB(0.05, 0.11, 0.17), f: 0 };
  let b = biomeAt(mi, h, lat);
  // what is really there: the canopy height map near by, satellite land cover further out
  const lon = D.lonOf(x), cv = LAND.cover(lat, lon), tall = cv < 0 ? -1 : LAND.canopy(lat, lon), kind = cv < 0 ? LAND.farCover(lat, lon) : cv, woods = tall >= 0 ? tall >= 4 : kind === 10;
  if (kind === 80) return { c: out.setRGB(0.035, 0.075, 0.1), f: 0 };
  if (kind > 0) {
    if (woods) { if (b === 'bald' || b === 'alpine' || b === 'ledge' || b === 'snow') b = lat > 43 || h > 1500 ? 'sprucefir' : 'hardwood'; }
    else if (b !== 'alpine' && b !== 'ledge' && b !== 'snow') {
      const q = noise2(x * 0.012 + 5, z * 0.012), t = 0.82 + q * 0.4;
      if (kind === 40) { const F = [[0.1, 0.2, 0.04], [0.25, 0.2, 0.08], [0.15, 0.11, 0.05], [0.17, 0.23, 0.06], [0.08, 0.15, 0.03]][Math.floor(hash2(Math.floor((x + z * 0.35) / 190), Math.floor((z - x * 0.35) / 150)) * 5) % 5]; return { c: out.setRGB(F[0] * t, F[1] * t, F[2] * t), f: 0.05 }; }
      if (kind === 50) return { c: out.setRGB(0.13 * t, 0.14 * t, 0.1 * t), f: 0.25 };
      if (kind === 60) return { c: out.setRGB(0.24 * t, 0.23 * t, 0.2 * t), f: 0 };
      return { c: out.setRGB(0.1 * t, 0.135 * t, 0.038 * t), f: 0.1 };
    }
  }
  const v = noise2(x * 0.0021, z * 0.0021), v2 = noise2(x * 0.009, z * 0.009);
  if (b === 'snow') {
    if (dPath < 260 + v2 * 200) return { c: out.setRGB(0.55 + v * 0.2, 0.58 + v * 0.2, 0.64 + v * 0.2), f: 0.12 };
    b = 'sprucefir';
  }
  if (b === 'ledge') {
    if (dPath < 60 + v2 * 80) return { c: out.setRGB(0.24 + v2 * 0.1, 0.23 + v2 * 0.1, 0.19 + v2 * 0.08), f: 0.1 };
    b = 'sprucefir';
  }
  if (farmland && kind < 0 && h < 235 && dPath > 250) {                                  // the patchwork below the Pennsylvania ridge
    const k = hash2(Math.floor((x + z * 0.35) / 190), Math.floor((z - x * 0.35) / 150));
    if (noise2(x * 0.0016 + 31, z * 0.0016) < 0.66) {
      const F = [[0.1, 0.2, 0.04], [0.25, 0.2, 0.08], [0.15, 0.09, 0.05], [0.17, 0.23, 0.06], [0.06, 0.12, 0.03]][Math.floor(k * 5) % 5];
      return { c: out.setRGB(F[0], F[1], F[2]), f: 0.08 };
    }
  }
  if (b === 'alpine' && h < 1080 && zoneAt(mi)?.hunt) b = 'sprucefir';          // the forest far below the summit
  if (b === 'alpine') {
    if (noise2(x * 0.011 + 9, z * 0.011) + (1150 - h) * 0.0006 > 0.5) return { c: out.setRGB(0.022 + v2 * 0.014, 0.042 + v * 0.022, 0.018), f: -0.7 };
    return { c: out.setRGB(0.06 + v2 * 0.04, 0.063 + v2 * 0.04, 0.064 + v2 * 0.038), f: -1 };
  }
  if (b === 'bald' && dPath < 420) return { c: out.setRGB(0.105 + v * 0.05, 0.135 + v2 * 0.045, 0.034), f: 0.1 };
  const conifer = b === 'sprucefir' || b === 'pine' || (lat > 43.4 && h > 700);
  if (conifer && v > 0.3) out.setRGB(0.022 + v2 * 0.015, 0.058 + v2 * 0.025, 0.035);
  else out.setRGB(0.045 + v * 0.05, 0.105 + v2 * 0.055, 0.022 + v * 0.012);
  if (kind < 0 && v2 > 0.83 && h < 700) out.setRGB(0.13, 0.16, 0.05);                                   // valley fields
  return { c: calm(out), f: 1 };
}

function gridGeo(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function gridNormals(g, n) {
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = (j * n + Math.max(i - 1, 0)) * 3, r = (j * n + Math.min(i + 1, n - 1)) * 3, u = (Math.max(j - 1, 0) * n + i) * 3, d = (Math.min(j + 1, n - 1) * n + i) * 3;
    const sx = (P[r + 1] - P[l + 1]) / (P[r] - P[l]), sz = (P[d + 1] - P[u + 1]) / (P[d + 2] - P[u + 2]);
    const len = Math.hypot(sx, 1, sz), o = (j * n + i) * 3;
    N[o] = -sx / len; N[o + 1] = 1 / len; N[o + 2] = -sz / len;
  }
}

/* ---------- the rock underfoot, region by region ---------- */
export function regionRock(mi) {
  const zone = zoneAt(mi);
  if (zone?.rock) return { tint: zone.rock, sharp: !!zone.sharp };
  if (mi > 2185) return { tint: [1.14, 0.99, 0.91], sharp: true };    // Katahdin: pinkish-grey granite blocks
  if (mi > 1755) return { tint: [0.98, 1.04, 0.92], sharp: mi < 1935 };   // Whites and Mahoosucs: lichened schist
  if (mi > 1190 && mi < 1297) return { tint: [1.16, 1.13, 1.06], sharp: true };  // Pennsylvania: pale angular sandstone
  if (mi > 560 && mi < 800) return { tint: [1.04, 0.93, 0.8], sharp: mi > 690 && mi < 725 };  // Virginia sandstone
  if (mi > 495 && mi < 506) return { tint: [0.9, 0.76, 0.82], sharp: false };   // Grayson Highlands rhyolite
  return { tint: [0.94, 0.92, 0.89], sharp: false };                // southern gneiss and granite
}

/* ---------- the world ---------- */
const SPTINT = { hemlock: [0.92, 1.0, 0.95], whitepine: [0.95, 1.04, 1.06], pitchpine: [1.12, 1.0, 0.78], spruce: [0.82, 0.92, 0.98], tallspruce: [0.8, 0.9, 0.96], fir: [0.95, 1.05, 0.98], krumm: [0.95, 1.0, 0.95] };
// the 19 kinds of tree the species maps tell apart (tools/real/pack.py): which model grows it, and its tint
const KIND = [
  ['oak', [1.05, 1.05, 1]], ['oak', [0.9, 0.96, 0.88]], ['oak', [0.96, 1.03, 0.84]], ['hickory', [1.02, 1.04, 0.86]], ['maple', [1.05, 0.98, 0.92]], ['maple', [0.95, 1.02, 0.94]], ['beech', [1, 1, 1]], ['poplar', [1, 1.05, 0.9]], ['ybirch', [1.08, 0.99, 0.82]], ['birch', [1, 1, 1]],
  ['hickory', [0.94, 1, 0.94]], ['ybirch', [0.98, 1.05, 0.95]], ['hemlock'], ['whitepine'], ['pitchpine'], ['spruce'], ['fir'], ['hemlock', [1.02, 1.02, 0.84]], ['snag', [1, 1, 1]]];
const SHADE = [0.05, 0.05, 0.05, 0.2, 0.9, 1, 1, 0.05, 0.6, 0.1, 0.15, 0, 1, 0.25, 0, 0.9, 1, 0.1, 0];       // how readily each grows up in the shade of the others
const FOREST = new Set(['hardwood', 'laurel', 'rhodo', 'pine']);
const SHADOWLESS = new Set(['feather', 'grass', 'drygrass', 'meadow', 'blaze', 'galax']);
const COVERS = new Set(['feather', 'grass', 'herb', 'fern', 'evfern', 'galax', 'stone', 'stick', 'drygrass', 'meadow']);          // only drawn close by
const BROADLEAF = new Set(['oak', 'maple', 'beech', 'birch', 'azalea', 'bush']);
export const CLEAR = { half: 1.1, low: 0.85, high: 2.9 };   // metres the walker needs free of branches
const TALL = ['oak', 'beech', 'maple', 'birch', 'poplar', 'hickory', 'ybirch', 'sapling', 'spruce', 'fir', 'tallspruce', 'krumm', 'rhodo', 'laurel', 'azalea', 'bush', 'greenrhodo', 'pole', 'snag', 'hemlock', 'whitepine', 'pitchpine'];
const CC = new THREE.PerspectiveCamera(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
// add plant i of a packed group to a level's instance buffers (they double in size when full)
const WILD = 4, thinAt = (rho) => 170 / Math.pow(Math.max(rho, 0.02), 0.55);                          // how far off a tree of that rank still stands
const STRIP = 430;                                     // the mapped trees beside the trail stand this far ahead and behind
const OUT = 3, clampN = (v, a, b) => Math.max(a, Math.min(b, v));      // rings of picture-only patches round the grown ones
const TILE = 240;                                      // metres: the squares that pictures of trees are drawn in
const WS = 7;                                          // numbers kept per plant: middle x y z, radius, width, height, place in the order
function put(l, g, i) {
  const a0 = l.meshes[0]; if (!a0) return; let cap = a0.instanceMatrix.count;
  if (l.n >= cap) for (const m of l.meshes) { const nm = new Float32Array(cap * 32), nc = new Float32Array(cap * 6); nm.set(m.instanceMatrix.array); nc.set(m.instanceColor.array); m.dispose(); m.instanceMatrix = new THREE.InstancedBufferAttribute(nm, 16); m.instanceColor = new THREE.InstancedBufferAttribute(nc, 3); }
  const M = a0.instanceMatrix.array, C = a0.instanceColor.array, s = g.m, o = l.n * 16, e = i * 16; for (let q = 0; q < 16; q++) M[o + q] = s[e + q];
  C[l.n * 3] = g.t[i * 3]; C[l.n * 3 + 1] = g.t[i * 3 + 1]; C[l.n * 3 + 2] = g.t[i * 3 + 2]; l.n++;
}
function flush(l) {
  const a = l.meshes[0]; if (!a) return;
  l.meshes.forEach((m, j) => { if (j && m.instanceMatrix !== a.instanceMatrix) { m.instanceMatrix = a.instanceMatrix; m.instanceColor = a.instanceColor; } m.count = l.n; m.visible = l.n > 0; });   // bark and leaves share one buffer
  if (l.n) for (const b of [a.instanceMatrix, a.instanceColor]) { b.clearUpdateRanges(); b.addUpdateRange(0, l.n * b.itemSize); b.needsUpdate = true; }
}
const V3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();

const TRUNKS = Object.fromEntries(['oak', 'maple', 'beech', 'hemlock', 'whitepine', 'pitchpine', 'tallspruce', 'birch', 'poplar', 'hickory', 'ybirch'].map((n) => [n, 1]));
function trunkR(v) { const a = []; const P = v.lods[0][0].geo.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.9 && P.getY(i) < 2.6) a.push(Math.hypot(P.getX(i), P.getZ(i))); a.sort((x, y) => x - y); return a.length > 6 ? a[Math.floor(a.length * 0.3)] : 0; }

// the kind of woods at a place well away from the trail: by its own height (the trail's own rule only knows the path)
const wildBiome = (x, z, mi) => { const n = nearest(x, z, 600); return n ? ownBiome(n.s / D.MI, D.trueY(n.y), D.latOf(z)) : biomeAt(mi, D.trueY(demXZ(x, z)), D.latOf(z)).replace('bald', 'hardwood'); };
// a big sheet of land in blocks, so the ones behind you are not drawn (it used to be all of it, always). They share the sheet's own numbers; nothing is stored twice
function blocks(sheet, nx, ny, bx, by, reach) {
  const all = [], g0 = sheet.geometry; sheet.visible = false;
  for (let j = 0; j < ny - 1; j += by) for (let i = 0; i < nx - 1; i += bx) {
    const idx = [], i1 = Math.min(nx - 1, i + bx), j1 = Math.min(ny - 1, j + by), src = g0.index.array; for (let y = j; y < j1; y++) for (let x = i; x < i1; x++) { const o = (y * (nx - 1) + x) * 6; for (let q = 0; q < 6; q++) idx.push(src[o + q]); }
    const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g0.attributes)) g.setAttribute(k, v); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const m = new THREE.Mesh(g, sheet.material); m.renderOrder = sheet.renderOrder; m.receiveShadow = sheet.receiveShadow; sheet.parent.add(m); all.push([m, i, j, i1, j1]);
  }
  return () => { const P = g0.attributes.position.array; for (const [m, i, j, i1, j1] of all) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (let y = j; y <= j1; y++) for (let x = i; x <= i1; x++) { const o = (y * nx + x) * 3; a = Math.min(a, P[o]); b = Math.max(b, P[o]); c = Math.min(c, P[o + 1]); d = Math.max(d, P[o + 1]); e = Math.min(e, P[o + 2]); f = Math.max(f, P[o + 2]); }
    m.geometry.boundingSphere.center.set((a + b) / 2, (c + d) / 2, (e + f) / 2); m.geometry.boundingSphere.radius = Math.hypot(b - a, d - c, f - e) / 2 + reach; } };
}
export class World {
  constructor(scene, farScene, T, renderer, quality) {
    this.scene = scene; this.farScene = farScene;
    this.M = makeMaterials(T);
    const F = makeFlora(COVERS); this.species = F.S;
    this.samples = {};
    for (const name of TALL) {
      const pts = []; let reach = 0;
      for (const v of this.species[name].v) for (const { geo } of v.lods[0]) {
        const P = geo.attributes.position, step = Math.max(1, Math.floor(P.count / (260 / this.species[name].v.length)));
        for (let i = 0; i < P.count; i++) {
          reach = Math.max(reach, Math.hypot(P.getX(i), P.getZ(i)));
          if (i % step === 0) pts.push(P.getX(i), P.getY(i), P.getZ(i));
        }
      }
      // visit them in a scattered order so an intrusion is found early
      const n = pts.length / 3, mixed = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const j = (i * 97) % n; mixed.set(pts.slice(j * 3, j * 3 + 3), i * 3); }
      this.samples[name] = { pts: mixed, reach };
    }
    // one instanced mesh per variant, level and material, plus simpler stand-ins that only the sun sees (they cast the shadows)
    this.kinds = []; this.kindOf = {};
    for (const [name, sp] of Object.entries(this.species)) sp.v.forEach((v, vi) => {
      const mk = (parts, shadow, lod = 0) => parts.map((p) => {
        const m = new THREE.InstancedMesh(p.geo, this.M[p.mat], 1); m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16 * 32), 16); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * 32).fill(1), 3);
        m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = shadow; m.receiveShadow = !shadow;
        if (shadow) { m.onBeforeShadow = () => { m.count = m.userData.n; }; m.onBeforeRender = () => { m.count = 0; }; m.userData.broad = BROADLEAF.has(p.mat); }
        if (FAST.order && !shadow) m.renderOrder = this.M[p.mat].userData?.bake === 'leaf' ? ORDER.leaf(lod) : ORDER.trunk(lod);
        scene.add(m); return m;
      });
      const k = { name, v: vi, far: sp.far, h: v.h, reach: v.reach, cell: v.cell, cover: COVERS.has(name), lods: v.lods.map((l, i) => ({ meshes: mk(l, false, i), n: 0 })), sh: SHADOWLESS.has(name) ? null : { meshes: mk(v.lods[Math.min(v.lods.length - 1, sp.imp || !COVERS.has(name) ? 1 : v.lods.length - 1)], true), n: 0 } };
      this.kinds.push(k); (this.kindOf[name] ||= []).push(k);
    });
    this.chunks = new Map(); this.outer = new Map(); this.queue = []; this.q = QUALITY.med; this.dirty = true; this.vistas = [];
    // mid terrain
    const nb = HALF_B * 2 / CELL_B + 1;
    this.nb = nb;
    const gb = gridGeo(nb);
    gb.setAttribute('aForest', new THREE.BufferAttribute(new Float32Array(nb * nb), 1));
    this.mid = new THREE.Mesh(gb, this.M.mid); this.mid.receiveShadow = false; this.mid.frustumCulled = false; this.mid.renderOrder = 6; scene.add(this.mid);       // after everything near, so hidden hillsides cost nothing
    // far terrain: spacing grows with distance; its colour and relief come from pictures (src/vista.js)
    this.nf = 201;
    const gf = gridGeo(this.nf); gf.setAttribute('aElev', new THREE.BufferAttribute(new Float32Array(this.nf * this.nf), 1)); gf.attributes.normal.array.fill(1);
    this.far = new THREE.Mesh(gf, this.M.far); this.far.frustumCulled = false; farScene.add(this.far);
    if (FAST.order) for (const m of [this.M.far, this.M.hz]) Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });       // marks where the sky is hidden (makeSky)
    // the horizon: a ring from the edge of that out to 180 km, finest close in
    this.hr = 56; this.ha = 300; { const g = new THREE.BufferGeometry(), nv = (this.hr + 1) * (this.ha + 1), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3)); g.setAttribute('aElev', new THREE.BufferAttribute(new Float32Array(nv), 1));
      for (let r = 0; r < this.hr; r++) for (let a = 0; a < this.ha; a++) { const q = r * (this.ha + 1) + a; idx.push(q, q + 1, q + this.ha + 1, q + 1, q + this.ha + 2, q + this.ha + 1); } g.setIndex(idx); this.hz = new THREE.Mesh(g, this.M.hz); this.hz.frustumCulled = false; this.hz.renderOrder = 1; farScene.add(this.hz); }
    if (FAST.order) this.fit = { mid: blocks(this.mid, nb, nb, 50, 50, 40), far: blocks(this.far, this.nf, this.nf, 50, 50, 120), hz: blocks(this.hz, this.ha + 1, this.hr + 1, 50, 56, 400) };
    this.vista = makeVista(); this.jobs = {};
    // distant trees: baked pictures of the trees above, lit live. near = the grown trees past their last level, wide = the woods beyond
    this.bake = bakeTrees(renderer, F.S, this.M, quality === 'high' || quality === 'ultra' ? 2048 : 1536);
    this.bake.broad = Math.max(...['oak', 'maple', 'beech', 'birch', 'sapling', 'azalea', 'bush'].flatMap((n) => F.S[n].v.map((v) => v.cell))) + 1;
    this.M.impostor = impostorMaterial(this.bake);
    const card = (cap) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); g.instanceCount = 0;
      const m = new THREE.Mesh(g, this.M.impostor); m.frustumCulled = false; m.receiveShadow = false; m.userData.cap = cap; scene.add(m); return m;
    };
    if (FAST.order) { const q = card(1).geometry, base = this.impBase = Object.fromEntries(['position', 'normal', 'uv'].map((k) => [k, q.attributes[k]])); base.index = q.index; scene.remove(scene.children[scene.children.length - 1]); this.tiles = { wide: new Map(), out: new Map() }; }
    this.imp = card(22000); this.impNear = card(12000); this.impOut = card(26000); this.impOut.renderOrder = 4; this.impNear = card(3000); this.imp.renderOrder = 4; this.impNear.renderOrder = 3;
    this.midC = null; this.farC = null; this.hzC = null; this.camKey = null; this.shKey = null;
  }

  // the ground changed only at these spots (a camp, a creek, a road or a landmark came or went): rebuild just the pieces they touch.
  // The land further out is left alone: rebuilding all of it on every about-face froze the game for a moment
  refresh(list) {
    if (!list?.length) return; let far = false; const L = []; for (const p of list) { if (!isFinite(p.x) || !isFinite(p.z)) continue; if (p.carve) far = true; L.push([p.x, p.z, p.reach ?? (p.carve ? 150 : Math.max(p.r > 0 ? p.r : 0, p.shape && !(p.r > 0) ? 60 : 0) + 9), p.touch]); }
    for (const [id, c] of this.chunks) { const x0 = c.cx * CH - 2, z0 = c.cz * CH - 2, w = CH + 4; if (L.some(([x, z, r, touch]) => { const dx = Math.max(x0 - x, 0, x - x0 - w), dz = Math.max(z0 - z, 0, z - z0 - w); return dx * dx + dz * dz < r * r && (!touch || touch(x0, z0, w)); })) { this.drop(c); this.chunks.delete(id); } }
    for (const [id, c] of this.outer) { const x0 = c.cx * CH - 2, z0 = c.cz * CH - 2, w = CH + 4; if (L.some(([x, z, r, touch]) => { const dx = Math.max(x0 - x, 0, x - x0 - w), dz = Math.max(z0 - z, 0, z - z0 - w); return dx * dx + dz * dz < r * r && (!touch || touch(x0, z0, w)); })) c.stale = true; }
    if (far) this.midC = null; this.dirty = true;
  }
  reset() {
    for (const c of this.chunks.values()) this.drop(c);
    this.chunks.clear(); this.outer.clear(); this.outDirty = true; this.queue = []; this.midC = this.farC = this.hzC = null; this.jobs = {}; this.dirty = true;
  }
  // keep shrubs out of the spots where someone or something stands beside the trail
  keepClear(metres) {
    this.clear = new Set();
    for (const s of metres) for (let u = -18; u <= 6; u += 3) this.clear.add(Math.floor((s + u) / 6));
  }
  hidden(ps, d) { return d < 5 && !!this.clear?.has(Math.floor(ps / 6)); }
  setBare(bare) {
    const shade = bare < 0.6;
    if (shade === this.leafShade) return;
    this.leafShade = shade; this.shKey = null;
  }
  setQuality(q) { this.q = QUALITY[q]; ATM.uLodK.value = this.q.lod; ATM.uDet.value = this.q.det; ATM.uShR.value = this.q.shadowExt || 32; this.reset(); }
  // Is this piece of drawn ground still what the ground is? (a road, creek or shelter may have come or gone since it was made)
  stale(c) {
    const a = c.mesh.geometry.attributes.position.array, n = Math.round(Math.sqrt(a.length / 3)), h = n >> 1; meshing = true;
    try { for (const k of [0, n - 1, n * (n - 1), n * n - 1, h * n + h, h, h * n, h * n + n - 1, n * (n - 1) + h]) if (Math.abs(groundH(a[k * 3], a[k * 3 + 2]) - a[k * 3 + 1]) > 0.2) return true; } finally { meshing = false; } return false;
  }
  // the pieces round the hiker are checked all the time, the others in turn; a stale one is swapped in one go, so nothing blinks
  verify(px, pz, busy) {
    const all = [...this.chunks.entries()]; if (!all.length) return; this.vi = ((this.vi || 0) + 1) % 1e6;
    const close = all.filter(([, c]) => Math.abs((c.cx + 0.5) * CH - px) < CH * 1.6 && Math.abs((c.cz + 0.5) * CH - pz) < CH * 1.6), pickd = busy ? [] : [all[this.vi % all.length]]; if (close.length) pickd.push(close[this.vi % close.length]);
    for (const [id, c] of pickd) if (this.chunks.get(id) === c && this.stale(c)) { this.drop(c); this.chunks.set(id, this.buildChunk(c.cx, c.cz)); this.dirty = true; this.fixed = (this.fixed || 0) + 1; for (const [id2, c2] of close) if (c2 !== c && this.chunks.get(id2) === c2 && this.stale(c2)) { this.drop(c2); this.chunks.set(id2, this.buildChunk(c2.cx, c2.cz)); } break; }
  }
  drop(c) { if (c.mesh) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); } }

  // cleared viewpoints at the Park Service's official vistas
  setVistas(s) {
    this.vistas = [];
    const p = {};
    for (const [mi, name, L, R] of D.META.vistas) {
      const vs = mi * D.MI;
      if (Math.abs(vs - s) > 2500) continue;
      D.pathPos(vs, p);
      this.vistas.push({ x: p.x, z: p.z, L, R, name });
    }
  }
  openedByVista(x, z, d) {
    if (d < 2.2) return false;
    for (const v of this.vistas) {
      const dx = x - v.x, dz = z - v.z, r2 = dx * dx + dz * dz;
      if (r2 > 110 * 110 || r2 < 4) continue;
      if (!v.L && !v.R) { if (r2 < 14 * 14) return true; continue; }
      const b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, span = (v.R - v.L + 360) % 360 || 360;
      if ((b - v.L + 360) % 360 <= span) return true;
    }
    return false;
  }

  // the height of the ground as drawn (flat triangles between the grid points), for things so small that a few centimetres matter
  drawnH(x, z) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH), c = this.chunks.get(cx + ',' + cz); if (!c || onRoad(x, z)) return groundH(x, z); const P = c.mesh.geometry.attributes.position.array, n = Math.round(Math.sqrt(P.length / 3)), u = (x / CH - cx) * (n - 1), v = (z / CH - cz) * (n - 1), i = Math.min(n - 2, Math.floor(u)), j = Math.min(n - 2, Math.floor(v)), a = u - i, b = v - j, y = (q, r) => P[((j + r) * n + i + q) * 3 + 1];
    return a + b < 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b);
  }
  // a tree trunk within r metres: { x, z, y, r } with r its radius at a squirrel's height
  standing(x, z, r) {                                      // every live trunk within r metres: { x, z, r } (r = its radius at chest height)
    const L = []; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue; for (const p of c.packed || []) { const k = p.k; if (!TRUNKS[k.name] || k.name === 'snag') continue; k.tr ??= trunkR(this.species[k.name].v[k.v]); if (k.tr) for (let i = 0; i < p.n; i++) { const X = p.w[i * WS], Z = p.w[i * WS + 2]; if (Math.hypot(X - x, Z - z) < r) L.push({ x: X, z: Z, r: k.tr * p.w[i * WS + 4] }); } } }
    return L;
  }
  trunkNear(x, z, r, seed = 0) {
    const L = []; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue; for (const p of c.packed || []) { const w = TRUNKS[p.k.name]; if (!w) continue; for (let i = 0; i < p.n; i++) { const d = Math.hypot(p.w[i * WS] - x, p.w[i * WS + 2] - z); if (d < r && d > 0.8) L.push([d, p, i]); } } }
    if (!L.length) return null; L.sort((a, b) => a[0] - b[0]); const [d, p, i] = L[Math.min(L.length - 1, seed)], k = p.k; k.tr ??= trunkR(this.species[k.name].v[k.v]); return k.tr ? { x: p.w[i * WS], z: p.w[i * WS + 2], y: p.m[i * 16 + 13], r: k.tr * p.w[i * WS + 4], h: k.h * p.w[i * WS + 5], d } : null;
  }

  // branches a bird could land on within r metres: { x, y, z (on the bark), r (half its thickness), yaw (the way the limb runs), top (the tip of a tree) }. Only trees that are really standing there
  perches(x, z, r) {
    const L = [], p = V3; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue;
      for (const g of c.packed || []) { const P = this.species[g.k.name].v[g.k.v].perch; if (!P?.length) continue; for (let i = 0; i < g.n; i++) { if (Math.hypot(g.w[i * WS] - x, g.w[i * WS + 2] - z) > r + g.k.reach) continue; M4.fromArray(g.m, i * 16); const s = g.w[i * WS + 4], yaw = Math.atan2(g.m[i * 16 + 8], g.m[i * 16 + 10]); for (const q of P) { p.set(q.x, q.y, q.z).applyMatrix4(M4); if (Math.hypot(p.x - x, p.z - z) < r) L.push({ x: p.x, y: p.y, z: p.z, r: q.r * s, yaw: yaw + q.a, top: q.top || 0 }); } } } }
    return L;
  }

  // The woods away from the mapped strip along the trail: one possible tree to every 4 m square, always the same one whoever asks: the grown woods round
  // you, the ring of pictures beyond and the hillsides behind. rho (0..1) = its rank: far off, high ranks are left out first
  wild(i, j, far = 0) {
    const rk = hash2(i + 8, j + 1), p = 0.55 * Math.min(1, this.q.density + 0.1); if (rk > p || (far && far > thinAt(rk / p))) return null;
    const x = (i + hash2(i, j)) * WILD, z = (j + hash2(j, i + 7)) * WILD, la = D.latOf(z), lo = D.lonOf(x); let cp = LAND.canopy(la, lo); if (cp < 0) cp = LAND.farCanopy(la, lo); if (!(cp >= 3)) return null;
    return { x, z, cp, rho: rk / p, rnd: rng((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0) };
  }
  // what grows round here, by the nearest mile of trail (kept for each 96 m square, so it never changes while you walk)
  mixFor(x, z) {
    if (this.mixId !== D.frame.id) { this.mixId = D.frame.id; this.mixes = new Map(); } const a = Math.floor(x / 96), b = Math.floor(z / 96), k = a + ',' + b; let v = this.mixes.get(k); if (v) return v;
    const t = nearest((a + 0.5) * 96, (b + 0.5) * 96, 1300), s = t ? t.s : this.playerMile * D.MI, m = LAND.mixAt(s) || LAND.mixAt(this.playerMile * D.MI); v = { mix: m || [0.2, 0.2, 0.1, 0.1, 0.2, 0.1, 0.1], mi: s / D.MI }; if (m) this.mixes.set(k, v); return v;
  }
  // its kind, size and colour
  treeOf(k, H, high, R, snag = 0) {
    let [name, tint] = KIND[k]; const conifer = k >= 12 && k <= 17;
    if (k === 15 && H > 16) name = 'tallspruce'; else if (conifer && H < 2.8 && high) name = 'krumm'; else if (!conifer && k !== 18 && H < 7) name = 'sapling';
    if (snag && R() < snag) { name = 'snag'; tint = [1, 1, 1]; } tint ||= SPTINT[name] || [1, 1, 1];
    const sy = clamp(H / this.species[name].v[0].h, 0.28, 2.1), j = 0.88 + R() * 0.24, w = 0.95 + R() * 0.1; return { name, sy, s: Math.pow(sy, 0.8), tint: [tint[0] * j * w, tint[1] * j, tint[2] * j], yaw: R() * 7 };
  }
  highAt(mi, h, z) { const b = biomeAt(mi, D.trueY(h), D.latOf(z)); return b === 'alpine' || b === 'ledge' || b === 'sprucefir'; }
  // the same patch as buildChunk would make, but only its trees and shrubs, as pictures (trees: the trees alone)
  buildOuter(cx, cz, trees = false) {
    meshing = true; try {
      const x = (cx + 0.5) * CH, z = (cz + 0.5) * CH, gi = nearest(x, z, 170), mid = gi ? gi.s / D.MI : this.playerMile, bio = gi ? ownBiome(mid, D.trueY(gi.y), D.latOf(cz * CH)) : wildBiome(x, z, mid);
      const c = { cx, cz, items: {} }; this.plant(c, bio, rockHere(mid, bio, sectionAt(mid)), mid, trees ? 2 : 1); this.pack(c); const o = this.cards(c); o.trees = trees; return o;
    } finally { meshing = false; }
  }
  buildChunk(cx, cz) { meshing = true; try { return this.buildChunk0(cx, cz); } finally { meshing = false; } }
  buildChunk0(cx, cz) {
    const x0 = cx * CH, z0 = cz * CH, ei = nearest(x0 + CH / 2, z0 + CH / 2, 40), VN = this.q.vn || (ei && this.q.det && emerald(ei.s) > 0.2 ? 21 : VN0), step = CH / (VN - 1);
    const g = gridGeo(VN), P = g.attributes.position.array, col = g.attributes.color.array;
    const trail = new Float32Array(VN * VN), mix = new Float32Array(VN * VN * 3), fx = new Float32Array(VN * VN * 4), info = {};
    const gi = nearest(x0 + CH / 2, z0 + CH / 2, 170);
    const mid = gi ? gi.s / D.MI : this.playerMile;
    const lat = D.latOf(z0), y0 = groundH(x0 + CH / 2, z0 + CH / 2);
    const bio = gi ? ownBiome(mid, D.trueY(gi.y), lat) : wildBiome(x0 + CH / 2, z0 + CH / 2, mid), sec0 = sectionAt(mid), rk = rockHere(mid, bio, sec0), high = bio === 'bald' || bio === 'alpine' || bio === 'ledge';
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const k = j * VN + i, x = x0 + i * step, z = z0 + j * step, h = groundH(x, z, info);
      P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z;
      trail[k] = info.d > 50 ? 50 : info.d * info.side;
      const hx = groundH(x + 1.5, z) - h, hz = groundH(x, z + 1.5) - h;
      const slope = Math.hypot(hx, hz) / 1.5, n = noise2(x * 0.05, z * 0.05);
      let moss = bio === 'sprucefir' ? 0.74 : bio === 'rhodo' ? 0.34 : bio === 'pine' ? 0.5 : 0.08 + n * 0.4;
      let rock = smooth(0.75, 1.3, slope) * 0.8 + rk * 0.18, grass = 0;
      moss = Math.max(0, Math.min(0.95, moss + (sec0.moss || 0)));
      if (bio === 'bald') { grass = 0.95; moss = 0.6; }
      if (bio === 'alpine') { rock = 0.55 + noise2(x * 0.11, z * 0.11) * 0.45; grass = 0.45; moss = 0.3; }
      { const gc = LAND.ground(D.latOf(z), D.lonOf(x)), cl = gc < 0 ? -1 : gc >> 5;       // grass, bare rock and woods where the photos show them
        if (gc < 0 && info.d > 170) { const k2 = LAND.cover(D.latOf(z), D.lonOf(x)), k3 = k2 < 0 ? LAND.farCover(D.latOf(z), D.lonOf(x)) : k2; if (k3 === 30 || k3 === 40) { grass = 0.9; moss = 0.45; } }
        if (cl === 0 && bio === 'bald') { grass = 0.25; moss = 0.3; } else if (cl === 1 && !high) { grass = 0.9; moss = 0.45; } else if (cl === 2 && high) rock = Math.max(rock, 0.75); }
      if (info.d < 1.2) rock = rk * 0.6;
      const mi = info.s >= 0 ? info.s / D.MI : mid, zone = zoneAt(mi);
      if (zone) {
        const f = zoneFade(zone, mi) * (1 - smooth(110, 165, info.d));
        if (zone.slab) mix[k * 3 + 1] = Math.max(rock, 0.9 * f);
        fx[k * 4] = (zone.snow || 0) * f; fx[k * 4 + 1] = (zone.slab || 0) * f; fx[k * 4 + 2] = (zone.straw || 0) * f * (zone.green ? -1 : 1); fx[k * 4 + 3] = zone.hunt ? -f : zone.vein || 0;
      }
      { const em = info.s >= 0 ? emerald(info.s) * (1 - smooth(110, 150, info.d)) : 0; if (em > 0) { moss = lerp(moss, 0.98, em) + em; rock *= 1 - 0.6 * em; grass *= 1 - em; } }
      mix[k * 3] = moss; mix[k * 3 + 1] = rock; mix[k * 3 + 2] = grass;
      const t = 0.92 + noise2(x * 0.4, z * 0.4) * 0.16;
      col[k * 3] = t; col[k * 3 + 1] = t; col[k * 3 + 2] = t;
    }
    g.setAttribute('aTrail', new THREE.BufferAttribute(trail, 1));
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 3));
    g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(VN * VN * 2), 2));
    // smooth normals from the height field, matching neighbours
    const N = g.attributes.normal.array, H = (i, j) => (i >= 0 && i < VN && j >= 0 && j < VN) ? P[(j * VN + i) * 3 + 1] : groundH(x0 + i * step, z0 + j * step);
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const sx = (H(i + 1, j) - H(i - 1, j)) / (2 * step), sz = (H(i, j + 1) - H(i, j - 1)) / (2 * step), l = Math.hypot(sx, 1, sz), o = (j * VN + i) * 3;
      N[o] = -sx / l; N[o + 1] = 1 / l; N[o + 2] = -sz / l;
    }
    const mesh = new THREE.Mesh(g, this.M.ground);
    mesh.receiveShadow = true;
    mesh.castShadow = false; if (FAST.order) mesh.renderOrder = ORDER.ground;
    g.computeBoundingSphere();
    this.scene.add(mesh);
    const c = { cx, cz, mesh, items: {} };
    this.plant(c, bio, rk, mid); this.pack(c);
    return c;
  }

  plant(c, bio, rk, mid, outer = 0) {
    const x0 = c.cx * CH, z0 = c.cz * CH, dens = this.q.density, pk = this.q.pack || 1, lush = pk < 1;
    const R = rng((Math.imul(Math.round(D.latOf(z0) * 4000), 73856093) ^ Math.imul(Math.round(D.lonOf(x0) * 4000), 19349663)) >>> 0);
    const info = {}, items = c.items, real = LAND.ready(mid * D.MI), mix = real && LAND.mixAt(mid * D.MI), glen = real ? LAND.coveAt(mid * D.MI) : 0;
    const EM = emerald(mid * D.MI) > 0.5, items_foot = [];
    const cls = (x, z) => { if (!real) return -1; const g = LAND.ground(D.latOf(z), D.lonOf(x)); return g < 0 ? -1 : g >> 5; };       // 0 woods 1 grass 2 bare 3 water 4 shrubs
    const add = (name, x, y, z, yaw, s, sy = s, rx = 0, rz = 0, tint) => {
      let a = items[name]; if (!a) a = items[name] = { m: [], c: [], v: [] };
      a.v.push(hash2(Math.round(x * 13), Math.round(z * 13)) * this.species[name].v.length | 0);
      M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
      for (let i = 0; i < 16; i++) a.m.push(M4.elements[i]);
      if (!tint && SPTINT[name]) { const t = SPTINT[name], j = 0.9 + R() * 0.2; tint = [t[0] * j, t[1] * j, t[2] * j]; }
      if (tint) a.c.push(tint[0], tint[1], tint[2]);
      else { const h = R(); a.c.push(0.78 + h * 0.4, 0.82 + h * 0.2 + R() * 0.16, 0.78 + R() * 0.26); }
      if (clears.length && !TRUNKS[name] && clears.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < (COVERS.has(name) ? c.r : c.r + 1.5) ** 2)) { a.m.length -= 16; a.c.length -= 3; a.v.pop(); if (!a.v.length) delete items[name]; }          // after the dice are thrown, so nothing else moves
    };
    // anything whose branches would reach into the walking space is stood further back, or left out
    const stand = (name, x, h, z, d, yaw, s, sy, rx, rz, tint) => {
      const sm = this.samples[name];
      if (!sm) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      if (d > sm.reach * s + 1.4) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      const t = nearest(x, z, sm.reach * s + 3);
      if (!t) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      const cx = t.x, cz = t.z, cs = t.s, len = Math.hypot(x - cx, z - cz) || 1, ox = (x - cx) / len, oz = (z - cz) / len;
      const a = D.pathPos(Math.max(0, cs - 2), {}), b = D.pathPos(cs + 2, {}), L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const fx = (b.x - a.x) / L, fz = (b.z - a.z) / L, grade = (b.y - a.y) / L, y0 = groundH(cx, cz);
      for (const push of [0, 0.9, 1.9, 3.2]) {
        const px = x + ox * push, pz = z + oz * push, py = push ? groundH(px, pz) + (h - groundH(x, z)) : h;
        M4.compose(P3.set(px, py, pz), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
        let hits = 0;
        for (let i = 0; i < sm.pts.length && hits < 2; i += 3) {
          V3.set(sm.pts[i], sm.pts[i + 1], sm.pts[i + 2]).applyMatrix4(M4);
          const along = (V3.x - cx) * fx + (V3.z - cz) * fz, across = Math.abs((V3.x - cx) * fz - (V3.z - cz) * fx), up = V3.y - y0 - grade * along;
          if (across < CLEAR.half && up > CLEAR.low && up < CLEAR.high && Math.abs(along) < 6) hits++;
        }
        if (hits < 2) return add(name, px, py, pz, yaw, s, sy, rx, rz, tint);
      }
    };
    const pick = (list) => { let t = R(); for (const [n, w] of list) { if ((t -= w) <= 0) return n; } return null; };
    const scatter = (spacing, fn) => {
      const n = Math.max(1, Math.round(CH / spacing));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = x0 + (i + R()) * CH / n, z = z0 + (j + R()) * CH / n;
        const h = groundH(x, z, info);
        fn(x, h, z, info.d, info.side, info.s);
      }
    };
    // ridge "windows": thin the trees on the side where the mountain falls away
    const openCache = new Map();
    const windowed = (ps, side) => {
      if (ps < 0 || real) return 0;                              // the real openings are in the canopy map
      const k = Math.round(ps / 60) * 2 + (side > 0 ? 1 : 0);
      let v = openCache.get(k);
      if (v === undefined) {
        const s = Math.round(ps / 60) * 60, a = D.pathPos(s - 12, {}), b = D.pathPos(s + 12, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        const rx = -(b.z - a.z) / l * side, rz = (b.x - a.x) / l * side;
        const drop = D.eleAt(s) - D.trueY(demXZ((a.x + b.x) / 2 + rx * 260, (a.z + b.z) / 2 + rz * 260));
        v = drop > 40 && noise2(s / 320, side * 7.3) > 0.42 ? smooth(40, 90, drop) * 0.92 : 0;
        openCache.set(k, v);
      }
      return v;
    };

    const TREES = {
      hardwood: [['oak', 0.3], ['beech', 0.26], ['maple', 0.18], ['sapling', 0.2], ['pole', 0.03]],
      laurel: [['oak', 0.28], ['beech', 0.2], ['pole', 0.2], ['sapling', 0.22]],
      rhodo: [['oak', 0.2], ['beech', 0.14], ['maple', 0.16], ['sapling', 0.2], ['spruce', 0.1]],
      sprucefir: [['spruce', 0.32], ['fir', 0.36], ['tallspruce', 0.12], ['pole', 0.14]],
      pine: [['pole', 0.3], ['tallspruce', 0.28], ['spruce', 0.2], ['fir', 0.14], ['sapling', 0.06]],
      bald: [['sapling', 0.004], ['fir', 0.004]],
      alpine: [['krumm', 0.07]], ledge: [['krumm', 0.42]], snow: [['krumm', 0.12]]
    };
    const zone = zoneAt(mid), straw = zone?.straw, open = bio === 'bald' || bio === 'alpine' || bio === 'ledge' || bio === 'snow', open0 = open;
    const mile = this.playerMile, rock = regionRock(mile), north = mile > 1513;
    if (north) {                                    // paper birch joins the woods from Massachusetts up
      TREES.hardwood = [['birch', 0.34], ['maple', 0.24], ['beech', 0.2], ['sapling', 0.18]];
      TREES.sprucefir = [['spruce', 0.3], ['fir', 0.34], ['tallspruce', 0.1], ['pole', 0.1], ['birch', 0.1]];
    }
    const sec = sectionAt(mid);
    if (sec.trees && FOREST.has(bio)) TREES[bio] = sec.trees;
    // grow one tree of a kind to its real height
    const grow = (k, H, x, h, z, d, side, rnd = R, high = bio === 'alpine' || bio === 'ledge' || bio === 'sprucefir') => {
      const t = this.treeOf(k, H, high, rnd, zone?.id === 'kuwohi' ? 0.2 : 0);
      if (EM && d < 50 && k >= 12 && k <= 17 && H > 7) { t.name = 'tallspruce'; t.sy = clamp(H * 1.12 / this.species.tallspruce.v[0].h, 0.4, 2); t.s = Math.pow(t.sy, 0.8); }                 // old spruce: a bare trunk with the green far up
      if (EM && d < 26 && !outer && H > 7 && hash2(Math.round(x * 9), Math.round(z * 9)) < 0.75) items_foot.push([x, h, z, 0.42 + 0.3 * t.s, d]);
      stand(t.name, x, h - 0.05, z, d, t.yaw, t.s, t.sy, (rnd() - 0.5) * 0.06, d < 5 ? -side * 0.03 : (rnd() - 0.5) * 0.06, t.tint);
    };
    const kindOf = (w, rnd = R) => { let t = 0; for (let i = 0; i < w.length; i++) t += w[i]; t *= rnd(); for (let i = 0; i < w.length; i++) if ((t -= w[i]) <= 0) return i; return 4; };
    if (real) {
      const a = [D.latOf(z0), D.latOf(z0 + CH)], o = [D.lonOf(x0), D.lonOf(x0 + CH)];
      LAND.trees(Math.min(...a), o[0], Math.max(...a), o[1], (la, lo, H, k) => {
        let x = (lo - D.frame.lon0) * D.frame.kx, z = -(la - D.frame.lat0) * D.frame.kz, h = groundH(x, z, info); const side = info.side; let d = info.d; if (d >= 50 || R() > dens + 0.15) return;
        if (d < 1.7) { const n = nearest(x, z, 8); if (!n) return; const l = Math.hypot(x - n.x, z - n.z) || 1, q = 1.75 + R() * 0.6; x = n.x + (x - n.x) / l * q; z = n.z + (z - n.z) / l * q; if (l < 0.05) x += q; h = groundH(x, z, info); d = info.d; if (d < 1.5) return; }       // a crown right over the path: its trunk stands beside it
        if ((zone?.id !== 'kuwohi' && H > 5 && d < 45 && this.openedByVista(x, z, d)) || onPad(x, z, 2.5) || (this.hidden(info.s, d) && d < 3)) return;
        grow(k, H * (0.94 + R() * 0.1), x, h, z, d, side);
      });
      // what the photos cannot see: young trees in the shade under the canopy
      const under = mix.map((w, i) => w * SHADE[i] + (i === 4 || i === 6 ? 0.02 : 0));
      const thick = bio === 'sprucefir';                          // spruce-fir woods are a thicket of young fir
      scatter(thick ? 3.3 : 6.4, (x, h, z, d, side, ps) => { if (d < (thick ? 1.8 : 2) || d >= 50 || R() > dens * (thick ? 0.62 : 0.75) || onPad(x, z, 2) || this.hidden(ps, d)) return; const g = LAND.ground(D.latOf(z), D.lonOf(x)); if (g < 0 || (g >> 5 && !(thick && g >> 5 === 4)) || (g & 31) < (thick ? 2 : 9)) return; if (EM) { const q = R(), r2 = R(); return q < 0.3 ? grow(15, 9 + r2 * 11, x, h, z, Math.max(d, 1.8), side) : q < 0.55 ? stand('snag', x, h - 0.05, z, d, R() * 7, 0.3 + r2 * 0.25, 0.42 + r2 * 0.5, (R() - 0.5) * 0.14, (R() - 0.5) * 0.14, [0.62, 0.55, 0.48]) : q < 0.68 ? grow(16, 0.9 + r2 * r2 * 3.5, x, h, z, d, side) : q < 0.76 ? grow(9, 4 + r2 * 4, x, h, z, d, side) : 0; }      // old woods: many bare trunks, thin dead poles, few young firs, a little yellow birch
        if (thick) return grow(R() < 0.85 ? 16 : 15, 1 + R() * R() * 5.5, x, h, z, d, side); grow(kindOf(under), 2.2 + R() * R() * Math.min(9, (g & 31) * 0.45), x, h, z, d, side); });
    }
    if (zone?.id === 'kuwohi') TREES.sprucefir = [['spruce', 0.3], ['fir', 0.36], ['snag', 0.24]];
    // beyond the photographed strip: right height, right kinds, about the right number
    if (real) for (let j = 0; j < CH / WILD; j++) for (let i = 0; i < CH / WILD; i++) {
      const t = this.wild(Math.round(x0 / WILD) + i, Math.round(z0 / WILD) + j); if (!t) continue; const h = groundH(t.x, t.z, info), d = info.d, side = info.side; if (d < 50 || onPad(t.x, t.z, 6)) continue; const m = this.mixFor(t.x, t.z), R2 = t.rnd;
      grow(kindOf(m.mix, R2), t.cp * (0.72 + R2() * 0.36), t.x, h, t.z, d, side, R2, this.highAt(m.mi, h, t.z));
    }
    if (!real) scatter((bio === 'pine' || bio === 'sprucefir' ? 3.4 : bio === 'ledge' ? 2.8 : open ? 6 : 4.2) * (open ? 1 : 0.92 + 0.08 * pk), (x, h, z, d, side, ps) => {
      if (d < 1.9 || R() > dens + 0.1) return;
      if ((zone?.id !== 'kuwohi' && this.openedByVista(x, z, d)) || onPad(x, z, 6)) return;
      const w = open ? 0 : windowed(ps, side);
      if (straw) return;
      if (this.hidden(ps, d) && d < 3) return;
      if (bio === 'ledge' && (d < 4.5 || noise2(x * 0.07, z * 0.07) < 0.52)) return;
      if (bio === 'snow' && d < 9) return;
      if (d < 70 && R() < w) return;
      const n = pick(TREES[bio]); if (!n) return;
      if (n === 'krumm' && d < 3.5) return;
      if (zone?.hunt && R() < 0.7) return;
      const s = (0.72 + R() * 0.6) * (n !== 'krumm' ? 1 : bio === 'ledge' ? (zone?.vein ? 0.55 : 1.05) : 0.65);
      const lean = d < 5 ? -side * 0.05 : (R() - 0.5) * 0.08;
      stand(n, x, h - 0.05, z, d, R() * 7, s * (d < 3 ? 0.75 : 1), s, (R() - 0.5) * 0.08, lean);
    });

    if (outer === 2) return;
    // evergreens carry the winter woods: thickest in the south
    const lat = D.latOf(z0), south = lat < 38.5, middle = lat < 42;
    if (bio === 'hardwood' && south && !sec.trees) TREES.hardwood = [['spruce', 0.12], ...TREES.hardwood];
    const SHRUBS = {
      hardwood: south ? [['laurel', 0.34], ['greenrhodo', 0.3], ['bush', 0.12], ['sapling', 0.18]] : middle ? [['laurel', 0.26], ['bush', 0.28], ['sapling', 0.2]] : [['fir', 0.1], ['bush', 0.3], ['sapling', 0.2]], laurel: [['laurel', 0.58], ['bush', 0.2], ['sapling', 0.08]], rhodo: [['greenrhodo', 0.46], ['bush', 0.16], ['sapling', 0.1]],
      sprucefir: [['fir', 0.18], ['bush', 0.12]], pine: [['fir', 0.1], ['bush', 0.14]], bald: [['azalea', 0.26], ['bush', 0.12]], alpine: [['krumm', 0.07], ['bush', 0.04]],
      ledge: [['krumm', 0.16], ['bush', 0.03]], snow: []
    };
    if (sec.shrubs && FOREST.has(bio)) SHRUBS[bio] = sec.shrubs;
    scatter(2.55 * pk, (x, h, z, d, side, ps) => {
      if (d < 1.5 || onPad(x, z, 1) || R() > dens || this.hidden(ps, d)) return;
      if (bio === 'bald' && noise2(x * 0.06, z * 0.06) < (d < 9 ? 0.4 : 0.6)) return;
      const w = windowed(ps, side);
      if ((straw && (d < 35 || R() > 0.12)) || (bio === 'ledge' && d < 3.5)) return;
      if (zone?.hunt) return;
      const gc = cls(x, z); if (gc === 3 || (gc === 2 && R() < 0.85) || (gc === 1 && bio !== 'bald' && R() < 0.88) || (gc === 1 && bio === 'bald' && R() < 0.4)) return;
      const n = pick(gc === 0 && bio === 'bald' ? SHRUBS.hardwood : SHRUBS[bio]); if (!n) return;
      if (d < 30 && R() < w * 0.75) return;
      let s = 0.6 + R() * 0.7;
      if (this.openedByVista(x, z, d) || w > 0.3) s *= 0.55;
      if (d < 2.4) s *= 0.7;
      const evergreen = n === 'laurel' || n === 'greenrhodo';
      if (evergreen) s *= 1.45;
      { const k = n === 'fir' ? s * 0.3 : s; stand(n, x, h - (n === 'fir' ? 0.1 : 0.02), z, d, R() * 7, k, k, 0, 0); }
    });

    if (south && (bio === 'hardwood' || bio === 'laurel' || bio === 'rhodo' || mid < 0.2)) scatter(2.5, (x, h, z, d, side, ps) => {
      if (d < 2.1 || d > 24 || onPad(x, z, 2) || R() > dens || this.hidden(ps, d) || straw) return;
      if (noise2(x * 0.045 + 7, z * 0.045) < (mid < 0.2 ? 0.28 : 0.36) || this.openedByVista(x, z, d) || R() < windowed(ps, side)) return;
      const gc = cls(x, z); if (gc > 0 && gc < 4) return; if (real && R() > (Math.abs(glen) > 25 ? 0.95 : 0.55)) return;       // rhododendron fills the coves, laurel the dry ridges
      const n = (real ? R() * 60 - 30 > glen : bio === 'rhodo' || R() < 0.45) ? 'greenrhodo' : 'laurel', s = (0.95 + R() * 0.65) * (d < 3.5 ? 0.72 : 1.15);
      stand(n, x, h - 0.05, z, d, R() * 7, s, s, 0, 0);
    });

    if (outer) return;                                                      // (everything above draws its random numbers in the same order either way)
    if (mid < 0.2) SHRUBS.bald = [['laurel', 0.34], ['greenrhodo', 0.22], ['bush', 0.08]];       // Springer's summit is ringed with laurel
    const COVER = {
      hardwood: [['galax', south ? 0.22 : 0.08], ['evfern', 0.12], ['herb', south ? 0.26 : 0.32], ['fern', 0.2], ['grass', 0.22]], laurel: [['herb', 0.28], ['fern', 0.2], ['grass', 0.3]],
      rhodo: [['fern', 0.45], ['herb', 0.26], ['grass', 0.1]], sprucefir: [['fern', 0.42], ['herb', 0.18], ['grass', 0.1]], pine: [['herb', 0.24], ['fern', 0.28], ['grass', 0.18]],
      bald: [['grass', 0.5], ['meadow', 0.36], ['herb', 0.12]], alpine: [['grass', 0.16]],
      ledge: [['drygrass', 0.1]], snow: [['drygrass', 0.14]]
    };
    if (sec.cover && FOREST.has(bio)) COVER[bio] = sec.cover;
    scatter(0.98 * (lush ? 0.88 : 1), (x, h, z, d, side) => {
      if (d < 0.75 || onPad(x, z, 0)) return;
      const gc = cls(x, z), field = gc === 1 && bio !== 'bald' && !open; if (gc === 3) return; if (gc === 2 && open && R() < 0.75) return;
      const patch = noise2(x * 0.11 + 40, z * 0.11), r = R();
      if (straw) {                                              // waist-high dry grass, thick to the path edge
        if (d < 1.0 || R() > dens + 0.2) return;
        for (let i = 0; i < 3; i++) { const s = 0.55 + R() * 0.6, t = R(); add(zone.green ? 'meadow' : 'drygrass', x + (R() - 0.5) * 1.1, h - 0.03, z + (R() - 0.5) * 1.1, R() * 7, s, s * (d < 2 ? 0.8 : 1.1 + R() * 0.5), (R() - 0.5) * 0.25, (R() - 0.5) * 0.25, zone.green ? [0.9 + t * 0.2, 0.95 + t * 0.2, 0.85 + R() * 0.2] : [0.8 + t * 0.35, 0.8 + t * 0.32, 0.78 + R() * 0.3]); }
        return;
      }
      if (EM && !field && R() > smooth(0.42, 0.62, patch) * 0.95 + 0.1) return;                    // ferns stand in drifts, with open moss between
      if (r > dens * (0.45 + patch * 1.1) + (bio === 'bald' || field ? 0.35 : 0)) return;
      let n = pick(field ? COVER.bald : gc === 0 && bio === 'bald' ? COVER.hardwood : COVER[bio]); if (!n) return; if (EM && n !== 'fern') n = R() < 0.6 ? 'fern' : 'evfern';
      if (d < 2.6 && (bio === 'hardwood' || bio === 'laurel') && R() < 0.5) n = 'grass';
      const s = (0.5 + R() * 0.75) * (d < 1.4 ? 0.55 : 1) * (bio === 'bald' ? 1.15 : open ? 0.62 : 1);
      add(n, x, h - 0.02, z, R() * 7, n === 'drygrass' ? s * 1.3 : n === 'galax' || n === 'evfern' ? s * 1.5 : s, n === 'drygrass' ? s * 0.45 : n === 'galax' || n === 'evfern' ? s * 1.3 : s, 0, 0, n === 'drygrass' ? (bio === 'snow' ? [0.62, 0.55, 0.46] : [0.55, 0.52, 0.45]) : n === 'herb' && sec.bloom && R() < 0.45 ? sec.bloom : undefined);
      if (n === 'fern' && d > 1.8 && d < 16) for (let i = 0; i < (lush ? 2 : 1); i++) {
        const fx = x + (R() - 0.5) * 1.1, fz = z + (R() - 0.5) * 1.1, k = s * (0.45 + R() * 0.45);
        add('fern', fx, groundH(fx, fz) - 0.03, fz, R() * 7, k, k * (0.8 + R() * 0.4), (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, [0.62 + R() * 0.3, 0.72 + R() * 0.2, 0.6]);
      }
    });
    if (EM) {
      for (const [x, h, z, s, d] of items_foot) add('mossmound', x + (R() - 0.5) * 0.1, h - s * 0.08, z + (R() - 0.5) * 0.1, R() * 7, s * (d < 2.4 ? 0.7 : 1), s * 0.55, 0, 0, [1, 1, 1]);        // moss climbs the foot of every tree
      scatter(3.1, (x, h, z, d) => {                              // boulders the moss has swallowed
        if (d < 1.7 || d > 55 || onPad(x, z, 1) || R() > 0.34 + 0.66 * smooth(0.38, 0.6, noise2(x * 0.075 + 3, z * 0.075 + 60))) return; const s = Math.min((d - 0.85) * 0.75, 0.45 + R() * R() * 1.9);
        add('mossmound', x, h - s * 0.24, z, R() * 7, s, s * (0.62 + R() * 0.45), (R() - 0.5) * 0.25, (R() - 0.5) * 0.25, [1, 1, 1]);
      });
      if (this.q.det) { const g = this.q.det > 1 ? 0.42 : 0.66, n = Math.round(CH / g);         // loose fronds near the path (asks for the ground only where one will stand: this runs on phones)
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + R()) * g, z = z0 + (j + R()) * g, u = R(), s = 0.6 + R() * 0.8, t = R(); if (u > 0.8) continue; const q = nearest(x, z, 11); if (!q || q.d < 0.62 || q.d > 11 || onPad(x, z, 0)) continue; add('feather', x, groundH(x, z) - 0.015, z, t * 7, s, undefined, (u - 0.4) * 0.6, (t - 0.5) * 0.5, [1.5 + t * 1.1, 1.5 + t * 0.6, 0.45]); } }
      scatter(6, (x, h, z, d) => { if (d < 2.6 || R() > 0.4 || onPad(x, z, 2)) return; const l = 0.7 + R() * 0.7; add('log', x, h + 0.12 * l, z, R() * 7, l, undefined, 0, (R() - 0.5) * 0.2, [0.8, 1.05, 0.5]); });
    }
    // rocks, logs, mossy boulders
    scatter(5, (x, h, z, d, side) => {
      if (d < 1.6 || onPad(x, z, 1) || straw) return;
      const r = R();
      if (r < 0.05 + rk * 0.14 + (open && cls(x, z) === 2 ? 0.3 : 0)) {
        const s = 0.25 + R() * R() * (d > 4 ? 1.9 : 0.6);
        add(EM ? 'mossmound' : rock.sharp ? 'slab' : open ? 'rock' : 'mossrock', x, h + s * (EM ? -0.18 : 0.12), z, R() * 7, s, s * (0.6 + R() * 0.7), 0, (R() - 0.5) * 0.3, rock.tint);
      } else if (r < 0.085 + rk * 0.14 && d > 3.6 && !open) {
        { const st = hash2(Math.round(x * 7), Math.round(z * 7)) < 0.28, ls = 0.6 + R() * 0.7; add(st ? 'stump' : 'log', x, h + (st ? 0.3 * ls : 0.16 * ls), z, R() * 7, ls, undefined, 0, (R() - 0.5) * 0.15); }
      }
    });
    // boulder fields: where the lidar shows the ground broken into blocks (Tinker Cliffs, Dragon's Tooth, the Wildcats...), and the whole mile of Mahoosuc Notch
    { const rl = real ? LAND.rockAt(mid * D.MI) : 0, notch = mid > 1921.6 && mid < 1922.85, blocks = notch ? 1 : clamp((rl - 88) / 130, 0, 0.75);
      if (blocks > 0.04 && !straw) scatter(notch ? 2.7 : 3.6, (x, h, z, d) => {
        if (d < 1.5 || d > 46 || R() > blocks * (notch && d < 9 ? 0.85 : 0.5) || onPad(x, z, 1)) return; const s = Math.min(d < 3 ? (d - 0.9) * 0.62 : 9, (notch ? 0.6 : 0.35) + R() * R() * (notch ? 2.7 : 1.7));
        add(rock.sharp || R() < 0.35 ? (EM ? 'mossmound' : 'rock') : EM ? 'mossmound' : 'mossrock', x, h + s * 0.1, z, R() * 7, s, s * (0.65 + R() * 0.55), (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, rock.tint); }); }
    if (zone?.hunt) {
      scatter(1.75, (x, h, z, d) => {                               // granite heaped along the ridge
        if (d < 1.5 || onPad(x, z, 1) || noise2(x * 0.09 + 3, z * 0.09) < (d < 12 ? 0.36 : 0.45)) return;
        const s = (0.2 + R() * R() * R() * 1.5) * (d < 3 ? 0.55 : 1);
        add(R() < 0.6 ? 'rock' : 'slab', x, h + s * 0.14, z, R() * 7, s, s * (0.45 + R() * 0.4), (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, rock.tint);
      });
      scatter(1.6, (x, h, z, d) => {                                // ground-hugging fir and crowberry, grey dead brush
        if (d < 1.7 || onPad(x, z, 1) || noise2(x * 0.075 + 21, z * 0.075) < 0.45) return;
        const s = 0.45 + R() * 0.6;
        if (R() < 0.1) { for (let i = 0; i < 5; i++) add('stick', x + R() - 0.5, h + 0.12 + R() * 0.15, z + R() - 0.5, R() * 7, 0.5 + R() * 0.5, undefined, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8, [1.9, 1.85, 1.8]); return; }
        add('bush', x, h - 0.08, z, R() * 7, s * 0.95, s * (0.32 + R() * 0.2), 0, 0, [0.62, 0.7, 0.55]);
      });
    }
    // fallen branches and small stones, so no bank is ever smooth
    if (!open && !straw) scatter(2.1, (x, h, z, d) => {
      if (d < 1.0 || d > 16 || onPad(x, z, 1)) return;
      const r = R();
      if (r < 0.2) { if (rk < 0.35) add('stick', x, h + 0.02, z, R() * 7, 0.35 + R() * 0.65, undefined, (R() - 0.5) * 0.2, (R() - 0.5) * 0.35, [1.5, 1.35, 1.15]); }
      else if (r < 0.36) { const s = 0.06 + R() * R() * 0.22; add('stone', x, h + s * 0.1, z, R() * 7, s, s * (0.6 + R()), 0, 0, rock.tint); }
    });
    // things that belong to the path itself
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k];
      if (p.x < x0 || p.x >= x0 + CH || p.z < z0 || p.z >= z0 + CH) continue;
      if (onRoad(p.x, p.z)) continue;                              // no log steps, stones or blazes lying on a road
      const q = pts[k + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, rx = -fz, rz = fx;
      const heading = Math.atan2(-fx, -fz), grade = (q.y - p.y) / 4, u = Math.round(p.s / 4);
      const at = (along, lat) => { const x = p.x + fx * along + rx * lat, z = p.z + fz * along + rz * lat; return [x, groundH(x, z), z]; };
      // log steps on the steep pitches
      if (!open && Math.abs(grade) > 0.2 && hash2(u >> 5, 3) > 0.35) for (const t of [0.4, 2.4]) {
        const [x, h, z] = at(t, (R() - 0.5) * 0.2);
        add('step', x, h + 0.04, z, heading + (R() - 0.5) * 0.25, 0.75 + R() * 0.2, 0.9);
      }
      const stones = treadAt(p.s / D.MI) ? 0 : 1 + rk * 7;
      for (let i = 0; i < stones; i++) {
        if (straw || R() > 0.7) continue;
        const [x, h, z] = at(R() * 4, (R() - 0.5) * (R() < 0.6 ? 1.3 : 2.6));
        const s = 0.04 + R() * R() * (0.14 + rk * 0.2);
        add(rock.sharp ? 'slab' : 'stone', x, h + s * 0.08, z, R() * 7, s, s * (rock.sharp ? 0.6 + R() * 0.6 : 0.7 + R()), rock.sharp ? (R() - 0.5) * 0.7 : 0, rock.sharp ? (R() - 0.5) * 0.7 : 0, rock.tint);
      }
      if ((bio === 'sprucefir' || bio === 'rhodo' || bio === 'hardwood') && R() < 0.14) {
        const [x, h, z] = at(R() * 4, (R() - 0.5) * 0.8);
        add('root', x, h - 0.015, z, heading + (R() - 0.5) * 1.2, 0.5 + R() * 0.5, 0.5);
      }
      // New Jersey boardwalk and Maine bog bridges over the wet flats
      const bm = p.s / D.MI;
      const made = treadAt(bm);                                     // surveyed boardwalk; elsewhere in Maine, bog bridges over the wet flats
      if ((!made && mile > 1990 && noise2(p.s / 260, 9) > 0.62 && Math.abs(grade) < 0.05))  for (let t = 0; t < 4; t += 0.36) {
        const [x, h, z] = at(t, 0);
        add('bogboard', x, h + 0.07, z, heading + (R() - 0.5) * 0.06, 0.8, 1, 0, 0, [0.95, 0.9, 0.82]);
      }
      // rhododendron tunnel: arching stems on both sides
      if (bio === 'rhodo' && !this.hidden(p.s, 0) && (!real || noise2(p.s / 85, 4) > 0.52)) for (const side of [-1, 1]) {
        if (R() > 0.88) continue;
        const [x, h, z] = at(R() * 4, side * (2.1 + R() * 1.2));
        if (onPad(x, z, 1)) continue;                              // not in a creek or on a shelter's ground
        { const k = 0.85 + R() * 0.35; stand('rhodo', x, h - 0.1, z, Math.hypot(x - p.x, z - p.z), heading + (side > 0 ? Math.PI : 0) + (R() - 0.5) * 0.5, k, k, 0, 0); }
      }
      // white blazes: on a trunk in the woods, on a post or rock in the open
      if (u % 16 === 0 && zone?.hunt) {                            // paint on a boulder; no posts up here
        const side = hash2(u, 9) < 0.5 ? -1 : 1, [x, h, z] = at(2, side * 1.7);
        add('rock', x, h + 0.2, z, 0, 0.55, 0.6, 0, 0, rock.tint);
        add('blaze', x + Math.sin(heading) * 0.56, h + 0.45, z + Math.cos(heading) * 0.56, heading, 1, 1, 0, 0, [1, 1, 1]);
      } else if (u % 16 === 0) {
        const side = hash2(u, 9) < 0.5 ? -1 : 1, [x, h, z] = at(2, side * 1.55), gc = cls(x, z), open = gc < 0 ? open0 : gc !== 0;
        if (onPad(x, z, 0.2)) continue;
        add(open ? 'post' : 'trunk', x, h - 0.05, z, 0, 1);
        add('blaze', x + Math.sin(heading) * (open ? 0.085 : 0.17), h + 1.4, z + Math.cos(heading) * (open ? 0.085 : 0.17), heading, 1, 1, 0, 0, [1, 1, 1]);
      }
      if (zone?.hunt) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        if (R() > 0.7) continue;
        const s = 0.22 + R() * R() * 0.75, [x, h, z] = at(R() * 4, side * (1.15 + s + R() * R() * 2.6));
        add(R() < 0.65 ? 'rock' : 'slab', x, h + s * 0.16, z, R() * 7, s, s * (0.5 + R() * 0.45), (R() - 0.5) * 0.35, (R() - 0.5) * 0.35, rock.tint);
      }
      // cairns above treeline
      if ((bio === 'alpine' && !zone?.hunt && u % 7 === 0) || ((bio === 'ledge' || bio === 'snow') && u % 15 === 0)) {
        const [x, h, z] = at(1, (hash2(u, 4) < 0.5 ? -1 : 1) * 1.5);
        for (let i = 0; i < 4; i++) add('stone', x, h + 0.1 + i * 0.17, z, R() * 7, 0.3 - i * 0.05, 0.3, 0, 0, [1.05, 1.03, 0.98]);
      }
    }
  }

  // pack one chunk's plants per kind: matrices, tints and the spheres used for culling
  pack(c) {
    c.packed = []; let lo = 1e9, hi = -1e9;
    for (const [name, a] of Object.entries(c.items)) this.kindOf[name].forEach((k, vi) => {
      const ids = []; for (let i = 0; i < a.v.length; i++) if (a.v[i] === vi) ids.push(i);
      if (!ids.length) return;
      const n = ids.length, m = new Float32Array(n * 16), t = new Float32Array(n * 3), w = new Float32Array(n * WS);
      ids.forEach((i, j) => {
        for (let q = 0; q < 16; q++) m[j * 16 + q] = a.m[i * 16 + q]; for (let q = 0; q < 3; q++) t[j * 3 + q] = a.c[i * 3 + q];
        const o = i * 16, s = Math.hypot(a.m[o], a.m[o + 1], a.m[o + 2]), sy = Math.hypot(a.m[o + 4], a.m[o + 5], a.m[o + 6]), h = k.h * sy, x = a.m[o + 12], y = a.m[o + 13], z = a.m[o + 14];
        w[j * WS] = x; w[j * WS + 1] = y + h * 0.5; w[j * WS + 2] = z; w[j * WS + 3] = Math.hypot(h * 0.5, k.reach * s) + 0.2; w[j * WS + 4] = s; w[j * WS + 5] = sy; w[j * WS + 6] = (Math.abs(a.m[o]) * 7.13 + Math.abs(a.m[o + 2]) * 11.71) % 1; lo = Math.min(lo, y); hi = Math.max(hi, y + h);
      });
      c.packed.push({ k, n, m, t, w });
    });
    c.items = null; if (lo > hi) lo = hi = 0; c.cy = (lo + hi) / 2; c.rad = Math.hypot(CH * 0.72, (hi - lo) / 2) + 5;
  }
  // the pictures of one patch's trees and shrubs. Beyond the grown patches there is a wide ring of patches that are only this: the very same plants you
  // will walk up to later, so nothing changes places on the way
  cards(c) {
    let n = 0; for (const g of c.packed) if (g.k.cell >= 0) n += g.n; const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3); let q = 0;
    for (const g of c.packed) if (g.k.cell >= 0) for (let i = 0; i < g.n; i++) this.card(g, i, A, B, C, q++);
    return { cx: c.cx, cz: c.cz, A, B, C, n };
  }
  card(g, i, A, B, C, q) {
    const k = g.k, D2 = this.bake.dims[k.cell], w = g.w, o = i * WS, m = g.m, e = i * 16, a = q * 4;
    A[a] = w[o]; A[a + 1] = m[e + 13]; A[a + 2] = w[o + 2]; A[a + 3] = Math.atan2(-m[e + 2], m[e]); B[a] = D2[0] * w[o + 4]; B[a + 1] = D2[1] * w[o + 5]; B[a + 2] = k.cell; B[a + 3] = k.far[k.lods.length - 1]; C[q * 3] = g.t[i * 3]; C[q * 3 + 1] = g.t[i * 3 + 1]; C[q * 3 + 2] = g.t[i * 3 + 2];
  }
  // the pictures in squares of TILE metres, so three.js can leave out every square you are not looking at (it used to draw all of them, behind you too)
  tile(set, key, parts, n, sign) {
    this.untile(set, key); if (!n) return; const g = new THREE.InstancedBufferGeometry(), b = this.impBase; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, b[k]); g.setIndex(b.index);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3); let q = 0; for (const p of parts) { A.set(p.A, q * 4); B.set(p.B, q * 4); C.set(p.C, q * 3); q += p.n; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = A[i * 4], y = A[i * 4 + 1], z = A[i * 4 + 2], w = B[i * 4] * 0.7; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); z0 = Math.min(z0, z - w); z1 = Math.max(z1, z + w); y0 = Math.min(y0, y); y1 = Math.max(y1, y + B[i * 4 + 1]); }
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1);
    const m = new THREE.Mesh(g, this.M.impostor); m.receiveShadow = false; m.renderOrder = 4; m.userData.sign = sign; this.scene.add(m); set.set(key, m);
  }
  untile(set, key) { const m = set.get(key); if (!m) return; this.scene.remove(m); for (const k of ['position', 'normal', 'uv']) m.geometry.deleteAttribute(k); m.geometry.setIndex(null); m.geometry.dispose(); set.delete(key); }
  setOuter() {
    if (FAST.order) {                                             // only the squares whose patches changed are sent to the graphics chip again
      this.outDirty = false; const by = new Map(), set = this.tiles.out; let id = 0;
      for (const o of this.outer.values()) { if (!o.n) continue; o.id ||= (this.outId = (this.outId || 0) + 1); const k = Math.floor(o.cx * CH / TILE) + ',' + Math.floor(o.cz * CH / TILE); let l = by.get(k); if (!l) by.set(k, l = []); l.push(o); }
      for (const k of [...set.keys()]) if (!by.has(k)) this.untile(set, k);
      for (const [k, l] of by) { const sign = l.map((o) => o.id).join(); if (set.get(k)?.userData.sign !== sign) this.tile(set, k, l, l.reduce((a, o) => a + o.n, 0), sign); }
      return;
    }
    this.outDirty = false; const G = this.impOut.geometry, cap = this.impOut.userData.cap, [a, b, c] = ['iA', 'iB', 'iC'].map((k) => G.attributes[k]); let n = 0;
    for (const o of this.outer.values()) { const k = Math.min(o.n, cap - n); if (k <= 0) continue; a.array.set(k < o.n ? o.A.subarray(0, k * 4) : o.A, n * 4); b.array.set(k < o.n ? o.B.subarray(0, k * 4) : o.B, n * 4); c.array.set(k < o.n ? o.C.subarray(0, k * 3) : o.C, n * 3); n += k; }
    G.instanceCount = n; for (const x of [a, b, c]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * x.itemSize); x.needsUpdate = true; }
  }
  compose() { this.camKey = null; this.shKey = null; }

  // choose what this view needs: drop everything outside the picture, and pick a level of detail for the rest
  cull(cam, force) {
    const K = this.camKey, p = cam.position, q = cam.quaternion, fov = cam.fov;
    if (!force && K && Math.hypot(p.x - K.x, p.y - K.y, p.z - K.z) < 0.6 && Math.abs(q.x * K.qx + q.y * K.qy + q.z * K.qz + q.w * K.qw) > 0.99985 && K.fov === fov && K.a === cam.aspect) return;
    this.camKey = { x: p.x, y: p.y, z: p.z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, fov, a: cam.aspect };
    CC.fov = Math.min(150, fov + 9); CC.aspect = cam.aspect * 1.06; CC.near = 0.1; CC.far = 400; CC.updateProjectionMatrix(); CC.position.copy(p); CC.quaternion.copy(q); CC.updateMatrixWorld(); CC.matrixWorldInverse.copy(CC.matrixWorld).invert();
    FR.setFromProjectionMatrix(M4.multiplyMatrices(CC.projectionMatrix, CC.matrixWorldInverse));
    const pl = FR.planes, LK = this.q.lod, gR = uGndR.value, eR = uEdgeR.value, iA = this.impNear.geometry.attributes.iA.array, iB = this.impNear.geometry.attributes.iB.array, iC = this.impNear.geometry.attributes.iC.array, icap = this.impNear.userData.cap; let ni = 0;
    for (const k of this.kinds) for (const l of k.lods) l.n = 0;
    const list = []; for (const c of this.chunks.values()) { SP.center.set((c.cx + 0.5) * CH, c.cy, (c.cz + 0.5) * CH); SP.radius = c.rad; if (FR.intersectsSphere(SP)) list.push([(SP.center.x - p.x) ** 2 + (SP.center.z - p.z) ** 2, c]); }
    list.sort((a, b) => a[0] - b[0]);                                            // near first: early depth rejection saves the most work
    for (const [d2, c] of list) for (const g of c.packed) {
      const k = g.k, far = k.far, L = k.lods.length, w = g.w, F = far[L - 1] * LK, last = k.cell >= 0 ? 1e9 : Math.min(F, k.cover ? gR : eR), max = last + 1;
      if (d2 > (max + CH) ** 2) continue;
      for (let i = 0, o = 0; i < g.n; i++, o += WS) {
        const x = w[o], y = w[o + 1], z = w[o + 2], r = w[o + 3], d = Math.hypot(x - p.x, z - p.z); if (d > max || (last < 1e9 && d > last * (k.cover ? 0.4 + 0.6 * w[o + 6] : 0.6 + 0.4 * w[o + 6]) + 0.8)) continue;
        let out = false; for (let j = 0; j < 5; j++) { const P = pl[j]; if (P.normal.x * x + P.normal.y * y + P.normal.z * z + P.constant < -r) { out = true; break; } } if (out) continue;
        for (let l = 0; l < L; l++) {                                            // both levels are drawn while one melts into the other
          if (l && d < far[l - 1] * LK - 2.3) break; if (d > far[l] * LK + 2.3) continue;
          put(k.lods[l], g, i);
        }
        if (k.cell >= 0 && d > F * 0.84 - 1.2 && ni < icap) this.card(g, i, iA, iB, iC, ni++);
      }
    }
    for (const k of this.kinds) for (const l of k.lods) flush(l);
    const ig = this.impNear.geometry; ig.instanceCount = ni; for (const n of ['iA', 'iB', 'iC']) { const a = ig.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, ni * a.itemSize); a.needsUpdate = true; }
  }
  // the plants inside the sun's shadow box, whether or not you are looking at them
  cullShadow(x, z) {
    if (this.shKey && Math.hypot(x - this.shKey[0], z - this.shKey[1]) < 3) return; this.shKey = [x, z];
    const R = (this.q.shadowExt || 32) + 5, low = this.q.det === 0, near = low ? 0 : 14 * this.q.lod;
    for (const k of this.kinds) if (k.sh) k.sh.n = 0;
    for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > R + CH || Math.abs((c.cz + 0.5) * CH - z) > R + CH) continue;
      for (const g of c.packed) { if (!g.k.sh) continue; const lim = g.k.cover ? near : R + 4; if (!lim) continue; for (let i = 0; i < g.n; i++) if (Math.hypot(g.w[i * WS] - x, g.w[i * WS + 2] - z) < lim + (g.k.cover ? 0 : g.w[i * WS + 3] * 0.5)) put(g.k.sh, g, i); } }
    for (const k of this.kinds) if (k.sh) { flush(k.sh); for (const m of k.sh.meshes) { m.userData.n = m.count; if (m.userData.broad && this.leafShade === false) m.visible = false; m.count = 0; } }
  }
  // only the plants whose shadow falls in one patch of the shadow map (src/shade.js): box = [left, right, bottom, top] in metres from the middle of the map
  cullShadowBox({ to: { pose: p }, box: [u0, u1, v0, v1] }) {
    const R = (this.q.shadowExt || 32) + 5, near = this.q.det === 0 ? 0 : 14 * this.q.lod, { T, r, u } = p;
    for (const k of this.kinds) if (k.sh) k.sh.n = 0;
    for (const c of this.chunks.values()) { const X = (c.cx + 0.5) * CH, Z = (c.cz + 0.5) * CH; if (Math.abs(X - T.x) > R + CH || Math.abs(Z - T.z) > R + CH) continue;
      const dx = X - T.x, dy = c.cy - T.y, dz = Z - T.z, a = dx * r[0] + dz * r[2], b = dx * u[0] + dy * u[1] + dz * u[2], q = c.rad + 1; if (a < u0 - q || a > u1 + q || b < v0 - q || b > v1 + q) continue;
      for (const g of c.packed) { const k = g.k, w = g.w; if (!k.sh) continue; const lim = k.cover ? near : R + 4; if (!lim) continue;
        for (let i = 0, o = 0; i < g.n; i++, o += WS) { const x = w[o] - T.x, y = w[o + 1] - T.y, z = w[o + 2] - T.z, s = w[o + 3] + 0.6, a = x * r[0] + z * r[2]; if (a < u0 - s || a > u1 + s) continue; const b = x * u[0] + y * u[1] + z * u[2]; if (b < v0 - s || b > v1 + s) continue;
          if (Math.hypot(x, z) < lim + (k.cover ? 0 : w[o + 3] * 0.5)) put(k.sh, g, i); } } }
    for (const k of this.kinds) if (k.sh) { flush(k.sh); for (const m of k.sh.meshes) { m.userData.n = m.count; m.count = 0; } }
  }
  shadowPass(on) { for (const k of this.kinds) if (k.sh) for (const m of k.sh.meshes) m.visible = on && m.userData.n > 0 && !(m.userData.broad && this.leafShade === false); }

  // ---- the wider land is rebuilt a slice at a time in spare arrays and swapped in whole, so walking never stutters ----
  *midJob(px, pz) {
    const cx = Math.round(px / 120) * 120, cz = Math.round(pz / 120) * 120, n = this.nb, info = {}, P = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), F = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      meshing = true;
      for (let i = 0; i < n; i++) {
        const k = j * n + i, x = cx - HALF_B + i * CELL_B, z = cz - HALF_B + j * CELL_B, h = groundH(x, z, info); P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z;
        const { c, f } = farColor(COL, x, z, h, info.s >= 0 ? info.s / D.MI : this.playerMile, D.latOf(z), info.d); C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; F[k] = f * 0.8;
      }
      meshing = false; if (j % 3 === 2) yield;
    }
    const imp = this.impostorList(cx, cz); let r; while (!(r = imp.next()).done) yield;
    const g = this.mid.geometry; g.attributes.position.array.set(P); g.attributes.color.array.set(C); g.attributes.aForest.array.set(F); gridNormals(g, n); for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    this.midC = [cx, cz]; this.fit?.mid(); uHoleB.value.set(cx - HALF_B, cz - HALF_B, cx + HALF_B, cz + HALF_B); this.setImpostors(r.value);
  }
  setImpostors({ A, B, C, n }) {
    if (FAST.order) {
      const set = this.tiles.wide, by = new Map(), S = TILE * 1.25; for (const k of [...set.keys()]) this.untile(set, k);
      for (let i = 0; i < n; i++) { const k = Math.floor(A[i * 4] / S) + ',' + Math.floor(A[i * 4 + 2] / S); let l = by.get(k); if (!l) by.set(k, l = []); l.push(i); }
      for (const [k, l] of by) { const a = new Float32Array(l.length * 4), b = new Float32Array(l.length * 4), c = new Float32Array(l.length * 3); l.forEach((i, j) => { for (let q = 0; q < 4; q++) { a[j * 4 + q] = A[i * 4 + q]; b[j * 4 + q] = B[i * 4 + q]; } for (let q = 0; q < 3; q++) c[j * 3 + q] = C[i * 3 + q]; }); this.tile(set, k, [{ A: a, B: b, C: c, n: l.length }], l.length); }
      return;
    }
    const G = this.imp.geometry; for (const [k, v, w] of [['iA', A, 4], ['iB', B, 4], ['iC', C, 3]]) { const a = G.attributes[k]; a.array.set(v.subarray(0, n * w)); a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } G.instanceCount = n; }
  // run what is waiting: a few milliseconds a frame, or all of it when there is nothing to show yet
  work(ms) {
    const t = performance.now(); for (const k of ['mid', 'far', 'hz']) { const j = this.jobs[k]; if (!j) continue; do { if (j.next().done) { this.jobs[k] = null; break; } } while (ms === 0 || performance.now() - t < ms); if (ms && performance.now() - t >= ms) return; }
  }

  // the hillsides: the very same trees as the grown ones
  *impostorList(cx, cz) {
    const S = 11.5 / Math.sqrt(this.q.imp), half = this.q.impR, cap = this.imp.userData.cap, A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), C = new Float32Array(cap * 3), info = {};
    const cells = (names) => names.flatMap((n) => this.kindOf[n]), BL = { south: cells(['oak', 'maple', 'beech', 'oak']), north: cells(['birch', 'maple', 'beech', 'maple']) }, CO = { high: cells(['spruce', 'fir', 'tallspruce', 'fir']), low: cells(['hemlock', 'whitepine', 'tallspruce']) }, DV = this.playerMile > 469.7 && this.playerMile < 471.4;
    const mixes = new Map(), near2 = (s) => { const k = Math.round(s / 400); let v = mixes.get(k); if (!v) { const w = (LAND.mixAt(k * 400) || LAND.mixAt(this.playerMile * D.MI) || [0.2, 0.2, 0.1, 0.1, 0.2, 0.1, 0.1]).slice(0, 18); while (w.length < 18) w.push(0); mixes.set(k, v = { w, t: w.reduce((a, b) => a + b, 1e-6) }); } return v; };
    let n = 0, work = 0; const list = [];
    if (LAND.ready(this.playerMile * D.MI)) {
      const kindOf = (w, rnd) => { let t = 0; for (let i = 0; i < w.length; i++) t += w[i]; t *= rnd(); for (let i = 0; i < w.length; i++) if ((t -= w[i]) <= 0) return i; return 4; };
      const a0 = Math.floor((cx - half) / WILD), a1 = Math.floor((cx + half) / WILD), b0 = Math.floor((cz - half) / WILD), b1 = Math.floor((cz + half) / WILD);
      for (let j = b0; j <= b1; j++) { for (let i = a0; i <= a1; i++) { const x = (i + 0.5) * WILD, z = (j + 0.5) * WILD, d2 = (x - cx) ** 2 + (z - cz) ** 2; if (d2 > half * half) continue; const t = this.wild(i, j, Math.max(1, Math.sqrt(d2) - 175)); if (t) list.push([d2, t]); } if (j % 6 === 0) yield; }
      list.sort((a, b) => a[0] - b[0]);
      for (const [, wt] of list) {
        if (n >= cap) break; if (++work % 200 === 0) yield; const { x, z } = wt, h = groundH(x, z, info); if (D.trueY(h) < 2 || onPad(x, z, 6)) continue;
        const near = info.d < 50, m = this.mixFor(x, z), R2 = wt.rnd, t = this.treeOf(kindOf(m.mix, R2), wt.cp * (0.72 + R2() * 0.36), this.highAt(m.mi, h, z), R2), ks = this.kindOf[t.name], v = ks[hash2(Math.round(x * 13), Math.round(z * 13)) * ks.length | 0], D2 = this.bake.dims[v.cell]; if (v.cell < 0) continue;
        A[n * 4] = x; A[n * 4 + 1] = h - 0.35; A[n * 4 + 2] = z; A[n * 4 + 3] = Math.atan2(Math.sin(t.yaw), Math.cos(t.yaw)); B[n * 4] = D2[0] * t.s; B[n * 4 + 1] = D2[1] * t.sy + 0.3; B[n * 4 + 2] = v.cell; B[n * 4 + 3] = -Math.min(8000, thinAt(wt.rho)) - (near ? 10000 : 0); C[n * 3] = t.tint[0]; C[n * 3 + 1] = t.tint[1]; C[n * 3 + 2] = t.tint[2]; n++;      // near: the strip along the trail has its own mapped trees, out to where the ring of patches ends
      }
      return { A, B, C, n };
    }
    const i0 = Math.floor((cx - half) / S), i1 = Math.floor((cx + half) / S), j0 = Math.floor((cz - half) / S), j1 = Math.floor((cz + half) / S);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + hash2(i, j)) * S, z = (j + hash2(j, i + 7)) * S, d2 = (x - cx) ** 2 + (z - cz) ** 2;
      if (d2 > half * half || (d2 > 360 * 360 && hash2(i + 3, j + 9) < 0.35)) continue;       // thinner far out, where crowns overlap anyway
      list.push([d2, x, z, i, j]);
    }
    list.sort((a, b) => a[0] - b[0]);
    for (const [d2, x, z, i, j] of list) {
      if (n >= cap) break;
      const h = groundH(x, z, info), la = D.latOf(z), tall = LAND.canopy(la, D.lonOf(x));
      const e = D.trueY(h);
      if (info.d < 6 || e < 2 || onPad(x, z, 4)) continue;
      if (tall >= 0) {                                             // the real forest: none where there is none, as tall as it is, of the kinds that grow here
        if (tall < 4 || (info.d < 45 && this.openedByVista(x, z, info.d))) continue; const w = near2(info.s >= 0 ? info.s : this.playerMile * D.MI); let t = hash2(i, j + 3) * w.t, q = 0; for (; q < 18; q++) if ((t -= w.w[q]) <= 0) break;
        const [nm, tn] = KIND[q], k0 = this.kindOf[q === 15 && tall > 16 ? 'tallspruce' : nm], k = k0[hash2(i + 9, j + 4) * k0.length | 0], D2 = this.bake.dims[k.cell], tw = tn || SPTINT[k.name] || [1, 1, 1], H = tall * (0.78 + hash2(i + 5, j) * 0.32), wide = Math.pow(H / D2[1], 0.8) * (q >= 12 && q < 18 ? 1.25 : 1.6), m = 0.82 + hash2(i + 2, j + 2) * 0.34, wm = 0.92 + 0.2 * noise2(x * 0.02 + 5, z * 0.02);
        A[n * 4] = x; A[n * 4 + 1] = h - 0.5; A[n * 4 + 2] = z; A[n * 4 + 3] = hash2(i, j + 11) * 6.283; B[n * 4] = D2[0] * wide; B[n * 4 + 1] = H + 0.5; B[n * 4 + 2] = k.cell; B[n * 4 + 3] = -8000; C[n * 3] = m * tw[0] * wm; C[n * 3 + 1] = m * tw[1]; C[n * 3 + 2] = m * tw[2]; n++; continue;
      }
      const mi = info.s >= 0 ? info.s / D.MI : this.playerMile;
      let b = biomeAt(mi, e, D.latOf(z));
      if (b === 'alpine' && e < 1080 && zoneAt(mi)?.hunt) b = 'sprucefir';
      if (b === 'alpine' || (b === 'bald' && info.d < 420) || ((b === 'snow' || b === 'ledge') && info.d < 110) || (farmland && e < 235 && noise2(x * 0.0016 + 31, z * 0.0016) < 0.66) || this.openedByVista(x, z, info.d)) continue;
      const con = b === 'sprucefir' || b === 'pine' ? hash2(i, j + 3) < 0.85 : hash2(i, j + 3) < 0.13 + 0.25 * smooth(0.6, 0.8, noise2(x * 0.006, z * 0.006));
      const set = con ? (b === 'sprucefir' ? CO.high : CO.low) : mi > 1513 ? BL.north : BL.south, k = set[hash2(i + 9, j + 4) * set.length | 0], D2 = this.bake.dims[k.cell];
      const s = (0.78 + hash2(i + 5, j) * 0.55) * (1 + Math.min(0.35, Math.sqrt(d2) / 2600)) * (DV ? 1.3 : 1), t = 0.82 + hash2(i + 2, j + 2) * 0.34, tw = SPTINT[k.name] || [1, 1, 1], wm = 0.92 + 0.2 * noise2(x * 0.02 + 5, z * 0.02);
      A[n * 4] = x; A[n * 4 + 1] = h - 0.5; A[n * 4 + 2] = z; A[n * 4 + 3] = hash2(i, j + 11) * 6.283; B[n * 4] = D2[0] * s * 1.42; B[n * 4 + 1] = D2[1] * s * 0.94; B[n * 4 + 2] = k.cell; B[n * 4 + 3] = -8000;
      C[n * 3] = t * tw[0] * wm; C[n * 3 + 1] = t * tw[1]; C[n * 3 + 2] = t * tw[2]; n++;
    }
    return { A, B, C, n };
  }

  *farJob(px, pz) {
    const cx = Math.round(px / 700) * 700, cz = Math.round(pz / 700) * 700, n = this.nf, P = new Float32Array(n * n * 3), F = new Float32Array(n * n), map = (u) => Math.sign(u) * (2600 * Math.abs(u) + (FAR_HALF - 2600) * Math.pow(Math.abs(u), 2.1));
    for (let j = 0; j < n; j++) {
      const oz = map(j / (n - 1) * 2 - 1), z = cz + oz, lat = D.latOf(z);
      for (let i = 0; i < n; i++) {
        const k = j * n + i, ox = map(i / (n - 1) * 2 - 1), x = cx + ox, lon = D.lonOf(x), d2 = ox * ox + oz * oz; let h = d2 < 2.2e6 ? D.demNear(lat, lon) : D.demFar(lat, lon); if (farBed.fn) h = farBed.fn(x, z, h);
        P[k * 3] = x; P[k * 3 + 1] = h - d2 / CURVE - 2; P[k * 3 + 2] = z; F[k] = h;     // earth curvature, less what the air bends back
      }
      if (j % 12 === 11) yield;
    }
    const g = this.far.geometry; g.attributes.position.array.set(P); g.attributes.aElev.array.set(F); g.attributes.position.needsUpdate = g.attributes.aElev.needsUpdate = true; this.farC = [cx, cz]; this.fit?.far(); VISTA.uRing.value.set(cx, cz, FAR_HALF - 250, 0);
  }
  *hzJob(px, pz) {
    const cx = Math.round(px / 2000) * 2000, cz = Math.round(pz / 2000) * 2000, R = this.hr, A = this.ha, P = new Float32Array((R + 1) * (A + 1) * 3), F = new Float32Array((R + 1) * (A + 1)), r0 = FAR_HALF * 0.86, r1 = 178000;
    for (let r = 0; r <= R; r++) {
      const d = r0 * Math.pow(r1 / r0, r / R);
      for (let a = 0; a <= A; a++) { const t = a / A * Math.PI * 2, x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d; let h = LAND.hzH(D.latOf(z), D.lonOf(x)); if (!(h === h)) h = 0; const k = r * (A + 1) + a; P[k * 3] = x; P[k * 3 + 1] = h - d * d / CURVE - (r < 5 ? (5 - r) * 14 : 0); P[k * 3 + 2] = z; F[k] = h; }
      if (r % 10 === 9) yield;
    }
    const g = this.hz.geometry; g.attributes.position.array.set(P); g.attributes.aElev.array.set(F); g.attributes.position.needsUpdate = g.attributes.aElev.needsUpdate = true; this.hzC = [cx, cz]; this.fit?.hz();
  }
  // stream around the player; budget = how many chunks to build this frame
  update(px, pz, s, budget = 1) {
    this.playerMile = s / D.MI;
    farmland = this.playerMile > 1224 && this.playerMile < 1236;
    if (needsPathIndex(s)) { buildPathIndex(s); this.setVistas(s); }
    const R = this.q.r, k = Math.ceil(R / CH), ko = k + OUT, pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH), all = budget >= 25;
    const want = [], out = [];
    for (let j = -ko; j <= ko; j++) for (let i = -ko; i <= ko; i++) {
      const cx = pcx + i, cz = pcz + j, id = cx + ',' + cz, r = Math.max(Math.abs(i), Math.abs(j));
      if (r <= k) { if (!this.chunks.has(id)) want.push([i * i + j * j, id, cx, cz]); continue; }
      const o = this.outer.get(id); if (!this.chunks.has(id) && (!o || o.stale || o.trees)) out.push([i * i + j * j, id, cx, cz]);
    }
    if (!this.strip || Math.hypot(px - this.strip.x, pz - this.strip.z) > 40 || this.strip.id !== D.frame.id) { const set = new Map(); for (let q = 0; q < pts.length; q += 3) { const p = pts[q]; if (Math.max(Math.abs(p.x - px), Math.abs(p.z - pz)) > STRIP) continue; for (const a of [-50, -25, 0, 25, 50]) for (const b of [-50, -25, 0, 25, 50]) { const cx = Math.floor((p.x + a) / CH), cz = Math.floor((p.z + b) / CH); set.set(cx + ',' + cz, [cx, cz]); } } this.strip = { x: px, z: pz, id: D.frame.id, set }; }
    const more = []; for (const [id, [cx, cz]] of this.strip.set) { const o = this.outer.get(id); if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > ko && (!o || o.stale) && !this.chunks.has(id)) more.push([(cx - pcx) ** 2 + (cz - pcz) ** 2, id, cx, cz, 1]); }
    want.sort((a, b) => a[0] - b[0]);
    const calm = !all && want.length && want[0][0] > 4;                    // only the outer edge is missing: one patch every other frame, the pictures of it are there already
    for (const [, id, cx, cz] of want.slice(0, calm ? ((this.beat = !this.beat) ? 1 : 0) : budget)) { this.chunks.set(id, this.buildChunk(cx, cz)); this.dirty = true; if (this.outer.delete(id)) this.outDirty = true; }
    // the wide ring fills in between, one patch every other frame: there is time, it starts long before anyone gets there
    if (more.length && !out.length && !want.length && (this.tick = !this.tick)) { more.sort((a, b) => a[0] - b[0]); const [, id, cx, cz] = more[0]; this.outer.set(id, this.buildOuter(cx, cz, true)); this.outDirty = true; }
    if (out.length && (all || (!want.length && (this.tick = !this.tick)))) { out.sort((a, b) => a[0] - b[0]); for (const [, id, cx, cz] of out.slice(0, all ? 1e9 : 1)) this.outer.set(id, this.buildOuter(cx, cz)); this.outDirty = true; }
    for (const [id, c] of this.chunks) if (Math.abs(c.cx - pcx) > k + 1 || Math.abs(c.cz - pcz) > k + 1) { this.outer.set(id, this.cards(c)); this.outDirty = true; this.drop(c); this.chunks.delete(id); this.dirty = true; }
    for (const [id, c] of this.outer) if ((Math.abs(c.cx - pcx) > ko + 1 || Math.abs(c.cz - pcz) > ko + 1) && !this.strip.set.has(id)) { this.outer.delete(id); this.outDirty = true; }
    if (this.outDirty) this.setOuter();
    // the hole in the mid terrain = the block of detail chunks that is complete
    let r = 0;
    ring: for (; r <= k; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!this.chunks.has((pcx + i) + ',' + (pcz + j))) { break ring; }
    r--;
    if (r >= 1) uHole.value.set((pcx - r) * CH, (pcz - r) * CH, (pcx + r + 1) * CH, (pcz + r + 1) * CH); else uHole.value.set(0, 0, 0, 0);
    // how far the real plants reach: fixed numbers, so nothing at the edge ever moves in and out while patches are still being made
    uEdgeR.value = k * CH - 3; { let near = ko * CH; if (out.length) for (const [, , cx, cz] of out) near = Math.min(near, Math.max(Math.abs((cx + 0.5) * CH - px), Math.abs((cz + 0.5) * CH - pz)) - CH / 2); near = Math.max(k * CH, near) - 4; uImp.value = all || near < uImp.value - 60 ? near : uImp.value + clampN(near - uImp.value, -1.5, 0.5); }
    const J = this.jobs, fid = D.frame.id, first = !this.midC || !this.farC || !this.hzC; if (this.fid !== fid) { this.fid = fid; this.jobs = {}; }
    if (!J.mid && (!this.midC || Math.hypot(px - this.midC[0], pz - this.midC[1]) > 170)) this.jobs.mid = this.midJob(px, pz);
    if (!J.far && (!this.farC || Math.hypot(px - this.farC[0], pz - this.farC[1]) > 800)) this.jobs.far = this.farJob(px, pz);
    if (!J.hz && (!this.hzC || Math.hypot(px - this.hzC[0], pz - this.hzC[1]) > 2500)) this.jobs.hz = this.hzJob(px, pz);
    this.vista.update(D.latOf(pz), D.lonOf(px), first); this.work(first ? 0 : want.length ? 2 : 4);
    uGndR.value = this.q.ground;
    uNorth.value = smooth(1150, 1600, this.playerMile);
    this.verify(px, pz, want.length > 0);
    if (this.dirty) { this.compose(); this.dirty = false; }
    return Math.max(0, want.length - budget);
  }
}
function onRoad(x, z) { for (const p of pads) if (p.road && Math.hypot(x - p.x, z - p.z) < p.r + 0.5) return true; return false; }
function onPad(x, z, m) { if (!farBed.fn && LAND.waterK(D.latOf(z), D.lonOf(x)) > 0.4) return true; for (const p of pads) if (p.avoid ? p.avoid(x, z, m) : Math.hypot(x - p.x, z - p.z) < p.r + m) return true; return false; }
