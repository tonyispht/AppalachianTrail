// Recognisable places along the trail, modelled from written descriptions and set at their real trail miles.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { groundH, pads } from './world.js';
import { rng, noise2 } from './util.js';

// mile = position on the published trail scale (checked against each place's map coordinates)
export const SITES = [
  { m: 0.004, kind: 'springer', name: 'Springer Mountain plaque' },
  { m: 200.0, kind: 'kuwohi', name: 'Kuwohi observation tower' },
  { m: 212.0, kind: 'bunion', name: 'Charlies Bunion' },
  { m: 255.4, kind: 'maxpatch', name: 'Max Patch' },
  { m: 501.6, kind: 'ponies', name: 'Grayson Highlands ponies' },
  { m: 703.6, kind: 'tooth', name: "Dragon's Tooth" },
  { m: 714.4, kind: 'mcafee', name: 'McAfee Knob ledge' },
  { m: 1046.0, kind: 'jug', name: 'Washington Monument, Maryland' },
  { m: 1389.1, kind: 'squeezer', name: 'The Lemon Squeezer' },
  { m: 1593.1, kind: 'greylock', name: 'Mount Greylock memorial tower' },
  { m: 1864.3, kind: 'washington', name: 'Mount Washington summit' },
  { m: 1921.5, kind: 'mahoosuc', name: 'Mahoosuc Notch' },
  { m: 2197.895, kind: 'katahdin', name: 'Katahdin summit sign' }
];

function finish(mesh) { mesh.castShadow = mesh.receiveShadow = true; return mesh; }
function paint(g) { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }
function scaleUV(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
const tinted = (base, color, rough = 0.9) => atmo(new THREE.MeshStandardMaterial({ map: base.map, normalMap: base.normalMap, color, roughness: rough, vertexColors: true }), 'lm');
const plain = (color, rough = 0.85) => atmo(new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true }), 'lmp');

function box(G, mat, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) {
  const m = finish(new THREE.Mesh(paint(scaleUV(new THREE.BoxGeometry(w, h, d), Math.max(w, d) * 0.4, Math.max(h, 0.4) * 0.4)), mat));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); G.add(m); return m;
}
function cyl(G, mat, rt, rb, h, x, y, z, seg = 20) {
  const m = finish(new THREE.Mesh(paint(scaleUV(new THREE.CylinderGeometry(rt, rb, h, seg), rb * 2.4, h * 0.4)), mat));
  m.position.set(x, y, z); G.add(m); return m;
}
// a fractured block: a lumpy solid with flat facets
function crag(G, mat, sx, sy, sz, x, y, z, seed, rough = 0.45, yaw = 0, lean = 0) {
  const g = new THREE.IcosahedronGeometry(1, 2).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 - rough + noise2(v.x * 2.3 + seed, v.y * 2.1 + v.z * 1.7) * rough * 1.7 + noise2(v.z * 5 + seed, v.x * 5 - v.y * 4) * rough * 0.4;
    v.multiplyScalar(k); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
    uv.setXY(i, (v.x * sx + v.z * sz) * 0.22, (v.y * sy + v.z * sz * 0.4) * 0.22);
  }
  g.computeVertexNormals();
  const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(x, y, z); m.rotation.set(lean, yaw, lean * 0.6); G.add(m); return m;
}
function label(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => { let s = 58; do g.font = `bold ${s--}px Georgia, serif`; while (g.measureText(t).width > 460 && s > 18); g.fillText(t, 256, c.height * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 'sign'));
  m.userData.text = true; return m;
}
function cairn(G, mat, x, y, z, s, seed) { for (let i = 0; i < 5; i++) crag(G, mat, s * (1 - i * 0.14), s * 0.34, s * (0.9 - i * 0.12), x, y + i * s * 0.48, z, seed + i, 0.25, i * 1.3); }

function pony(G, coat, mane, x, y, z, yaw, s, graze) {
  const P = new THREE.Group(); P.position.set(x, y, z); P.rotation.y = yaw; P.scale.setScalar(s); G.add(P);
  const part = (g, mat, px, py, pz, rx = 0) => { const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(px, py, pz); m.rotation.x = rx; P.add(m); return m; };
  part(new THREE.CapsuleGeometry(0.34, 0.75, 6, 14), coat, 0, 0.98, 0, Math.PI / 2);
  for (const lx of [-0.19, 0.19]) for (const lz of [-0.45, 0.45]) { part(new THREE.CylinderGeometry(0.095, 0.065, 0.78, 8), coat, lx, 0.42, lz); part(new THREE.CylinderGeometry(0.08, 0.095, 0.09, 8), mane, lx, 0.045, lz); }
  const neck = new THREE.Group(); neck.position.set(0, 1.12, 0.56); P.add(neck);
  const sub = (g, mat, py, pz, rx = 0) => { const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(0, py, pz); m.rotation.x = rx; neck.add(m); };
  sub(new THREE.CylinderGeometry(0.14, 0.23, 0.6, 10), coat, 0.22, 0.13, 0.55);
  sub(new THREE.CapsuleGeometry(0.13, 0.28, 4, 10), coat, 0.46, 0.42, 1.95);
  sub(new THREE.BoxGeometry(0.08, 0.62, 0.2), mane, 0.3, 0.02, 0.55);
  for (const ex of [-0.08, 0.08]) { const m = new THREE.Mesh(paint(new THREE.ConeGeometry(0.045, 0.15, 6)), coat); m.position.set(ex, 0.66, 0.32); neck.add(m); }
  part(new THREE.ConeGeometry(0.13, 0.85, 8), mane, 0, 0.82, -0.82, -2.75);
  neck.userData = { graze, p: x * 3 + z };
  return neck;
}

/* each builder works in a local frame: x = metres to the chosen side of the trail, z = metres along it */
const BUILD = {
  springer(c) {
    crag(c.G, c.rock, 1.3, 0.62, 1.0, 2.4, c.h(2.4, 1) + 0.2, 1, 3, 0.3);
    const p = label(['APPALACHIAN TRAIL', 'MAINE TO GEORGIA', 'SOUTHERN TERMINUS'], 0.9, 0.55, '#5a4424', '#e8c989');
    p.position.set(1.35, c.h(1.4, 1) + 0.72, 0.9); p.rotation.set(-0.35, -Math.PI * 0.72, 0, 'YXZ'); c.G.add(p);
  },
  kuwohi(c) {
    const conc = plain(0xa9a69c), dark = plain(0x55524b), x = 16, z = 6, base = c.h(x, z), top = base + 13.7;
    cyl(c.G, conc, 1.3, 1.7, 14, x, base + 6.6, z);
    cyl(c.G, conc, 5.2, 3.4, 0.7, x, top, z, 32);
    cyl(c.G, dark, 0.5, 0.5, 2.3, x, top + 1.45, z, 10);
    cyl(c.G, conc, 3.6, 5.4, 0.45, x, top + 2.75, z, 32);
    const N = 60;                                    // the long sweeping ramp
    for (let i = 0; i < N; i++) {
      const k = (i + 0.5) / N, a = -2.4 + k * Math.PI * 2 * 1.05, r = 12.5 - k * 6.3, y = base + 0.2 + k * (top - base - 0.2);
      const a2 = a + Math.PI * 2 * 1.05 / N, r2 = r - 6.3 / N, len = Math.hypot(Math.cos(a2) * r2 - Math.cos(a) * r, Math.sin(a2) * r2 - Math.sin(a) * r) + 0.25;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      box(c.G, conc, len, 0.35, 2.0, px, y, pz, Math.atan2(-(Math.sin(a2) * r2 - Math.sin(a) * r), Math.cos(a2) * r2 - Math.cos(a) * r), Math.atan((top - base) / N / len));
      for (const s of [-1, 1]) box(c.G, dark, 0.08, 1.0, 0.08, x + Math.cos(a) * (r + s * 0.95), y + 0.65, z + Math.sin(a) * (r + s * 0.95));
      if (i % 9 === 4) cyl(c.G, conc, 0.22, 0.28, y - base + 0.6, px, (y + base - 0.6) / 2, pz, 8);
    }
    c.clear(x, z, 15);
  },
  bunion(c) {
    const slate = tinted(c.M.rock, 0xc4bcb0);
    for (let i = 0; i < 16; i++) {
      const x = 4.5 + c.R() * 8, z = -10 + c.R() * 20, h = 1.2 + c.R() * 4.2 * (1 - Math.abs(z) / 14);
      crag(c.G, slate, 0.8 + c.R() * 1.6, h, 0.7 + c.R() * 1.5, x, c.h(x, z) + h * 0.3, z, i * 7.3, 0.55, c.R() * 6, (c.R() - 0.5) * 0.6);
    }
    c.clear(14, 0, 14);
  },
  maxpatch(c) {
    for (let z = -60; z <= 60; z += 9) {             // the line of blazed posts across the meadow
      const x = 1.5, y = c.h(x, z);
      box(c.G, c.M.bark, 0.14, 1.35, 0.14, x, y + 0.6, z);
      box(c.G, plain(0xf4f2ea), 0.06, 0.16, 0.012, x, y + 1.08, z + 0.076);
      box(c.G, plain(0xf4f2ea), 0.06, 0.16, 0.012, x, y + 1.08, z - 0.076);
    }
  },
  ponies(c) {
    const coats = [plain(0x6b4226), plain(0x8a5a32), plain(0x2e2119), plain(0xb08a5a)], manes = [plain(0xd8c9a0), plain(0x241a12)];
    for (let i = 0; i < 7; i++) {
      const x = 3.2 + c.R() * 9, z = -14 + i * 4.6 + c.R() * 3;
      c.animals.push(pony(c.G, coats[i % 4], manes[i % 3 ? 1 : 0], x, c.h(x, z), z, c.R() * 6.3, i === 4 ? 0.65 : 0.85 + c.R() * 0.2, c.R() < 0.7));
    }
    const rhy = tinted(c.M.rock, 0xe6cdd6);
    for (let i = 0; i < 9; i++) { const x = (c.R() < 0.5 ? -1 : 1) * (9 + c.R() * 14), z = -30 + c.R() * 60, s = 0.6 + c.R() * 1.5; crag(c.G, rhy, s * 1.3, s * 0.8, s, x, c.h(x, z) + s * 0.2, z, i * 3.1, 0.35, c.R() * 6); }
    c.clear(8, 0, 18);
  },
  tooth(c) {
    const q = tinted(c.M.rock, 0xcdbfa6);
    crag(c.G, q, 2.6, 8.5, 1.7, 8, c.h(8, 4) + 5.2, 4, 11, 0.4, 0.3, -0.1);
    crag(c.G, q, 1.7, 5.2, 1.4, 11, c.h(11, 0) + 3, 0, 23, 0.45, 1.4, 0.18);
    crag(c.G, q, 3.6, 2.4, 3, 9, c.h(9, 2) + 0.6, 2, 37, 0.4, 2.2);
    for (let i = 0; i < 8; i++) { const x = 4 + c.R() * 9, z = -6 + c.R() * 16, s = 0.5 + c.R() * 1.2; crag(c.G, q, s, s * 0.7, s, x, c.h(x, z) + s * 0.2, z, i, 0.4, c.R() * 6); }
    c.clear(9, 2, 10);
  },
  mcafee(c) {
    const stone = tinted(c.M.rock, 0xf0e2c8), y = c.h(3, 4);
    stone.emissive.set(0x2c2820);
    // the famous overhanging anvil: a thick slab jutting from the ridge, tip raised over empty air.
    // drawn as a side profile so it reads from the trail approaching it
    const shape = new THREE.Shape([[2.5, 0.4], [7, 1.2], [11, 2.6], [17, 4.6], [17.4, 5.3], [13, 5.4], [7, 4.4], [2.5, 3.6]].map(([x, h]) => new THREE.Vector2(x, h)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 4.2, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), h = p.getY(i), taper = 1 - Math.min(1, Math.max(0, (x - 7) / 11)) * 0.6;
      p.setZ(i, 2.1 + (p.getZ(i) - 2.1) * taper + (noise2(x * 0.9, h * 2.3) - 0.5) * 0.8);
      p.setY(i, h + (noise2(x * 1.7, p.getZ(i) * 0.8) - 0.5) * 0.35);
    }
    g.computeVertexNormals();
    const m = finish(new THREE.Mesh(paint(scaleUV(g, 0.22, 0.22)), stone)); m.position.set(0, y, 7); c.G.add(m);
    for (let i = 0; i < 14; i++) {                      // the cliff it grows out of
      const x = 3.2 + c.R() * 3.6, z = 6.5 + c.R() * 5.5, k = i / 14;
      crag(c.G, stone, 2.0, 1.9, 1.9, x, y - 1.6 + k * 3.6, z, i * 5, 0.35, c.R() * 6);
    }
    c.clear(11, 7, 13); c.clear(6, -4, 8);
  },
  jug(c) {
    const x = 9, z = 4, y = c.h(x, z);             // 40 ft tall, 24 ft across: a stone milk jug
    const prof = [[3.65, 0], [3.6, 1.5], [3.45, 4.5], [3.1, 6.5], [2.4, 8.2], [2.0, 9], [1.95, 11.2], [2.3, 11.4], [2.3, 12.2], [1.9, 12.2]].map(([r, h]) => new THREE.Vector2(r, h));
    const m = finish(new THREE.Mesh(paint(scaleUV(new THREE.LatheGeometry(prof, 36), 8, 4)), tinted(c.M.stonewall, 0xd4cec2)));
    m.position.set(x, y - 0.2, z); c.G.add(m);
    cyl(c.G, c.M.stonewall, 1.9, 1.9, 0.15, x, y + 11.6, z, 24);
    box(c.G, plain(0x1c1712), 0.2, 1.9, 1.0, x - 3.56, y + 0.9, z);
    c.clear(x - 2, z, 12);
  },
  squeezer(c) {
    const g = tinted(c.M.rock, 0xaaa69c);
    for (let z = -7; z <= 7; z += 2.3) for (const s of [-1, 1]) {
      const x = s * (1.85 + noise2(z * 0.7, s * 9) * 0.35);
      crag(c.G, g, 1.25, 2.6 + c.R() * 1.1, 1.6, x + s * 0.55, c.h(x, z) + 1.5, z, z * 3 + s, 0.22, (c.R() - 0.5) * 0.4, s * 0.06);
    }
    c.clear(0, 0, 4);
  },
  greylock(c) {
    const gr = tinted(c.M.stonewall, 0xe6e3da), x = 14, z = 8, y = c.h(x, z);
    cyl(c.G, gr, 4.2, 4.8, 2.2, x, y + 0.8, z, 8);
    cyl(c.G, gr, 2.1, 3.3, 20, x, y + 11.8, z, 8);
    cyl(c.G, gr, 2.6, 2.3, 1.2, x, y + 22.2, z, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; box(c.G, gr, 0.35, 2.2, 0.35, x + Math.cos(a) * 1.7, y + 23.8, z + Math.sin(a) * 1.7); }
    cyl(c.G, gr, 2.0, 2.0, 0.4, x, y + 25, z, 16);
    const globe = atmo(new THREE.MeshStandardMaterial({ color: 0xbcd0d8, roughness: 0.15, emissive: 0xffd9a0, emissiveIntensity: 0 }), 'globe');
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), globe); m.position.set(x, y + 26.4, z); c.G.add(m); c.glows.push(globe);
    for (const [dx, dz] of [[-3.2, 0], [0, -3.2]]) box(c.G, plain(0x14110d), dx ? 0.15 : 1.2, 2.6, dz ? 0.15 : 1.2, x + dx * 0.98, y + 3, z + dz * 0.98);
    c.clear(x, z, 14);
  },
  washington(c) {
    const sch = tinted(c.M.rock, 0x9ea394), conc = plain(0x8d8a82), x = 17, z = 14, y = c.h(x, z);
    box(c.G, c.M.stonewall, 11, 3.6, 8, x, y + 1.6, z); box(c.G, conc, 11.4, 0.4, 8.4, x, y + 3.6, z);
    box(c.G, conc, 3.6, 6.4, 3.6, x + 3, y + 3.6, z - 1.5); box(c.G, plain(0x222a30), 3.65, 0.8, 3.65, x + 3, y + 5.9, z - 1.5);
    for (let i = -4; i <= 4; i += 2) box(c.G, plain(0x222a30), 0.08, 1.1, 1.0, x - 5.54, y + 1.9, z + i * 0.8);
    cyl(c.G, conc, 0.08, 0.14, 6, x + 3, y + 9.6, z - 1.5, 6);
    for (let i = 0; i < 70; i++) { const rx = (c.R() < 0.5 ? -1 : 1) * (1.8 + c.R() * 16), rz = -20 + c.R() * 30, s = 0.2 + c.R() * c.R() * 1.1; crag(c.G, sch, s, s * 0.55, s * 0.8, rx, c.h(rx, rz) + s * 0.15, rz, i, 0.35, c.R() * 6, (c.R() - 0.5) * 0.5); }
    for (let i = -2; i <= 2; i++) cairn(c.G, sch, -1.7, c.h(-1.7, i * 7), i * 7, 0.42, i * 9);
    box(c.G, c.M.bark, 0.14, 1.6, 0.14, -2.4, c.h(-2.4, 4) + 0.7, 4); box(c.G, c.M.bark, 0.14, 1.6, 0.14, -2.4, c.h(-2.4, 5.6) + 0.7, 5.6);
    const p = label(['MT. WASHINGTON SUMMIT', '6,288 FT'], 1.8, 0.7, '#4b321d', '#f0e2bd');
    p.position.set(-2.24, c.h(-2.4, 4.8) + 1.25, 4.8); p.rotation.y = Math.PI * 0.7; c.G.add(p);
    c.clear(x, z, 12); c.clear(0, -4, 14);
  },
  mahoosuc(c) {
    const b = tinted(c.M.rock, 0x9a9d92), moss = c.M.mossrock;
    for (let i = 0; i < 60; i++) {                    // house-sized blocks fallen into the notch
      const s = i < 24 ? 1.4 + c.R() * 2.2 : 0.4 + c.R(), side = c.R() < 0.5 ? -1 : 1, x = side * (1.3 + s * 1.15 + c.R() * 7), z = -26 + c.R() * 52;
      crag(c.G, i % 3 ? b : moss, s * 1.2, s * 0.85, s, x, c.h(x, z) + s * 0.35, z, i * 2.7, 0.3, c.R() * 6, (c.R() - 0.5) * 0.7);
    }
    for (const s of [-1, 1]) for (let z = -24; z <= 24; z += 8) crag(c.G, b, 4, 9 + c.R() * 5, 6, s * (15 + c.R() * 3), c.h(s * 12, z) + 4, z, z + s * 40, 0.4, c.R() * 6);
    c.clear(0, 0, 14); c.clear(0, 18, 10); c.clear(0, -18, 10);
  },
  katahdin(c) {
    const gr = tinted(c.M.rock, 0xd6bdb0);
    cairn(c.G, gr, 3.6, c.h(3.6, 2), 2, 1.5, 4);
    for (const x of [-0.75, 0.75]) box(c.G, c.M.bark, 0.13, 1.25, 0.13, x - 0.1, c.h(0, 3) + 0.55, 3.2);
    const p = label(['KATAHDIN', 'BAXTER PEAK — ELEVATION 5,267 FT', 'NORTHERN TERMINUS OF THE', 'APPALACHIAN TRAIL'], 1.75, 1.0, '#6a5338', '#f3ead2');
    p.position.set(-0.1, c.h(0, 3) + 1.0, 3.1); p.rotation.y = Math.PI; c.G.add(p);
    box(c.G, c.M.bark, 1.85, 1.1, 0.08, -0.1, c.h(0, 3) + 1.0, 3.17);
    for (let i = 0; i < 30; i++) { const x = (c.R() < 0.5 ? -1 : 1) * (2 + c.R() * 12), z = -10 + c.R() * 20, s = 0.3 + c.R() * c.R() * 1.3; crag(c.G, gr, s, s * 0.6, s, x, c.h(x, z) + s * 0.2, z, i, 0.4, c.R() * 6); }
  }
};

export function buildSite(scene, W, site) {
  const s = Math.min(Math.max(site.m * D.MI, 4), D.TOTAL_M);
  const p = D.pathPos(s, {}), a = D.pathPos(Math.max(0, s - 6), {}), b = D.pathPos(Math.min(D.TOTAL_M, s + 6), {});
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / L, fz = (b.z - a.z) / L;
  // local +z is up the trail, local +x is whichever side falls away (the group is mirrored to suit)
  const drop = (k) => D.demNear(D.latOf(p.z - fx * k * 60), D.lonOf(p.x + fz * k * 60));
  const side = drop(1) <= drop(-1) ? 1 : -1;
  const G = new THREE.Group(); G.position.set(p.x, 0, p.z); G.rotation.y = Math.atan2(fx, fz); G.scale.x = side;
  const toWorld = (x, z) => [p.x + fz * side * x + fx * z, p.z - fx * side * x + fz * z];
  const mine = [];
  const ctx = {
    G, M: W.M, rock: W.M.rock, R: rng(Math.round(site.m * 7) + 99), animals: [], glows: [],
    h: (x, z) => groundH(...toWorld(x, z)),
    clear: (x, z, r) => { const [wx, wz] = toWorld(x, z); const pad = { x: wx, z: wz, y: 0, r, clear: true }; pads.push(pad); mine.push(pad); }
  };
  BUILD[site.kind](ctx);
  G.traverse((o) => { if (o.userData.text) o.scale.x = side; });    // keep lettering readable when mirrored
  scene.add(G);
  if (mine.length) W.reset();
  return {
    site, s, G,
    tick(t, night) {
      for (const n of ctx.animals) if (n.userData.graze) n.rotation.x = 1.35 + Math.sin(t * 0.55 + n.userData.p) * 0.28; else n.rotation.x = Math.sin(t * 0.4 + n.userData.p) * 0.12;
      for (const m of ctx.glows) m.emissiveIntensity = night * 2;
    },
    dispose() {
      scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const q of mine) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
    }
  };
}
