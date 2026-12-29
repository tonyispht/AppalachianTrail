// Lean-tos and huts, built at the real trail mileage, with sign, fire ring and table.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { groundH, pads } from './world.js';
import { rng, smooth } from './util.js';
import { bearStore } from './bearstore.js';
import { Kit, mats, win, privy, sleepingBag, backpack, foodBag, poles, makeFire } from './build.js';
import { SHELTER_PRIVY } from './privies.js';
import * as LOG from '../data/logistics.json';

export const isHut = (n) => /(Hut|Lodge|Cabin|Center|Hostel|Byrds Nest|Gray Knob|Crag Camp|The Place|State Park)/i.test(n);

// Every piece below is a small function run against a building kit, so a shelter ends up as a handful of meshes. A 'plank' panel is laid from
// single boards along its longest side; a 'log' is one hewn log.
const MAT = { plank: 'wood', bark: 'log', barkFir: 'fir', stonewall: 'stone', rock: 'rock', shingle: 'roof', metal: 'rib', mossrock: 'rock' };
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const WOOD = 0xb09876, HEWN = 0x9b8265;
function box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  return (K) => {
    const m = mtx(x, y, z, rx, ry, rz).premultiply(K.frame), k = mat.k || mat;
    if (k === 'wood') {
      const D = [w, h, d], o = [0, 1, 2].sort((p, q) => D[q] - D[p]), L = D[o[0]], W = D[o[1]], T = D[o[2]], n = W < 0.3 ? 1 : Math.max(2, Math.round(W / 0.19)), bw = W / n;
      const ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], e = new THREE.Vector3().crossVectors(ax[o[1]], ax[o[0]]);       // local x = length, z = across, y = thickness
      for (let i = 0; i < n; i++) { const f = -W / 2 + (i + 0.5) * bw, j = n > 1 ? (K.R() - 0.5) * 0.008 : 0, q = new THREE.Matrix4().makeBasis(ax[o[0]], e, ax[o[1]]).setPosition(ax[o[1]].clone().multiplyScalar(f).addScaledVector(e, j)); K.board(mat.c || WOOD, L * (n > 1 ? 0.994 + K.R() * 0.006 : 1), n > 1 ? bw - 0.007 : bw, T, q.premultiply(m)); }
      return;
    }
    if (k === 'rock') { const g = new THREE.IcosahedronGeometry(0.62, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 0.85 + 0.3 * Math.abs(Math.sin(P.getX(i) * 9 + x * 3) * Math.cos(P.getZ(i) * 8 + z)); P.setXYZ(i, P.getX(i) * q * w, P.getY(i) * q * h, P.getZ(i) * q * d); } g.computeVertexNormals(); K.addM('stone', g, 0x8d8a82, m); return; }
    const F = K.frame.clone(); K.frame.copy(m); K.box(k === 'log' || k === 'fir' ? 'plank' : k, mat.c || { stone: 0xb0a894, roof: 0x8b8478, rib: 0x7c8a80, plank: HEWN }[k] || 0xffffff, w, h, d, 0, 0, 0);
    if ((k === 'roof' || k === 'rib') && w > 1) { for (const s of [-1, 1]) { K.board(0x8d7a60, w, 0.16, 0.035, mtx(0, -0.02, s * (d / 2 + 0.01), Math.PI / 2).premultiply(m)); K.board(0x8d7a60, d, 0.16, 0.035, mtx(s * (w / 2 + 0.01), -0.02, 0, Math.PI / 2, 0, Math.PI / 2).multiply(mtx(0, 0, 0, 0, 0, 0)).premultiply(m)); } if (k === 'roof') K.box('metal', 0x5a5c5e, w + 0.04, 0.012, 0.06, 0, h / 2, d / 2 + 0.02); }
    K.frame.copy(F);
  };
}
const logM = (mat, len, r, x, y, z, rz = 0, ry = 0, rx = 0) => (K) => K.log((mat.k || mat) === 'fir' ? 0xb59a72 : HEWN, len, r, mtx(x, y, z, rx, ry, rz).premultiply(K.frame));
function sign(lines) {                                    // routed letters, painted cream; the board itself is real wood behind it
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); g.textAlign = 'center';
  lines.forEach(([text, size, y]) => {
    g.font = `bold ${size}px Georgia, serif`; while (g.measureText(text).width > 460 && size > 20) g.font = `bold ${--size}px Georgia, serif`;
    g.fillStyle = 'rgba(20,10,2,.85)'; g.fillText(text, 255, y - 1.6); g.fillStyle = '#f2e5c0'; g.fillText(text, 256, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* Designs follow written descriptions of the real shelters where they are distinctive,
   and the usual style of that stretch of trail everywhere else. */
export function styleOf(sh) {
  const n = sh.n, m = sh.m;
  if (/Blood Mountain/.test(n)) return 'blood';          // two-room CCC stone cabin with fireplace
  if (/Chestnut Knob/.test(n)) return 'chestnut';        // enclosed stone fire-warden's cabin
  if (/Roan High Knob/.test(n)) return 'roan';           // enclosed wooden cabin with loft
  if (/Fontana/.test(n)) return 'fontana';               // the big "Fontana Hilton"
  if (/Bryant Ridge/.test(n)) return 'bryant';
  if (/Partnership/.test(n)) return 'partnership';   // dark log cabin: open porch with a picnic table, enclosed bunk room
  if (/William Penn/.test(n)) return 'penn';          // small tilted-wall log shelter under a big shed roof           // three-level timber frame
  if (/Quarry Gap/.test(n)) return 'quarry';             // two lean-tos under one roof
  if (m > 1755 && /Hut$/.test(n)) return 'amchut';
  if (m > 850 && m < 1000 && /Hut$/.test(n)) return 'shenandoah';   // "huts" here are three-sided stone and log
  if (isHut(n)) return 'cabin';
  if (m > 165 && m < 240) return 'smokies';              // stone, covered porch with benches, skylights
  if (m > 1603) return 'newengland';
  return 'lean';
}

// a wall panel of sawn or stone material, texture scaled by size
const wall = (G, mat, w, h, d, x, y, z, ry = 0) => G.add(box(mat, w, h, d, x, y, z, 0, ry));
function footings(G, M, R, W2, Dp) {
  for (const x of [-W2 / 2 + 0.3, 0, W2 / 2 - 0.3]) for (const z of [-Dp / 2 + 0.3, Dp / 2 - 0.3]) G.add(box(M.rock, 0.55, 0.7, 0.55, x, 0.05, z, 0, R()));
}
function bags(G, R, y, z, xs) {
  const colors = [0x2f6f8f, 0xa8502c, 0x4d6b3a, 0x6c4f80, 0xb98a2a, 0x7a2f2f];
  for (const x of xs) { if (R() > 0.7 && x !== xs[0]) continue; const c = colors[Math.floor(R() * 6)], ry = (R() - 0.5) * 0.12; G.add((K) => { sleepingBag(K, c, x, y - 0.14, z, ry); backpack(K, colors[(c >> 4) % 6], x + 0.42, y - 0.08, z - 0.72, 0.2, -0.12); }); }
}
function logWalls(G, M, W2, Dp, rows, x0 = 0) {
  G.add((K) => { const h = rows * 0.25 - 0.05; K.box('conc', 0x9d9482, W2, h, 0.09, x0, 0.62 + h / 2, -Dp / 2); for (const s of [-1, 1]) K.box('conc', 0x9d9482, 0.09, h, Dp - 0.1, x0 + s * W2 / 2, 0.66 + h / 2, 0); });
  for (let i = 0; i < rows; i++) {
    const y = 0.66 + i * 0.25;
    G.add(logM(M.bark, W2 + 0.3, 0.13, x0, y, -Dp / 2, Math.PI / 2));
    for (const sx of [-1, 1]) G.add(logM(M.bark, Dp + 0.3, 0.13, x0 + sx * W2 / 2, y + 0.12, 0, 0, 0, Math.PI / 2));
  }
}
function shedRoof(G, M, mat, W2, Dp, H, front, x0 = 0) {
  const run = Dp + front + 0.6, z = (front - 0.2) / 2;
  G.add(box(mat, W2 + 0.8, 0.1, run, x0, H + 0.74, z, -0.13));
  for (let x = -W2 / 2; x <= W2 / 2 + 0.01; x += W2 / 4) G.add(logM(M.bark, run, 0.08, x0 + x, H + 0.6, z, 0, 0, Math.PI / 2 - 0.13));
  for (const sx of [-1, 1]) G.add(logM(M.bark, H + 0.4, 0.11, x0 + sx * W2 / 2, 0.48 + H / 2, Dp / 2 + front));
  G.add(logM(M.bark, W2 + 0.4, 0.12, x0, H + 0.62, Dp / 2 + front, Math.PI / 2));
}
const plankOf = (m) => m;
function gableRoof(G, mat, gableMat, W2, Dp, H, lean = 0) {
  const rise = Dp * 0.32;
  for (const sz of [-1, 1]) {
    const run = (Dp / 2 + 0.45) - sz * lean, ang = Math.atan2(rise, Dp / 2 - sz * lean);
    G.add(box(mat, W2 + 0.8, 0.13, Math.hypot(run, run * Math.tan(ang)), 0, H + 0.5 + rise - run * Math.tan(ang) / 2, sz * lean + sz * run / 2, sz * ang));
  }
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const k = (i + 0.5) / 6, d = Dp * (1 - k);
    wall(G, gableMat, 0.22, rise / 6 + 0.02, d, sx * (W2 / 2 - 0.02), H + 0.48 + k * rise, lean * k);
  }
}
/* an enclosed building: walls with a door and windows, gable roof */
function cabin(G, M, R, o) {
  const { W2, Dp, H, mat, roof, windows, lean = 0, chimney = true } = o, glows = [];
  footings(G, M, R, W2, Dp);
  wall(G, M.plank, W2, 0.14, Dp, 0, 0.47, 0);
  const y = 0.5 + H / 2;
  wall(G, mat, W2, H, 0.34, 0, y, -Dp / 2);
  for (const sx of [-1, 1]) wall(G, mat, 0.34, H, Dp, sx * W2 / 2, y, 0);
  const side = (W2 - 1.2) / 2;
  for (const sx of [-1, 1]) wall(G, mat, side, H, 0.34, sx * (0.6 + side / 2), y, Dp / 2);
  wall(G, mat, 1.2, H - 2.05, 0.34, 0, 0.5 + 2.05 + (H - 2.05) / 2, Dp / 2);
  G.add((K) => { for (const q of [-1, 1]) K.board(0x8a7355, 2.1, 0.16, 0.06, mtx(q * 0.62, 1.5, Dp / 2 + 0.18, 0, 0, Math.PI / 2).multiply(mtx(0, 0, 0, Math.PI / 2)).premultiply(K.frame)); K.board(0x8a7355, 1.5, 0.18, 0.06, mtx(0, 2.6, Dp / 2 + 0.18, Math.PI / 2).premultiply(K.frame)); K.box('paint', 0x0d0b09, 1.1, 2.05, 0.02, 0, 1.52, Dp / 2 - 0.12); });
  wall(G, { k: 'wood', c: 0x9a6f48 }, 1.0, 2.0, 0.06, -0.12, 1.5, Dp / 2 + 0.24, -0.45);       // door standing ajar
  for (const x of windows) for (const yy of o.rows || [1.75]) G.add((K) => win(K, x, yy, Dp / 2 + 0.17, 0.85, 0.85, 0x8a7355));
  gableRoof(G, roof, mat, W2, Dp, H, lean);
  if (chimney) wall(G, M.stonewall, 0.85, H + 2.2, 0.85, W2 / 2 + 0.3, (H + 2.2) / 2, -0.6);
  return { W2, Dp, hut: true, glows };
}
const paint = (c, k) => ({ k: k === 'redtrim' ? 'paint' : k === 'rustroof' ? 'rib' : 'roof', c });
const STRUCTURES = {
  lean(G, M, R) {
    const W2 = 5, Dp = 3.2, H = 2.5;
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0);
    logWalls(G, M, W2, Dp, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.add(logM(M.bark, H + 0.3, 0.16, sx * W2 / 2, 0.48 + H / 2, sz * Dp / 2));
    shedRoof(G, M, R() < 0.5 ? M.metal : M.shingle, W2, Dp, H, 1.0);
    wall(G, M.plank, W2 - 0.3, 0.08, 1.9, 0, 0.82, -Dp / 2 + 1.05);
    bags(G, R, 1.02, -Dp / 2 + 1.05, [-1.4, 0.9]);
    return { W2, Dp, hut: false, glows: [] };
  },
  smokies(G, M, R) {
    const W2 = 6, Dp = 3.6, H = 2.7;
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0);
    wall(G, M.stonewall, W2 + 0.5, 2.5, 0.45, 0, 1.6, -Dp / 2);
    for (const sx of [-1, 1]) wall(G, M.stonewall, 0.45, 2.5, Dp + 0.3, sx * W2 / 2, 1.6, 0);
    shedRoof(G, M, M.metal, W2, Dp, H, 2.3);
    const sky = { k: 'glass', c: 0xbfd6e6 };
    for (const x of [-1.5, 1.5]) G.add(box(sky, 0.8, 0.04, 1.1, x, H + 0.74 + 0.06, 1.05, -0.13));
    for (const y of [0.85, 1.85]) wall(G, M.plank, W2 - 0.5, 0.09, 1.9, 0, y, -Dp / 2 + 1.15);   // double sleeping platform
    bags(G, R, 1.05, -Dp / 2 + 1.15, [-1.8, 0.1, 1.7]); bags(G, R, 2.05, -Dp / 2 + 1.15, [1.2, -0.8]);
    for (const sx of [-1, 1]) { wall(G, M.plank, 1.9, 0.08, 0.4, sx * 1.9, 0.5, Dp / 2 + 1.7); for (const d of [-0.8, 0.8]) wall(G, M.plank, 0.1, 0.45, 0.35, sx * 1.9 + d, 0.27, Dp / 2 + 1.7); }
    wall(G, M.stonewall, 0.8, 4.2, 0.8, -W2 / 2 - 0.3, 2.1, -0.9);
    return { W2, Dp, hut: false, glows: [] };
  },
  shenandoah(G, M, R) {
    const W2 = 5, Dp = 3.2, H = 2.4;
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0);
    wall(G, M.stonewall, W2 + 0.4, 1.1, 0.4, 0, 0.9, -Dp / 2);
    for (const sx of [-1, 1]) wall(G, M.stonewall, 0.4, 1.1, Dp, sx * W2 / 2, 0.9, 0);
    for (let i = 0; i < 5; i++) { const y = 1.55 + i * 0.24; G.add(logM(M.bark, W2 + 0.3, 0.12, 0, y, -Dp / 2, Math.PI / 2)); for (const sx of [-1, 1]) G.add(logM(M.bark, Dp + 0.3, 0.12, sx * W2 / 2, y + 0.1, 0, 0, 0, Math.PI / 2)); }
    shedRoof(G, M, M.shingle, W2, Dp, H, 1.1);
    wall(G, M.plank, W2 - 0.4, 0.08, 1.9, 0, 0.82, -Dp / 2 + 1.1); bags(G, R, 1.02, -Dp / 2 + 1.1, [-1.3, 1.1]);
    return { W2, Dp, hut: false, glows: [] };
  },
  newengland(G, M, R) {
    const W2 = 4.8, Dp = 3, H = 2.2;
    footings(G, M, R, W2, Dp);
    for (let z = -Dp / 2 + 0.1; z < Dp / 2; z += 0.17) G.add(logM(M.barkFir, W2, 0.085, 0, 0.5, z, Math.PI / 2));   // "baseball bat" floor
    logWalls(G, M, W2, Dp, 7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.add(logM(M.bark, H + 0.2, 0.16, sx * W2 / 2, 0.45 + H / 2, sz * Dp / 2));
    // long roof falling to the back, short steep one over the front
    G.add(box(M.shingle, W2 + 0.9, 0.11, Dp + 0.9, 0, H + 0.68, -0.25, -0.2));
    G.add(box(M.shingle, W2 + 0.9, 0.11, 1.25, 0, H + 0.73, Dp / 2 + 0.62, 0.62));
    G.add(logM(M.bark, W2 + 0.7, 0.17, 0, 0.55, Dp / 2 + 0.55, Math.PI / 2));             // deacon seat
    for (const sx of [-1, 1]) G.add(logM(M.bark, 0.5, 0.13, sx * W2 / 2, 0.22, Dp / 2 + 0.55));
    bags(G, R, 0.72, -0.15, [-1.4, 0.2, 1.5]);
    return { W2, Dp, hut: false, glows: [] };
  },
  quarry(G, M, R) {
    const Dp = 3.2, H = 2.4, w = 3.2;
    for (const x0 of [-3.3, 3.3]) {
      for (const dx of [-1.3, 1.3]) G.add(box(M.rock, 0.55, 0.7, 0.55, x0 + dx, 0.05, 0, 0, R()));
      wall(G, M.plank, w, 0.12, Dp, x0, 0.48, 0); logWalls(G, M, w, Dp, 8, x0);
      wall(G, M.plank, w - 0.3, 0.08, 1.9, x0, 0.82, -Dp / 2 + 1.1); bags(G, R, 1.02, -Dp / 2 + 1.1, [x0 - 0.6, x0 + 0.6]);
    }
    shedRoof(G, M, M.shingle, 9.8, Dp, H, 1.3);                            // one continuous roof
    wall(G, M.plank, 2.0, 0.09, 1.0, 0, 0.78, 0); for (const z of [-0.75, 0.75]) wall(G, M.plank, 2.0, 0.08, 0.3, 0, 0.46, z);
    for (const x of [-0.75, 0.75]) wall(G, M.plank, 0.1, 0.78, 1.6, x, 0.39, 0);
    return { W2: 9.8, Dp, hut: false, glows: [] };
  },
  fontana(G, M, R) {
    const W2 = 8, Dp = 4.2, H = 3;
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.14, Dp + 1.4, 0, 0.47, 0.7);
    wall(G, M.plank, W2, H, 0.2, 0, 0.5 + H / 2, -Dp / 2);
    for (const sx of [-1, 1]) wall(G, M.plank, 0.2, H, Dp, sx * W2 / 2, 0.5 + H / 2, 0);
    for (const sx of [-1, 1]) for (const z of [Dp / 2, Dp / 2 + 1.3]) G.add(logM(M.bark, H, 0.13, sx * W2 / 2, 0.5 + H / 2, z));
    gableRoof(G, M.metal, M.plank, W2, Dp + 1.0, H, 0.5);
    for (const y of [0.9, 2.15]) wall(G, M.plank, W2 - 0.4, 0.1, 2.0, 0, y, -Dp / 2 + 1.15);
    bags(G, R, 1.12, -Dp / 2 + 1.15, [-3, -1, 1.1, 2.9]); bags(G, R, 2.37, -Dp / 2 + 1.15, [-2, 0.5, 2.4]);
    return { W2, Dp, hut: false, glows: [] };
  },
  // Bryant Ridge: heavy timber frame on concrete piers, open front with braced posts, boarded end, stacked steps
  bryant(G, M, R) {
    const W2 = 6.6, Dp = 4.2, H = 3.3, fl = 0.95;
    for (const x of [-W2 / 2 + 0.4, W2 / 2 - 0.4]) for (const z of [-Dp / 2 + 0.4, Dp / 2 - 0.4]) G.add(box(M.rock, 0.6, fl, 0.6, x, fl / 2, z, 0, R()));
    wall(G, M.plank, W2, 0.14, Dp, 0, fl, 0);
    wall(G, M.plank, W2, H, 0.16, 0, fl + H / 2, -Dp / 2);
    wall(G, M.plank, 0.16, H, Dp, W2 / 2, fl + H / 2, 0);
    wall(G, M.plank, 0.1, 0.1, Dp, -W2 / 2, fl + 1.0, 0);
    for (const x of [-W2 / 2, -1.3, 1.5, W2 / 2]) G.add(box(M.plank, 0.3, H, 0.3, x, fl + H / 2, Dp / 2));
    wall(G, M.plank, W2 / 2 - 1.5, H * 0.8, 0.1, (1.5 + W2 / 2) / 2, fl + H * 0.4, Dp / 2);
    wall(G, M.plank, W2 + 0.5, 0.36, 0.3, 0, fl + H - 0.2, Dp / 2);
    for (const x of [-W2 / 2 + 0.5, -1.3 + 0.5]) G.add(box(M.plank, 0.15, 1.1, 0.15, x, fl + H - 0.75, Dp / 2 + 0.04, 0, 0, 0.8));
    G.add(box(M.plank, W2 + 1.3, 0.14, Dp + 1.8, 0, fl + H + 0.3, 0.35, -0.16));
    for (const k of [0, 1, 2]) wall(G, M.plank, 1.9, 0.12, 0.4, 2.3, fl - 0.15 - k * 0.28, Dp / 2 + 0.5 + k * 0.4);
    for (let i = 0; i < 6; i++) G.add(logM(M.bark, 0.9, 0.12, -1.2 + (i % 3) * 0.3, 0.2 + Math.floor(i / 3) * 0.22, Dp / 2 - 0.6, 0, 0, Math.PI / 2));   // firewood under the floor
    wall(G, M.plank, 2.2, 0.08, 1.8, -1.2, fl + 0.55, 0.2); for (const x of [-2, -0.4]) wall(G, M.plank, 0.1, 0.55, 1.6, x, fl + 0.27, 0.2);   // table
    bags(G, R, fl + 0.2, -Dp / 2 + 0.9, [-2.2, 2.0]);
    return { W2, Dp, hut: false, glows: [] };
  },
  // Partnership: dark log cabin, open covered porch with a picnic table, enclosed bunk end with its own small gable
  partnership(G, M, R) {
    const W2 = 9, Dp = 5, H = 3.0, glows = [], dark = paint(0x3d2a20, 'darkshingle');
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0);
    for (let i = 0; i < 11; i++) {
      const y = 0.66 + i * 0.25;
      G.add(logM(M.bark, W2 + 0.3, 0.13, 0, y, -Dp / 2, Math.PI / 2));
      for (const sx of [-1, 1]) G.add(logM(M.bark, Dp + 0.3, 0.13, sx * W2 / 2, y + 0.12, 0, 0, 0, Math.PI / 2));
      G.add(logM(M.bark, 2.9, 0.13, 3.05, y, Dp / 2, Math.PI / 2));
    }
    for (const x of [-W2 / 2 + 0.1, -1.4, 1.6]) G.add(logM(M.bark, H + 0.1, 0.16, x, 0.5 + H / 2, Dp / 2));
    G.add(logM(M.bark, 6.3, 0.15, -W2 / 2 + 3.2, H + 0.45, Dp / 2, Math.PI / 2));
    gableRoof(G, dark, 'plank', W2, Dp, H);
    G.add((K) => win(K, 3.05, 3.45, Dp / 2 + 0.16, 0.6, 0.6, 0x8a7355));
    for (const sx of [-1, 1]) G.add(box(dark, 1.7, 0.1, 2.6, 3.05 + sx * 0.72, H + 0.95, Dp / 2 + 0.4, 0, 0, -sx * 0.6));
    wall(G, M.plank, 3.2, 0.08, 1.6, -1.6, 0.82, -Dp / 2 + 0.9); bags(G, R, 1.02, -Dp / 2 + 0.9, [-2.6, -1.0]);
    wall(G, M.plank, 1.9, 0.09, 0.95, -2.6, 0.8, 1.0);                                  // picnic table on the porch
    for (const z of [0.3, 1.7]) wall(G, M.plank, 1.9, 0.08, 0.3, -2.6, 0.46, z);
    for (const x of [-3.3, -1.9]) wall(G, M.plank, 0.1, 0.78, 1.6, x, 0.39, 1.0);
    return { W2, Dp, hut: false, glows };
  },
  // William Penn: small log shelter under a big shed roof with a deep overhang; open front on the right, high side window
  penn(G, M, R) {
    const W2 = 4.4, Dp = 3.6, H = 3.0, glows = [];
    footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0);
    wall(G, M.plank, W2, H, 0.16, 0, 0.5 + H / 2, -Dp / 2);
    wall(G, M.plank, 0.16, H, Dp, W2 / 2, 0.5 + H / 2, 0);
    wall(G, M.plank, 0.16, H, Dp, -W2 / 2, 0.5 + H / 2, 0);
    wall(G, M.plank, 1.6, H - 0.3, 0.16, -W2 / 2 + 0.8, 0.5 + (H - 0.3) / 2, Dp / 2);    // closed front panel on the left
    G.add((K) => win(K, W2 / 2 + 0.09, 2.9, 0.3, 0.5, 0.5, 0x8a7355, Math.PI / 2));
    for (const k of [0, 1, 2]) wall(G, M.plank, 1.5, 0.1, 0.4, 0.7, 0.34 + k * 0.1 - 0.1, Dp / 2 + 0.3 + (2 - k) * 0.35);
    G.add(box(M.plank, W2 + 1.6, 0.14, Dp + 1.8, 0, H + 0.75, 0.35, -0.2));                // big shed roof, deep overhang to the front
    for (const x of [-1.4, 0, 1.4]) G.add(box(M.plank, 0.2, 0.2, 1.4, x, H + 0.35, Dp / 2 + 0.15));   // roof beams poking out
    wall(G, M.plank, W2 - 0.5, 0.08, 1.8, 0, 0.82, -Dp / 2 + 1.0); bags(G, R, 1.02, -Dp / 2 + 1.0, [-0.9, 0.9]);
    return { W2, Dp, hut: false, glows };
  },
  blood: (G, M, R) => cabin(G, M, R, { W2: 8, Dp: 4.6, H: 2.5, mat: M.stonewall, roof: M.shingle, windows: [-2.4, 2.4] }),
  chestnut(G, M, R) {
    const r = cabin(G, M, R, { W2: 6.8, Dp: 3.8, H: 2.5, mat: M.stonewall, roof: M.metal, windows: [-2.1, 2.1], chimney: false }), red = paint(0xb5482a, 'redtrim');
    for (const sz of [-1, 1]) G.add(box(red, 7.7, 0.18, 0.05, 0, 2.86, sz * 2.42, 0));      // red fascia boards along both eaves
    return r;
  },
  roan(G, M, R) {
    const r = cabin(G, M, R, { W2: 4.8, Dp: 3.8, H: 2.8, mat: { k: 'plank', c: 0x8a7458 }, roof: paint(0x93573d, 'rustroof'), windows: [-1.5, 1.5], chimney: false });
    for (const sx of [-1, 1]) { G.add(logM(M.bark, 2.55, 0.14, sx * 2.1, 1.77, 3.4)); G.add(logM(M.bark, 1.0, 0.07, sx * 2.1, 2.5, 2.9, 0, 0, 0.8)); }
    G.add(box(paint(0x93573d, 'rustroof'), 5.4, 0.1, 2.1, 0, 3.1, 2.8, 0.12));
    wall(G, M.plank, 2.2, 0.07, 0.7, 1.0, 1.0, 2.7);                                                    // bench on the porch
    return r;
  },
  cabin: (G, M, R) => cabin(G, M, R, { W2: 7, Dp: 5, H: 2.6, mat: M.plank, roof: M.shingle, windows: [-2.1, 2.1] }),
  amchut: (G, M, R) => cabin(G, M, R, { W2: 13, Dp: 6, H: 3.4, mat: { k: 'roof', c: 0x9a8468 }, roof: M.metal, windows: [-5.2, -3.8, -2.4, 2.4, 3.8, 5.2], rows: [1.6, 2.9] })
};

// what hikers leave lying about: food bags on mouse hangers, poles in the corner, boots airing, the register box, a broom, names cut in the boards
const CARVED = { lean: 0.105, smokies: 0.26, shenandoah: 0.23, newengland: 0.1, fontana: 0.13, bryant: 0.1, partnership: 0.16, penn: 0.1, quarry: 0.1 };
function furnish(K, R, style, W2, Dp, sh) {
  const fl = style === 'bryant' ? 1.03 : style === 'newengland' ? 0.6 : 0.56, zb = -Dp / 2 + (CARVED[style] || 0.1), log = ['lean', 'newengland', 'quarry', 'partnership'].includes(style), wx = style === 'quarry' ? 3.3 : 0;
  for (const s of wx ? [-wx, wx] : [0]) for (const o of [-1, 1]) { const w = 1.5, g = new THREE.PlaneGeometry(w, 0.75), u = g.attributes.uv, a = R() < 0.5 ? 0 : 0.5, b = R() < 0.5 ? 0 : 0.5; for (let i = 0; i < 4; i++) u.setXY(i, a + u.getX(i) * 0.5, b + u.getY(i) * 0.5); K.add('carve', g, 0xffffff, s + o * (wx ? 0.7 : 1.05), fl + 1.15, zb + (log ? 0.05 : 0.012)); }
  const beam = style === 'smokies' ? 2.5 : 2.35, zh = style === 'smokies' ? Dp / 2 + 0.4 : Dp / 2 - 0.35; [0xb8703a, 0x3f6f96, 0x7f8444].forEach((c, i) => { if (i && R() < 0.35) return; foodBag(K, c, (wx ? -wx : -W2 * 0.22) + i * 0.42, beam + 0.1, zh, 0.55 + R() * 0.2); });
  const X = wx ? wx + 1.2 : W2 / 2 - 0.42; poles(K, X - 0.1, fl, Dp / 2 - 0.35, 0.3); if (R() < 0.8) K.prop('broom', (wx ? -wx - 1.25 : -W2 / 2 + 0.36), fl, Dp / 2 - 0.4, 1.3, 0.95, 0, -0.08); if (R() < 0.55) K.prop('boots', X - 0.6, fl, Dp / 2 - 0.25, 0.4, 0.8, 0, 0, 0, 0xd8b48c); backpack(K, [0x3f6a4a, 0x8a3b2f, 0x35506a][Math.floor(R() * 3)], X - 1.0, fl + 0.12, Dp / 2 - 0.55, 0.3, -0.1);
  const rx = wx ? -wx + 1.42 : -W2 / 2 + (style === 'smokies' ? 0.32 : 0.2); K.box('metal', 0x5f7a5a, 0.1, 0.3, 0.34, rx, fl + 0.95, 0.2); K.box('cloth', 0xd8cfae, 0.05, 0.22, 0.17, rx + 0.07, fl + 0.97, 0.2, 0, 0.1);      // the register
  if (R() < 0.6) K.prop('lantern', wx ? -wx : 0.2, fl + 1.35, Dp / 2 - 0.3, 0.4, 0.9); if (R() < 0.5) K.prop('bucket', -W2 / 2 - 0.5, 0, Dp / 2 + 0.3, 1, 0.8); if (R() < 0.45) K.prop('axe', W2 / 2 + 0.45, 0.02, Dp / 2 + 0.2, 0, 1.1, 0, 0, 0.5);
  for (let i = 0; i < 14; i++) K.log(0x7d6850, 0.5 + R() * 0.25, 0.04 + R() * 0.035, mtx(W2 / 2 + 0.55 + (i % 5) * 0.03, 0.1 + Math.floor(i / 5) * 0.12, -0.7 + (i % 5) * 0.14, 0, 0, Math.PI / 2 + (R() - 0.5) * 0.1).premultiply(K.frame), 7);                                      // split wood along the side wall
}

export function buildShelter(scene, W, sh, dir = 1) {   // dir: -1 when hiking southbound
  const M = MAT, s = sh.m * D.MI;
  let sc = Math.min(Math.max(s, 6), D.TOTAL_M - 6);
  // a road crossing runs 9 m wide across the trail: slide the shelter along the trail until it clears the road and its own yard
  {
    const st = styleOf(sh), clear = st === 'amchut' ? 28 : ['quarry', 'fontana', 'blood', 'cabin', 'smokies', 'partnership'].includes(st) ? 24 : 20;
    for (let pass = 0; pass < 3; pass++) for (const [tm] of LOG.towns) {
      const ts = tm * D.MI;
      if (Math.abs(sc - ts) < clear) sc = ts + (sc >= ts ? clear : -clear);
    }
    sc = Math.min(Math.max(sc, 6), D.TOTAL_M - 6);
  }
  const p = D.pathPos(sc, {}), a = D.pathPos(sc - 5, {}), b = D.pathPos(sc + 5, {});
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / L, fz = (b.z - a.z) / L;
  // put it on the flatter side of the trail
  const flat = (side) => { const x = p.x - fz * side * 12, z = p.z + fx * side * 12; return Math.abs(D.demNear(D.latOf(z), D.lonOf(x)) - p.y); };
  const side = sh.side || (flat(1) <= flat(-1) ? 1 : -1);                  // the surveyed side of the trail, where it is known
  const style = styleOf(sh), big = style === 'amchut', wide = big || ['quarry', 'fontana', 'blood', 'cabin', 'smokies', 'partnership'].includes(style);
  const off = (sh.off ? 15 : 9.5) + (big ? 3.5 : wide ? 1 : 0), nx = -fz * side, nz = fx * side;
  const cx = p.x + nx * off, cz = p.z + nz * off, y = p.y + 0.05;
  const padR = big ? 15 : wide ? 13 : 12;      // room for a ring of tents
  const myPad = { x: cx, z: cz, y, r: padR, keep: true }; pads.push(myPad); W.refresh([myPad]);

  const G = new THREE.Group(); G.position.set(cx, y, cz);
  G.rotation.y = Math.atan2(-nx, -nz);             // local +z faces the trail
  const R = rng(Math.round(sh.m * 10) + 5);
  const K = new Kit(Math.round(sh.m * 10) + 9), parts = [], P = { add: (f) => parts.push(f) }, { W2, Dp, hut } = STRUCTURES[style](P, M, R);
  const deep = (v) => (v.y < 0.4 ? 1 : 1 - 0.5 * smooth(Dp / 2 + 0.5, -Dp / 2 + 0.3, v.z) * (Math.abs(v.x) < W2 / 2 - 0.05 && v.z > -Dp / 2 && v.y < 4 ? 1 : 0));      // it is dark at the back of a lean-to
  K.shade = hut ? null : deep; for (const f of parts) f(K); if (!hut) furnish(K, R, style, W2, Dp, sh); K.shade = null;
  const tx = -W2 / 2 - 1.9, tz = 2.4; K.prop('picnic', tx, 0, tz, Math.PI / 2, 0.86, 0, 0, 0, 0xcfc6bb); K.prop('lantern', tx + 0.3, 0.64, tz - 0.1, 0.6); K.prop('pot', tx - 0.35, 0.64, tz + 0.1, 0, 0.5);
  if (hut) { K.prop('bench', W2 / 2 - 1.3, 0, Dp / 2 + 0.9, 0, 1.1); K.prop('planter', -1.5, 0, Dp / 2 + 0.6, 0, 0.9); K.prop('barrel', -W2 / 2 + 0.6, 0, Dp / 2 + 0.75, 1, 0.9, 0, 0, 0, 0x7a8a94); }
  const hasPrivy = SHELTER_PRIVY.has(sh.m);                    // only where the ATC inventory lists one
  if (hasPrivy) { const f = K.frame.clone(); K.frame.multiply(mtx(W2 / 2 + 1.6, -0.05, -2.6, 0, 0.3)); privy(K); K.frame.copy(f); }
  // where the food goes: a steel locker, cables between two tall posts, or a pole with hooks (bearstore.js)
  const store = bearStore(sh.m), bx = -W2 / 2 - 1.9, bz = -1.7;
  if (store === 'box') { const c = 0x4b5a45; for (const q of [-0.5, 0.5]) for (const r of [-0.2, 0.2]) K.box('metal', 0x2c322c, 0.05, 0.2, 0.05, bx + q, 0.1, bz + r); K.box('metal', c, 1.2, 0.72, 0.58, bx, 0.55, bz); K.box('metal', 0x5b6b54, 1.26, 0.04, 0.66, bx, 0.93, bz); for (const q of [-1, 1]) K.box('metal', 0x566650, 0.56, 0.64, 0.02, bx + q * 0.29, 0.55, bz + 0.3); K.box('metal', 0xb9bdb8, 0.16, 0.035, 0.03, bx, 0.6, bz + 0.325); K.box('metal', 0xd9b53a, 0.26, 0.14, 0.006, bx + 0.29, 0.72, bz + 0.313); }
  else if (store) {
    const cab = store === 'cables', tall = cab ? 4.6 : 3.7, L2 = cab ? 1.5 : 0; for (const q of cab ? [-1, 1] : [0]) { K.cyl('metal', 0x6d7470, 0.045, 0.055, tall, bx, tall / 2, bz + q * L2, 10); }
    if (cab) { K.cyl('metal', 0x9aa09c, 0.012, 0.012, 3, bx, tall - 0.12, bz, 5, Math.PI / 2); for (const q of [-0.7, 0.1, 0.8]) { K.cyl('metal', 0x9aa09c, 0.006, 0.006, tall - 1.1, bx + 0.05, tall / 2 + 0.4, bz + q, 4); } foodBag(K, 0xb5522e, bx, tall - 0.35, bz - 0.35, 0.5); foodBag(K, 0x3f6f96, bx, tall - 0.35, bz + 0.45, 0.6); }
    else { for (let i = 0; i < 4; i++) K.box('metal', 0x8b918d, i % 2 ? 0.04 : 0.62, 0.03, i % 2 ? 0.62 : 0.04, bx + (i === 0 ? 0.3 : i === 2 ? -0.3 : 0), tall - 0.1, bz + (i === 1 ? 0.3 : i === 3 ? -0.3 : 0)); foodBag(K, 0xb5522e, bx + 0.55, tall - 0.15, bz, 0.4); foodBag(K, 0x7f8444, bx, tall - 0.15, bz + 0.55, 0.45); }
  }
  K.build(mats(), G);
  const F = makeFire(), fire = F.group; fire.position.set(0.3, 0.02, Dp / 2 + 2.6); G.add(fire); const { flames, light } = F;
  scene.add(G);

  // trailside sign, facing the hiker
  const sp = D.pathPos(Math.min(D.TOTAL_M - 2, Math.max(2, sc - 7 * dir)), {});
  const post = new THREE.Group();
  const sx = sp.x + nx * 1.7, sz = sp.z + nz * 1.7;
  post.position.set(sx, groundH(sx, sz), sz);
  post.rotation.y = Math.atan2(-fx * dir, -fz * dir) - side * dir * 0.35;
  { const Q = new Kit(4); for (const q of [-0.45, 0.45]) Q.log(0x8b7355, 1.9, 0.055, mtx(q, 0.8, 0)); for (let i = 0; i < 3; i++) Q.board(0x7a5230, 1.34, 0.215, 0.045, mtx(0, 1.23 + i * 0.22, 0.075, Math.PI / 2)); Q.build(mats(), post); }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), atmo(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: sign([[sh.n, 46, 86], [`Mile ${sh.m.toFixed(1)}  ·  ${sh.e.toLocaleString()} ft`, 34, 150], [sh.off ? 'side trail →' : /^Partnership/.test(sh.n) ? 'Pizza delivery · call ahead' : 'Appalachian Trail', 30, 206]]), roughness: 0.8 }), 'sign'));
  face.position.set(0, 1.45, 0.104); post.add(face);
  scene.add(post);

  const world = (x, yy, z) => G.localToWorld(new THREE.Vector3(x, yy, z));
  G.updateMatrixWorld(true);
  return {
    data: sh, style, s: sc, G, post, fire, flames, light, hut, dims: { W2, Dp, off, r: padR },
    privy: hasPrivy ? () => ({ door: world(W2 / 2 + 1.6 + Math.sin(0.3) * 1.1, 0, -2.6 + Math.cos(0.3) * 1.1), box: world(W2 / 2 + 1.6, 0, -2.6) }) : null,
    views: {
      arrive: { at: world(0, 1.4, 0) },
      // enclosed buildings: sit beyond the fire and look back at the lit windows; lean-tos: look out from the bunk
      sleep: hut ? { eye: world(-1.7, 1.7, Dp / 2 + 5.4), at: world(0.3, 1.1, 0) }
        : style === 'quarry' ? { eye: world(-2.9, 1.8, 2.0), at: world(0.2, 0.5, Dp / 2 + 3) }
        : { eye: world(-0.9, 1.75, -0.55), at: world(0.6, 0.6, Dp / 2 + 3.2) },
      eat: { eye: world(tx - 0.2, 1.65, tz + 1.9), at: world(0.2, 0.9, 0.8) }
    },
    tick(t, night) {
      F.tick(t, this.lit);
    },
    dispose(sc_) {
      scene.remove(G, post);
      for (const r of [G, post]) r.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); face.material.map.dispose();
      const i = pads.findIndex((q) => q.x === cx && q.z === cz); if (i >= 0) { W.refresh(pads.splice(i, 1)); }   // keep the terrain mesh in step with groundH
    }
  };
}
