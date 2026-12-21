// Lean-tos and huts, built at the real trail mileage, with sign, fire ring and table.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { groundH, pads } from './world.js';
import { rng } from './util.js';
import { SHELTER_PRIVY } from './privies.js';
import * as LOG from '../data/logistics.json';

export const isHut = (n) => /(Hut|Lodge|Cabin|Center|Hostel|Byrds Nest|Gray Knob|Crag Camp|The Place|State Park)/i.test(n);

function box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) * 0.5, uv.getY(i) * Math.max(h, 0.3) * 0.6);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
  return m;
}
function logM(mat, len, r, x, y, z, rz = 0, ry = 0, rx = 0) {
  const g = new THREE.CylinderGeometry(r, r, len, 9), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
  return m;
}
function sign(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#4b321d'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(20,10,0,${Math.random() * 0.25})`; g.fillRect(Math.random() * 512, Math.random() * 256, 40 + Math.random() * 120, 2); }
  g.strokeStyle = '#2a1a0c'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 244);
  g.textAlign = 'center'; g.fillStyle = '#f0e2bd';
  lines.forEach(([text, size, y]) => {
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(text).width > 470 && size > 20) g.font = `bold ${--size}px Georgia, serif`;
    g.fillText(text, 256, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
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
  const colors = [0x2f6f8f, 0xa8502c, 0x4d6b3a, 0x6c4f80];
  for (const x of xs) {
    if (R() > 0.7 && x !== xs[0]) continue;
    const c = colors[Math.floor(R() * 4)];
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.2, 4, 10), atmo(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }), 'bag' + c));
    m.rotation.x = Math.PI / 2; m.scale.z = 0.55; m.position.set(x, y, z); m.castShadow = true; G.add(m);
  }
}
function logWalls(G, M, W2, Dp, rows, x0 = 0) {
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
  wall(G, M.plank, 1.1, 2.0, 0.08, -0.25, 1.5, Dp / 2 + 0.2, -0.5);       // door standing ajar
  for (const x of windows) for (const yy of o.rows || [1.75]) {
    const gm = atmo(new THREE.MeshStandardMaterial({ color: 0x2a3038, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.25 }), 'win');
    wall(G, gm, 0.85, 0.7, 0.05, x, yy, Dp / 2 + 0.19); glows.push(gm);
    for (const [w, h, dx, dy] of [[1.0, 0.08, 0, 0.39], [1.0, 0.08, 0, -0.39], [0.07, 0.7, 0, 0]]) wall(G, M.plank, w, h, 0.08, x + dx, yy + dy, Dp / 2 + 0.22);
  }
  gableRoof(G, roof, mat, W2, Dp, H, lean);
  if (chimney) wall(G, M.stonewall, 0.85, H + 2.2, 0.85, W2 / 2 + 0.3, (H + 2.2) / 2, -0.6);
  return { W2, Dp, hut: true, glows };
}
const paint = (c, k) => atmo(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }), k);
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
    const sky = atmo(new THREE.MeshStandardMaterial({ color: 0xbfd6e6, roughness: 0.15, emissive: 0x405060 }), 'skylight');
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
    gableRoof(G, dark, M.bark, W2, Dp, H);
    const gm = atmo(new THREE.MeshStandardMaterial({ color: 0x1f242a, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.25 }), 'win'); glows.push(gm);
    wall(G, gm, 0.6, 0.6, 0.05, 3.05, 3.5, Dp / 2 + 0.2);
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
    const gm = atmo(new THREE.MeshStandardMaterial({ color: 0x2a3038, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.25 }), 'win'); glows.push(gm);
    wall(G, gm, 0.05, 0.5, 0.5, W2 / 2 + 0.1, 2.9, 0.3);
    for (const k of [0, 1, 2]) wall(G, M.plank, 1.5, 0.1, 0.4, 0.7, 0.34 + k * 0.1 - 0.1, Dp / 2 + 0.3 + (2 - k) * 0.35);
    G.add(box(M.plank, W2 + 1.6, 0.14, Dp + 1.8, 0, H + 0.75, 0.35, -0.2));                // big shed roof, deep overhang to the front
    for (const x of [-1.4, 0, 1.4]) G.add(box(M.plank, 0.2, 0.2, 1.4, x, H + 0.35, Dp / 2 + 0.15));   // roof beams poking out
    wall(G, M.plank, W2 - 0.5, 0.08, 1.8, 0, 0.82, -Dp / 2 + 1.0); bags(G, R, 1.02, -Dp / 2 + 1.0, [-0.9, 0.9]);
    return { W2, Dp, hut: false, glows };
  },
  blood: (G, M, R) => cabin(G, M, R, { W2: 8, Dp: 4.6, H: 2.5, mat: M.stonewall, roof: M.shingle, windows: [-2.4, 2.4] }),
  chestnut(G, M, R) {
    const r = cabin(G, M, R, { W2: 6.8, Dp: 3.8, H: 2.5, mat: M.stonewall, roof: M.metal, windows: [-2.1, 2.1], chimney: false }), red = paint(0xb5482a, 'redtrim');
    for (const sz of [-1, 1]) G.add(box(red, 7.7, 0.2, 0.12, 0, 3.02, sz * 2.37, sz * 0.3));      // red fascia boards along both eaves
    for (const sx of [-1, 1]) G.add(box(red, 0.14, 0.14, 4.6, sx * 3.85, 3.36, 0, 0.0));            // and the gable edges
    return r;
  },
  roan(G, M, R) {
    const r = cabin(G, M, R, { W2: 4.8, Dp: 3.8, H: 2.8, mat: M.bark, roof: paint(0x93573d, 'rustroof'), windows: [-1.5, 1.5], chimney: false });
    for (const sx of [-1, 1]) { G.add(logM(M.bark, 2.55, 0.14, sx * 2.1, 1.77, 3.4)); G.add(logM(M.bark, 1.0, 0.07, sx * 2.1, 2.5, 2.9, 0, 0, 0.8)); }
    G.add(box(paint(0x93573d, 'rustroof'), 5.4, 0.1, 2.1, 0, 3.1, 2.8, 0.12));
    wall(G, M.plank, 2.2, 0.07, 0.7, 1.0, 1.0, 2.7);                                                    // bench on the porch
    return r;
  },
  cabin: (G, M, R) => cabin(G, M, R, { W2: 7, Dp: 5, H: 2.6, mat: M.plank, roof: M.shingle, windows: [-2.1, 2.1] }),
  amchut: (G, M, R) => cabin(G, M, R, { W2: 13, Dp: 6, H: 3.4, mat: M.shingle, roof: M.metal, windows: [-5.2, -3.8, -2.4, 2.4, 3.8, 5.2], rows: [1.6, 2.9] })
};

export function buildShelter(scene, W, sh, dir = 1) {   // dir: -1 when hiking southbound
  const M = W.M, s = sh.m * D.MI;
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
  const side = flat(1) <= flat(-1) ? 1 : -1;
  const style = styleOf(sh), big = style === 'amchut', wide = big || ['quarry', 'fontana', 'blood', 'cabin', 'smokies', 'partnership'].includes(style);
  const off = (sh.off ? 15 : 9.5) + (big ? 3.5 : wide ? 1 : 0), nx = -fz * side, nz = fx * side;
  const cx = p.x + nx * off, cz = p.z + nz * off, y = p.y + 0.05;
  const padR = big ? 15 : wide ? 13 : 12;      // room for a ring of tents
  pads.push({ x: cx, z: cz, y, r: padR });
  W.reset();

  const G = new THREE.Group(); G.position.set(cx, y, cz);
  G.rotation.y = Math.atan2(-nx, -nz);             // local +z faces the trail
  const R = rng(Math.round(sh.m * 10) + 5);
  const { W2, Dp, hut, glows } = STRUCTURES[style](G, M, R);
  const plank = M.plank, wood = M.bark, stone = M.rock;
  for (const g of glows) (G.userData.windows ||= []).push(g);
  const roofMat = M.plank;
  // picnic table
  const tx = -W2 / 2 - 1.7, tz = 2.4;
  G.add(box(plank, 1.9, 0.09, 0.95, tx, 0.78, tz));
  for (const dz of [-0.75, 0.75]) G.add(box(plank, 1.9, 0.08, 0.3, tx, 0.46, tz + dz));
  for (const dx of [-0.7, 0.7]) G.add(box(plank, 0.1, 0.78, 1.6, tx + dx, 0.39, tz));
  // privy
  const hasPrivy = SHELTER_PRIVY.has(sh.m);                    // only where the ATC inventory lists one
  if (hasPrivy) {
    G.add(box(plank, 1.2, 2.2, 1.2, W2 / 2 + 1.6, 1.0, -2.6, 0, 0.3));
    G.add(box(roofMat, 1.5, 0.1, 1.5, W2 / 2 + 1.6, 2.18, -2.6, -0.15, 0.3));
  }
  // fire ring
  const fire = new THREE.Group(); fire.position.set(0.3, 0.05, Dp / 2 + 2.6); G.add(fire);
  for (let i = 0; i < 11; i++) fire.add(box(stone, 0.24, 0.2, 0.2, Math.cos(i / 11 * 6.283) * 0.55, 0.08, Math.sin(i / 11 * 6.283) * 0.55, 0, i + R()));
  for (let i = 0; i < 4; i++) fire.add(logM(wood, 0.75, 0.06, 0, 0.13, 0, Math.PI / 2 - 0.25, i * 0.8));
  const flames = new THREE.Group(); fire.add(flames);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.dot, color: i < 3 ? 0xffe08a : i < 6 ? 0xff8a20 : 0xe03c08, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    m.userData = { p: R() * 7, i }; flames.add(m);
  }
  const light = new THREE.PointLight(0xff8a30, 0, 14, 1.6); light.position.set(0, 0.8, 0); fire.add(light);
  flames.visible = false;
  scene.add(G);

  // trailside sign, facing the hiker
  const sp = D.pathPos(Math.min(D.TOTAL_M - 2, Math.max(2, sc - 7 * dir)), {});
  const post = new THREE.Group();
  const sx = sp.x + nx * 1.7, sz = sp.z + nz * 1.7;
  post.position.set(sx, groundH(sx, sz), sz);
  post.rotation.y = Math.atan2(-fx * dir, -fz * dir) - side * dir * 0.35;
  post.add(logM(wood, 1.7, 0.08, 0, 0.7, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), atmo(new THREE.MeshStandardMaterial({ map: sign([[sh.n, 46, 86], [`Mile ${sh.m.toFixed(1)}  ·  ${sh.e.toLocaleString()} ft`, 34, 150], [sh.off ? 'side trail →' : /^Partnership/.test(sh.n) ? 'Pizza delivery · call ahead' : 'Appalachian Trail', 30, 206]]), roughness: 0.8 }), 'sign'));
  face.position.set(0, 1.45, 0.1); post.add(face);
  post.add(box(wood, 1.3, 0.66, 0.06, 0, 1.45, 0.06));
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
      if (this.lit) {
        flames.visible = true;
        for (const m of flames.children) {
          const { p, i } = m.userData, k = (t * (1.1 + (i % 3) * 0.35) + p) % 1;
          m.position.set(Math.sin(p * 5 + t * 3) * 0.13 * (1 - k), 0.18 + k * (0.45 + (i % 3) * 0.1), Math.cos(p * 3 + t * 2.3) * 0.13 * (1 - k));
          m.scale.set(0.34 * (1 - k * 0.75), 0.55 * (1 - k * 0.6), 1);
          m.material.opacity = 0.75 * (1 - k);
        }
        light.intensity = 9 + Math.sin(t * 11) * 1.2 + Math.sin(t * 23) * 0.8;
      } else { flames.visible = false; light.intensity = 0; }
      for (const m of G.userData.windows || []) m.emissiveIntensity = night * 1.6;
    },
    dispose(sc_) {
      scene.remove(G, post);
      G.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      const i = pads.findIndex((q) => q.x === cx && q.z === cz); if (i >= 0) { pads.splice(i, 1); W.reset(); }   // keep the terrain mesh in step with groundH
    }
  };
}
