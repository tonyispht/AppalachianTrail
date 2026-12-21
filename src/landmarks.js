// Recognisable places along the trail, modelled from written descriptions and set at their real trail miles.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { groundH, pads } from './world.js';
import { rng, noise2, smooth } from './util.js';
import { hiker } from './people/crowd.js';

// mile = position on the published trail scale (checked against each place's map coordinates)
export const SITES = [
  { m: 0.004, kind: 'springer', name: 'Springer Mountain plaque' },
  { m: 200.0, kind: 'kuwohi', name: 'Kuwohi observation tower' },
  { m: 212.0, kind: 'bunion', name: 'Charlies Bunion' },
  { m: 166.98, kind: 'fontana', span: 215, name: 'Fontana Dam' },
  { m: 255.4, kind: 'maxpatch', name: 'Max Patch' },
  // (the Boots Off Hostel model, kind 'bootsoff', is not placed on the trail: it is in town and you ride there)
  { m: 501.6, kind: 'ponies', name: 'Grayson Highlands ponies' },
  { m: 703.6, kind: 'tooth', name: "Dragon's Tooth" },
  { m: 714.42, kind: 'mcafee', name: 'McAfee Knob ledge' },
  { m: 1230.1, kind: 'pinnacle', name: 'The Pinnacle' },
  { m: 1701.81, kind: 'killington', name: 'Killington ledges' },
  { m: 1804.06, kind: 'moosilauke', name: 'Mount Moosilauke summit' },
  { m: 1934.14, kind: 'baldpate', name: 'Baldpate granite dome' },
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
// the routed, weathered board at Baxter Peak
function summitSign(w, h) {
  const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * h / w);
  const g = c.getContext('2d'); g.fillStyle = '#6f685f'; g.fillRect(0, 0, c.width, c.height);
  const R = rng(2198);
  for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(40,34,28,.16)' : 'rgba(190,182,168,.12)'; g.fillRect(R() * c.width - 60, R() * c.height, 30 + R() * 190, 1 + R() * 3); }
  g.fillStyle = '#efece4'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [['KATAHDIN', 108, 0.17], ['BAXTER PEAK — ELEVATION 5267 FT', 32, 0.37], ['NORTHERN TERMINUS OF THE APPALACHIAN TRAIL', 29, 0.48],
    ['A MOUNTAIN FOOTPATH EXTENDING OVER 2000 MILES', 26, 0.59], ['TO SPRINGER MOUNTAIN, GEORGIA', 26, 0.67], ['THOREAU SPRING  1.0', 28, 0.80], ['KATAHDIN STREAM CAMPGROUND  5.2', 28, 0.89]]
    .forEach(([t, size, at]) => { let s = size; do g.font = `bold ${s--}px system-ui, sans-serif`; while (g.measureText(t).width > 710 && s > 14); g.fillText(t, 384, c.height * at); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 'sign'));
  m.userData.text = true; return m;
}
// a squared-off block of bedded stone with ragged edges
function block(G, mat, w, h, d, x, y, z, seed, yaw = 0, tilt = 0) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w * 1.6)), 2, Math.max(2, Math.round(d * 1.6))), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), j = (a, b) => (noise2(a * 1.9 + seed, b * 1.9 - seed) - 0.5);
    p.setXYZ(i, X + j(Y, Z) * 0.55, Y + j(X, Z) * Math.min(0.3, h * 0.5), Z + j(X, Y) * 0.55);
    uv.setXY(i, (X + Z) * 0.24 + seed * 0.13, (Y + Z * 0.5) * 0.3);
  }
  g.computeVertexNormals();
  const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(x, y, z); m.rotation.set(tilt, yaw, tilt * 0.7); G.add(m); return m;
}
// a tuft of leaf cards, used for the pines and blossom the instanced forest cannot place exactly
function foliage(G, mat, x, y, z, rx, ry, n, size, R) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(paint(new THREE.PlaneGeometry(size, size)), mat);
    m.position.set(x + (R() - 0.5) * rx * 2, y + (R() - 0.5) * ry * 2, z + (R() - 0.5) * rx * 2);
    m.rotation.set((R() - 0.5) * 1.6, R() * 6.3, (R() - 0.5) * 1.2); m.castShadow = true; G.add(m);
  }
}
function pine(G, M, x, y, z, h, R) {
  const bend = (R() - 0.5) * 0.3;
  const t = finish(new THREE.Mesh(paint(new THREE.CylinderGeometry(0.06, 0.16, h, 6)), M.bark));
  t.position.set(x + bend * h * 0.5, y + h / 2 - 0.2, z); t.rotation.z = -bend; G.add(t);
  for (let k = 0; k < 4; k++) foliage(G, M.needle, x + bend * h * (0.5 + k * 0.16) + (R() - 0.5) * 1.1, y + h * (0.55 + k * 0.15), z + (R() - 0.5), 0.6, 0.14, 22, 0.55 - k * 0.05, R);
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
    const conc = plain(0xc3bcab), rail = plain(0x9aa0a3, 0.4), roof = plain(0xa89f8c), x = 17, z = 6, base = c.h(x, z), top = base + 13;
    conc.emissive.set(0x1c1a16); roof.emissive.set(0x2a2721);
    cyl(c.G, conc, 1.15, 1.35, 14, x, base + 6, z);
    cyl(c.G, conc, 5.4, 4.6, 0.8, x, top, z, 36);
    const wallG = new THREE.CylinderGeometry(5.4, 5.4, 1.0, 36, 1, true);
    const wm = atmo(new THREE.MeshStandardMaterial({ color: 0xc3bcab, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x1c1a16 }), 'lmw');
    const ring = new THREE.Mesh(wallG, wm); ring.position.set(x, top + 0.8, z); c.G.add(ring);
    cyl(c.G, conc, 0.5, 0.55, 3.4, x, top + 2, z, 12);
    cyl(c.G, roof, 4.6, 4.9, 0.3, x, top + 3.8, z, 36);
    cyl(c.G, roof, 1.0, 4.6, 0.4, x, top + 4.1, z, 36);
    const N = 70, turn = Math.PI * 2 * 1.05;            // the long sweeping ramp
    const at = (k) => { const a = -2.4 + k * turn, r = 13 - k * 7; return [x + Math.cos(a) * r, base + 0.2 + k * (top - base - 0.2), z + Math.sin(a) * r, a]; };
    for (let i = 0; i < N; i++) {
      const A = at(i / N), B = at((i + 1) / N), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dz);
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, mz = (A[2] + B[2]) / 2, yaw = Math.atan2(-dz, dx), pitch = Math.atan(dy / l), a = (A[3] + B[3]) / 2;
      box(c.G, conc, l + 0.3, 0.75, 2.1, mx, my, mz, yaw, pitch);
      for (const s of [-1, 1]) {
        const ox = mx + Math.cos(a) * s, oz = mz + Math.sin(a) * s;
        box(c.G, rail, l + 0.3, 0.09, 0.09, ox, my + 1.3, oz, yaw, pitch);
        if (i % 2 === 0) box(c.G, rail, 0.07, 0.95, 0.07, ox, my + 0.85, oz);
      }
      if (i % 17 === 9) cyl(c.G, conc, 0.45, 0.55, my - base + 0.8, mx, (my + base - 0.8) / 2 - 0.2, mz, 10);
    }
    c.clear(x, z, 14.5);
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
  // Boots Off Hostel, Hampton: brick house with a dark board-and-batten check-in wing, a big deck, a stage in the woods
  // with stump seating, a gravel yard with picnic tables, a split-rail fence, a canoe on the lawn.
  bootsoff(c) {
    const G = c.G, R = c.R, cx = 30, cz = 48;                     // up the trail from the road, on the side that falls away
    const y0 = c.h(0, cz);
    c.flat(cx, cz, 18, y0); c.flat(cx + 2, cz - 28, 12, y0); c.clear(cx, cz, 32); c.clear(cx + 2, cz - 28, 18);
    const lit = () => { const m = atmo(new THREE.MeshStandardMaterial({ color: 0x232a32, emissive: 0xffcf80, emissiveIntensity: 0, roughness: 0.25, vertexColors: true }), 'lmw'); c.glows.push(m); return m; };
    const brick = (() => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
      g.fillStyle = '#7a3a2f'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 16; r++) for (let k = 0; k < 4; k++) { const sh = 70 + Math.random() * 40; g.fillStyle = `rgb(${sh + 50},${sh * 0.45},${sh * 0.35})`; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 8 + 1, 30, 6); }
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
      return atmo(new THREE.MeshStandardMaterial({ map: tx, color: 0xb9a79c, roughness: 0.9, vertexColors: true }), 'lmbrick');
    })();
    const wood = tinted(c.M.plank, 0x4a2f20), deck = tinted(c.M.plank, 0xb08a5c), logs = tinted(c.M.bark, 0xcdbba0), rail = tinted(c.M.plank, 0x8a6a44);
    const roof = plain(0x7a5f50, 0.9), green = plain(0x4c7a62, 0.5), white = plain(0xf4f4ef, 0.7), dark = plain(0x1c1c1e, 0.8), gravel = plain(0x827e75, 0.97), grass = plain(0x426c2f, 1);
    const B = (mat, w, h, d, u, y, v, rz = 0) => box(G, mat, d, h, w, cx - v, y0 + y, cz + u, 0, rz);   // design frame: u = to the right as you face the building, v = toward the trail
    const gx = (v) => cx - v, gz = (u) => cz + u;
    // ground: a gravel yard and path down to the trail
    B(gravel, 44, 0.05, 34, -6, 0.03, 6); B(gravel, 5, 0.05, 28, 1, 0.035, 16);
    B(grass, 30, 0.05, 34, 30, 0.03, 4);
    // brick main house: two storeys, big hipped-looking gable roof, white-framed windows
    B(brick, 16, 6.6, 12.5, 11.5, 3.3, -7.75);
    for (const u of [6, 10, 14, 18]) { B(white, 1.7, 1.5, 0.14, u, 4.6, -1.45); B(lit(), 1.4, 1.2, 0.06, u, 4.6, -1.38); }
    for (const u of [8, 15]) { B(white, 1.7, 1.5, 0.14, u, 1.9, -1.45); B(lit(), 1.4, 1.2, 0.06, u, 1.9, -1.38); }
    const rise = 3.5, ang = Math.atan2(rise, 6.25), L = Math.hypot(6.25, rise) + 0.9;
    for (const sgn of [1, -1]) {                                   // the two roof slopes (front slope faces the trail)
      const m = box(G, roof, L, 0.2, 16.8, gx(-7.75) - sgn * 3.15, y0 + 6.6 + rise / 2 + 0.1, gz(11.5), 0, sgn * ang);
    }
    const gab = new THREE.Shape(); gab.moveTo(-6.25, 0); gab.lineTo(6.25, 0); gab.lineTo(0, rise); gab.closePath();
    for (const u of [3.4, 19.6]) { const gm = finish(new THREE.Mesh(paint(new THREE.ExtrudeGeometry(gab, { depth: 0.3, bevelEnabled: false })), brick)); gm.position.set(gx(-7.75), y0 + 6.6, gz(u) - 0.15); G.add(gm); }
    B(brick, 1.1, 3.4, 1.1, 16.5, 9.2, -9.5);                      // chimney
    // dark board-and-batten check-in wing, two storeys, with the lit CHECK-IN sign and green awning
    B(wood, 7.5, 6.2, 8, -0.25, 3.1, -2);
    B(white, 3.8, 1.6, 0.14, -0.2, 4.5, 2.04); B(lit(), 3.4, 1.3, 0.06, -0.2, 4.5, 2.12);
    const shield = label(['HAMPTON', 'ALL-AMERICAN', 'CITY'], 0.95, 1.25, '#233a6a', '#f1ecdd'); shield.position.set(gx(2.12), y0 + 3.4, gz(-0.2)); shield.rotation.y = -Math.PI / 2; G.add(shield);
    B(tinted(c.M.plank, 0x6e8782), 1.9, 2.7, 0.14, -2.7, 1.55, 2.04); B(tinted(c.M.plank, 0x6e8782), 1.5, 2.7, 0.14, 2.6, 1.55, 2.04);
    B(dark, 2.2, 2.5, 0.16, -0.2, 1.4, 2.04); B(lit(), 1.9, 2.2, 0.06, -0.2, 1.35, 2.12);
    box(G, green, 2.5, 0.12, 6.6, gx(3.25), y0 + 3.45, gz(-0.15), 0, 0.17);                      // green metal awning
    const cin = label(['CHECK-IN'], 1.9, 0.5, '#d9b36a', '#3a2410'); cin.position.set(gx(2.2), y0 + 2.95, gz(2.4)); cin.rotation.y = -Math.PI / 2; G.add(cin);
    box(G, roof, 9.4, 0.18, 8.6, gx(-2.6) , y0 + 6.5, gz(-0.25), 0, 0.15);                     // shallow roof falling to the front
    // the deck, raised on posts, with a rail round the open sides, stairs, tables, umbrellas and patio heaters
    const dy = 1.25;
    B(deck, 14, 0.2, 13, -11.3, dy, -1.5);
    for (const u of [-17, -11, -5]) for (const v of [-7, -1.5, 4]) cyl(G, logs, 0.14, 0.16, dy, gx(v), y0 + dy / 2, gz(u), 8);
    const post = (u, v) => cyl(G, rail, 0.07, 0.07, 1.1, gx(v), y0 + dy + 0.6, gz(u), 6);
    for (let u = -18; u <= -4.5; u += 2.2) { post(u, 5); B(rail, 0.1, 0.08, 0.1, u, dy + 0.5, 5); }
    for (let v = -8; v <= 5; v += 2.2) post(-18.2, v);
    B(rail, 13.8, 0.09, 0.1, -11.3, dy + 1.15, 5); B(rail, 13.8, 0.07, 0.07, -11.3, dy + 0.7, 5); B(rail, 0.1, 0.09, 13.2, -18.2, dy + 1.15, -1.5); B(rail, 0.07, 0.07, 13.2, -18.2, dy + 0.7, -1.5);
    for (let k = 0; k < 5; k++) B(deck, 2.4, 0.14, 0.45, -8.5, dy - 0.17 - k * 0.24, 5.5 + k * 0.45);
    const table = (u, v, y) => { B(rail, 2.3, 0.08, 1.0, u, y + 0.8, v); for (const dz of [-0.75, 0.75]) B(rail, 2.3, 0.07, 0.3, u, y + 0.46, v + dz); for (const dx of [-0.8, 0.8]) B(rail, 0.1, 0.8, 1.7, u + dx, y + 0.4, v); };
    const umbrella = (u, v, y) => { cyl(G, dark, 0.04, 0.04, 2.3, gx(v), y0 + y + 1.15, gz(u), 6); cyl(G, plain(0xd8cdb4), 0.05, 1.7, 0.45, gx(v), y0 + y + 2.4, gz(u), 12); };
    const heater = (u, v, y) => { cyl(G, plain(0x8a8f94, 0.4), 0.05, 0.1, 2.3, gx(v), y0 + y + 1.15, gz(u), 6); cyl(G, plain(0x8a8f94, 0.4), 0.45, 0.25, 0.3, gx(v), y0 + y + 2.35, gz(u), 12); };
    table(-9, 0, dy); table(-14, 1, dy); table(-13, -4, dy); umbrella(-9, 0, dy); umbrella(-14, 1, dy); heater(-5.5, 3.5, dy); heater(-16.5, 3.5, dy); heater(-16.5, -6, dy);
    // the stage in the woods: wooden platform, steps, a tarp canopy on poles, speakers and a drum kit
    const su = -28, sv = -2, sy = 0.85;
    B(deck, 10, sy, 9, su, sy / 2, sv);
    for (let k = 0; k < 3; k++) B(deck, 4, 0.16, 0.45, su + 2, 0.17 + k * 0.22, sv + 4.9 + (2 - k) * 0.45);
    for (const du of [-4.6, 4.6]) for (const dv of [-4, 4]) cyl(G, dark, 0.05, 0.05, 3.4, gx(sv + dv), y0 + sy + 1.7, gz(su + du), 6);
    B(plain(0x35383c, 0.9), 11, 0.06, 9.6, su, sy + 3.5, sv - 0.4, 0.1);
    for (const du of [-3.9, 3.9]) B(dark, 0.9, 1.4, 0.7, su + du, sy + 0.7, sv + 3.4);
    cyl(G, plain(0x2a2a2e), 0.4, 0.4, 0.6, gx(sv - 1.5), y0 + sy + 0.5, gz(su - 0.8), 12); cyl(G, plain(0x2a2a2e), 0.3, 0.3, 0.3, gx(sv - 1.2), y0 + sy + 1.0, gz(su + 0.2), 12);
    B(dark, 0.06, 1.5, 0.06, su + 2.5, sy + 0.75, sv + 2.4); B(dark, 1.2, 0.8, 0.8, su - 3, sy + 0.4, sv - 2);
    // seating on stumps and long split logs; stone-edged paths
    const stump = (u, v) => cyl(G, tinted(c.M.bark, 0xe2d2b4), 0.34, 0.37, 0.45 + R() * 0.12, gx(v), y0 + 0.25, gz(u), 10);
    for (let i = 0; i < 14; i++) stump(-24 + (i % 7) * 2.1 + R() * 0.5, 9 + Math.floor(i / 7) * 3.6 + R() * 0.6);
    for (const [u, v] of [[-22, 6.5], [-17, 7.5], [-24, 14.5]]) { B(rail, 5, 0.22, 0.5, u, 0.5, v); for (const dx of [-2, 2]) B(rail, 0.18, 0.4, 0.4, u + dx, 0.2, v); }
    for (let i = 0; i < 36; i++) {
      const onPath = i < 20, u = onPath ? (i % 2 ? 3.6 : -1.7) : -26 + (i - 20) * 2.6, v = onPath ? 4 + Math.floor(i / 2) * 2.4 + R() : 8 + R() * 2, s = 0.28 + R() * 0.32;
      crag(G, c.rock, s * 1.4, s, s * 1.2, gx(v), y0 + s * 0.4, gz(u), i * 5.3, 0.3, R() * 6);
    }
    table(2.5, 10, 0); table(-3, 16, 0);
    // split-rail fence beside the path, the lawn beyond it, an upturned canoe and lawn chairs
    for (let v = 3; v <= 27; v += 2.4) { cyl(G, logs, 0.1, 0.12, 1.35, gx(v), y0 + 0.65, gz(6.5), 7); B(rail, 0.12, 0.14, 2.45, 6.5, 0.45, v + 1.2); B(rail, 0.12, 0.14, 2.45, 6.5, 0.95, v + 1.2); }
    const cano = new THREE.Mesh(paint(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)), plain(0x9aa3a8, 0.3)); cano.scale.set(0.55, 0.5, 2.7); cano.position.set(gx(9), y0 + 0.05, gz(15)); cano.rotation.y = 0.15; cano.castShadow = true; G.add(cano);
    const cano2 = new THREE.Mesh(paint(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)), plain(0x2f6e6a, 0.4)); cano2.scale.set(0.55, 0.5, 2.5); cano2.position.set(gx(7), y0 + 0.05, gz(22)); cano2.castShadow = true; G.add(cano2);
    for (const [u, v] of [[-5, 4.5], [-6.6, 4.2], [11, 12]]) { B(plain(0x2a3550, 0.9), 0.7, 0.08, 0.9, u, 0.4, v, 0.0); B(plain(0x2a3550, 0.9), 0.7, 0.9, 0.08, u, 0.8, v - 0.45); }
    // a signpost at the trail
    for (const face of [1, -1]) {
      const sg = label(['BOOTS OFF', 'HOSTEL', 'Hampton, TN  ·  this way →'], 1.5, 0.95, '#4b321d', '#f0e2bd'); sg.position.set(3.2, y0 + 1.7, cz - 4 + face * 0.06); sg.rotation.y = face > 0 ? 0 : Math.PI; G.add(sg);
    }
    cyl(G, logs, 0.07, 0.08, 2.0, 3.2, y0 + 1.0, cz - 4, 7);
    // string lights glow after dark
    for (const [u, v] of [[-10, 5.1], [-14, 5.1], [-6, 5.1], [-18, 0]]) { const gl = lit(); gl.color.set(0xffe9b0); box(G, gl, 0.14, 0.14, 0.14, gx(v), y0 + dy + 2.3, gz(u)); }
    // people on the deck, around the stage and on the stumps
    const crowd = [], todo = [];
    const want = [[-8, 0, dy, -24, 2], [-13, 2, dy, -28, 0], [-14.5, -3, dy, -9, 0], [-6.5, 1, dy, -10, 2], [-28, 1, sy, -28, 10], [-30, 0, sy, -30, 10], [-26, -1, sy, -26, 10], [-22.5, 9.6, 0, -28, -2], [-18.2, 10.4, 0, -28, -2], [-24.3, 13, 0, -28, -2], [-13, 7.5, 0, -28, -2], [2.5, 12, 0, -3, 3]];
    want.forEach((w, i) => todo.push({ id: 80 + i, u: w[0], v: w[1], y: w[2], tu: w[3], tv: w[4], ph: R() * 6.28 }));
    let last = 0, nextPerson = 0;
    c.ticks.push((t) => {
      const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
      if (todo.length && ++nextPerson % 12 === 0) {
        const q = todo.shift();
        try {
          const p = hiker(q.id); G.updateMatrixWorld(true);
          const a = G.localToWorld(new THREE.Vector3(gx(q.v), y0 + q.y, gz(q.u))), b = G.localToWorld(new THREE.Vector3(gx(q.tv), y0 + q.y, gz(q.tu)));
          p.group.position.copy(a); p.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); G.parent?.add(p.group); crowd.push({ p, ph: q.ph });
        } catch (e) { console.warn('hostel hiker', e); }
      }
      for (const o of crowd) o.p.update(dt, { speed: 0, talk: Math.sin(t * 0.7 + o.ph) > 0.4 });
    });
    c.cleanup.push(() => { for (const o of crowd) o.p.group.removeFromParent(); });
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
    const stone = tinted(c.M.rock, 0xffffff, 0.85);
    stone.color.setRGB(1.6, 1.55, 1.45); stone.emissive.set(0x35322c);
    const zc = 5, y0 = c.h(2.5, zc);
    c.carve(4.2, zc, 17, 17);                                 // the valley falls away beneath it
    // cliff body, bed upon bed, then the thin lip that reaches far out over the drop
    let y = y0 - 17, i = 0;
    while (y < y0 - 2.4) {
      const h = 1.3 + c.R() * 1.6, reach = 8.6 + (y - y0 + 17) * 0.12 + c.R() * 0.8, w = 7.5 + c.R() * 1.5;
      block(c.G, stone, reach - 2.5, h * 1.08, w, (reach + 2.5) / 2, y + h / 2, zc + (c.R() - 0.5), ++i * 3.1);
      y += h;
    }
    block(c.G, stone, 8.8, 1.1, 6.6, 7.0, y0 - 1.75, zc, 41);
    block(c.G, stone, 11.6, 0.75, 5.8, 8.6, y0 - 0.85, zc + 0.1, 57);
    block(c.G, stone, 14.6, 0.55, 5.0, 10.0, y0 - 0.2, zc - 0.1, 73);
    block(c.G, stone, 4.0, 0.8, 7.4, 4.4, y0 + 0.15, zc + 0.4, 91);
    for (const [x, z, h] of [[3.6, zc + 3.4, 3.4], [4.8, zc + 4.6, 2.6], [3.2, zc + 6.5, 4.1], [6, zc + 4.2, 1.7]]) pine(c.G, c.M, x, c.h(x, z) > y0 - 2 ? c.h(x, z) : y0, z, h, c.R);
    for (let k = 0; k < 9; k++) {                               // laurel rooted in the cracks of the face
      const x = 3.4 + c.R() * 5, yy = y0 + 0.35 - c.R() * 2.4, z = zc - 4.3 - c.R() * 0.8;
      foliage(c.G, k % 3 ? c.M.pinklaurel : c.M.rhodo, x, yy, z, 0.55, 0.4, 10, 0.8, c.R);
    }
    c.clear(8, zc - 9, 8); c.clear(12, zc, 9);
  },
  pinnacle(c) {
    const stone = tinted(c.M.rock, 0xffffff, 0.9);
    stone.color.setRGB(1.3, 1.3, 1.32); stone.emissive.set(0x222224);
    const y0 = c.h(2.2, 4);
    c.carve(5.5, 6, 45, 34);
    // shelves of broken quartzite stacked at the lip
    for (let z = -8; z <= 20; z += 2.3) {
      const rows = 3 + Math.round(noise2(z * 0.23, 3) * 3);
      for (let r = 0; r < rows; r++) {
        const w = 1.9 + c.R() * 1.6, x = 3.6 + (rows - r) * 0.38 + c.R() * 0.9;
        block(c.G, stone, w, 0.42 + c.R() * 0.22, 1.7 + c.R() * 1.2, x, y0 - 2.05 + r * 0.42 + c.R() * 0.14, z + (c.R() - 0.5), z * 3 + r, (c.R() - 0.5) * 0.5, (c.R() - 0.5) * 0.14);
      }
      for (let k = 0; k < 3; k++) block(c.G, stone, 2.4, 1.8 + c.R(), 2.6, 5.6 + c.R() * 1.2, y0 - 4 - k * 2.3, z + c.R(), z * 7 + k);
    }
    for (let k = 0; k < 10; k++) { const x = 2.2 + c.R() * 2.4, z = -6 + c.R() * 22; foliage(c.G, c.M.drygrass, x, c.h(x, z) + 0.18, z, 0.18, 0.05, 4, 0.38, c.R); }
    const bird = new THREE.Group(), dark = plain(0x17130f);
    for (const s of [-1, 1]) box(bird, dark, 1.1, 0.05, 0.34, s * 0.55, 0.06 * 1, 0, 0, s * 0.18);
    box(bird, dark, 0.18, 0.14, 0.7, 0, 0, 0);
    c.G.add(bird);
    c.ticks.push((t) => { const a = t * 0.22; bird.position.set(26 + Math.cos(a) * 11, y0 + 7 + Math.sin(a * 2) * 1.2, 16 + Math.sin(a) * 11); bird.rotation.set(0, -a, 0.22); });
    c.clear(15, -8, 11); c.clear(15, 8, 12); c.clear(15, 24, 11); c.clear(44, 8, 30); c.clear(42, -28, 22); c.clear(42, 44, 22);
  },
  killington(c) {
    const stone = tinted(c.M.rock, 0xffffff, 0.92);
    stone.color.setRGB(1.3, 1.27, 1.16);
    for (let i = 0; i < 34; i++) {                              // broad jointed slabs breaking the surface
      const s = c.R() < 0.5 ? -1 : 1, x = s * (2.4 + c.R() * c.R() * 10), z = -18 + c.R() * 36, w = 1.4 + c.R() * 2.6;
      block(c.G, stone, w, 0.34, w * (0.6 + c.R() * 0.6), x, c.h(x, z) + 0.02 + c.R() * 0.08, z, i * 2.3, c.R() * 3, (c.R() - 0.5) * 0.16);
    }
    c.clear(10, 2, 9); c.clear(14, 16, 12);
  },
  moosilauke(c) {
    const dark = tinted(c.M.rock, 0x8a817a), snow = plain(0xe8eef8, 0.6);
    snow.emissive.set(0x1a2230);
    // the great cairn, rimed on the windward side
    for (let i = 0; i < 90; i++) {
      const k = c.R(), a = c.R() * 6.283, rad = (1 - k) * 1.9 * Math.sqrt(c.R()) , x = 3.4 + Math.cos(a) * rad, z = 7 + Math.sin(a) * rad, s = 0.22 + c.R() * 0.25;
      crag(c.G, dark, s * 1.5, s * 0.6, s, x, c.h(3.4, 7) + k * 1.7 + 0.1, z, i, 0.4, c.R() * 6, (c.R() - 0.5) * 0.4);
      if (i % 5 === 0) crag(c.G, snow, s, s * 0.22, s * 0.7, x, c.h(3.4, 7) + k * 1.7 + 0.1 + s * 0.5, z, i + 200, 0.3, c.R() * 6);
    }
    for (let off = -14; off < 26; off += 1.1) for (const lat of [-1.25, 1.25]) {    // stones edging the tread
      if (c.R() < 0.3) continue;
      const [x, z] = c.trail(off + c.R() * 0.5, lat + (c.R() - 0.5) * 0.7), s = 0.07 + c.R() * c.R() * 0.22;
      crag(c.G, dark, s * 1.2, s * 0.8, s, x, c.h(x, z) + s * 0.25, z, off * 5 + lat, 0.45, c.R() * 6);
    }
    // the leaning orange sign, crusted with rime
    const sign = new THREE.Group(); const sy = c.h(-2.3, 4); sign.position.set(-2.3, sy, 4); sign.rotation.z = -0.22; c.G.add(sign);
    box(sign, c.M.bark, 0.14, 2.3, 0.12, 0, 0.9, 0.06);
    const p = label(['YOU ARE ON', 'CARRIAGE ROAD', '← SOUTH &', 'TO RAVINE LODGE'], 1.15, 0.82, '#c8621c', '#1c120a');
    p.position.set(0, 1.95, -0.01); p.rotation.y = Math.PI; sign.add(p);
    box(sign, c.M.plank, 1.2, 0.86, 0.06, 0, 1.95, 0.04);
    for (let i = 0; i < 12; i++) crag(sign, snow, 0.09 + c.R() * 0.1, 0.05, 0.07, 0.56 + c.R() * 0.12, 1.6 + i * 0.065, 0.02, i, 0.4);
    crag(c.G, dark, 0.45, 0.4, 0.4, -2.4, sy + 0.1, 4.1, 5, 0.4);
  },
  baldpate(c) {
    const pale = tinted(c.M.rock, 0xffffff, 0.85);
    pale.color.setRGB(1.4, 1.4, 1.38);
    const cx = 2.5, cz = 4, grey = tinted(c.M.rock, 0xa6a8a6);      // the low, flat summit cairn
    for (let i = 0; i < 90; i++) {
      const k = c.R() * c.R(), a = c.R() * 6.283, rad = (1 - k) * 1.6 * Math.sqrt(c.R()), x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, s = 0.2 + c.R() * 0.2;
      crag(c.G, i % 3 ? grey : pale, s * 1.4, s * 0.45, s, x, c.h(cx, cz) + k * 0.95 + 0.09, z, i * 1.7, 0.3, c.R() * 6, (c.R() - 0.5) * 0.2);
    }
    for (let i = 0; i < 16; i++) { const x = (c.R() < 0.5 ? -1 : 1) * (2.6 + c.R() * 9), z = -14 + c.R() * 28, w = 2 + c.R() * 3; block(c.G, pale, w, 0.26, w * 0.7, x, c.h(x, z), z, i * 4.1, c.R() * 3, (c.R() - 0.5) * 0.12); }
    // the wooden ladder up a rock step beside the dome
    const lx = -3.4, lz = 12, y = c.h(lx, lz);
    block(c.G, pale, 3.4, 2.4, 2.6, lx - 0.2, y + 0.6, lz + 2.1, 88, 0.1);
    const lad = new THREE.Group(); lad.position.set(lx, y, lz); lad.rotation.x = 0.55; c.G.add(lad);
    for (const s of [-0.34, 0.34]) box(lad, c.M.plank, 0.1, 2.7, 0.12, s, 1.3, 0);
    for (let i = 0; i < 8; i++) box(lad, c.M.plank, 0.76, 0.08, 0.1, 0, 0.25 + i * 0.32, -0.02);
    c.clear(8, 4, 10); c.clear(0, 6, 7);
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
  fontana(c) {
    // the AT crosses the top of Fontana Dam: a 480 m concrete deck 146 m above the gorge, white rails, the lake on one side
    const conc = plain(0xb8b4aa, 0.92), dark = plain(0x8d8a82, 0.95), rail = plain(0xf1f1ee, 0.5), road = plain(0x6e6e6c, 0.95);
    conc.emissive.set(0x181714);
    const N = 40, pts = [];
    for (let k = 0; k <= N; k++) {
      const off = -200 + k * 10, y = D.pathPos(Math.min(Math.max(c.s + off, 0), D.TOTAL_M), {}).y, A = c.trail(off, -4.2), B = c.trail(off, 4.2);
      const lake = A[0] < B[0] ? A : B, down = A[0] < B[0] ? B : A, mid = c.trail(off, 0);
      pts.push({ y, lake, down, mid });
    }
    const strip = (mat, rows) => {     // rows: [[x,y,z],[x,y,z]] pairs joined into a ribbon
      const pos = [], idx = [];
      rows.forEach((r) => { pos.push(...r[0], ...r[1]); });
      for (let i = 0; i < rows.length - 1; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const uv = []; rows.forEach((r, i) => uv.push(0, i * 0.6, 1, i * 0.6)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals(); paint(g);
      const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; c.G.add(m);
    };
    const H = 146, top = (q, e, dy = 0) => [q[e][0], q.y + dy, q[e][1]];
    strip(road, pts.map((q) => [top(q, 'lake', -0.02), top(q, 'down', -0.02)]));                         // the roadway the trail shares
    strip(conc, pts.map((q) => [[q.down[0], q.y - 0.1, q.down[1]], [q.down[0] + H * 0.62, q.y - H, q.down[1]]]));   // the long downstream face
    strip(dark, pts.map((q) => [[q.lake[0], q.y - 0.1, q.lake[1]], [q.lake[0] - 2, q.y - 38, q.lake[1]]]));            // the lake face, mostly under water
    strip(conc, pts.map((q) => [[q.down[0], q.y - 0.1, q.down[1]], [q.down[0], q.y + 0.95, q.down[1]]]));           // parapets
    strip(conc, pts.map((q) => [[q.lake[0], q.y - 0.1, q.lake[1]], [q.lake[0], q.y + 0.95, q.lake[1]]]));
    for (let k = 0; k <= N; k++) {                                                                      // white handrails and posts
      const q = pts[k], nx = pts[Math.min(N, k + 1)];
      for (const e of ['lake', 'down']) {
        const dx = nx[e][0] - q[e][0], dz = nx[e][1] - q[e][1], l = Math.hypot(dx, dz);
        if (k < N && l > 0.1) box(c.G, rail, 0.09, 0.09, l + 0.05, (q[e][0] + nx[e][0]) / 2, (q.y + nx.y) / 2 + 1.35, (q[e][1] + nx[e][1]) / 2, Math.atan2(dx, dz), 0, -Math.atan2(nx.y - q.y, l));
        if (k % 1 === 0) box(c.G, rail, 0.1, 0.45, 0.1, q[e][0], q.y + 1.15, q[e][1]);
      }
    }
    // signs at the south end, as hikers meet them
    const at = pts[4], sx = at.lake[0] + 0.4 * (at.lake[0] < at.down[0] ? -1 : -1), sz = at.lake[1];
    const blue = label(['← Visitors', 'Center'], 1.7, 0.85, '#1b4a9a', '#ffffff'), brown = label(['National Park', 'Backcountry Permits', '↑ Appalachian Trail'], 1.7, 1.05, '#5a3418', '#ffffff');
    blue.position.set(sx - 0.7, at.y + 2.9, sz); brown.position.set(sx - 0.7, at.y + 1.55, sz); blue.rotation.y = brown.rotation.y = Math.PI / 2;
    for (const [px, h] of [[sx - 0.7, 2.6]]) box(c.G, dark, 0.07, h, 0.07, px, at.y + h / 2 - 0.2, sz + 0.7);
    const blaze = label(['A'], 0.6, 0.6, '#16b7ae', '#ffffff'); blaze.position.set(at.lake[0] - 0.2, at.y + 1.6, at.lake[1] + 6); blaze.rotation.y = Math.PI / 2; c.G.add(blaze, blue, brown);
    box(c.G, dark, 0.05, 1.9, 0.05, at.lake[0] - 0.2, at.y + 0.8, at.lake[1] + 6);
    for (let k = 0; k <= N; k += 6) { const q = pts[k]; c.clear(q.mid[0], q.mid[1], 14); }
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
    const pink = tinted(c.M.rock, 0xc2b2ac), grey = tinted(c.M.rock, 0xaaa8a4), lichen = tinted(c.M.rock, 0x9a9c90), wood = plain(0x8b857c, 0.95);
    const stoneAt = (...a) => { const m = crag(c.G, ...a), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.5, uv.getY(i) * 3.5); };
    const Z = 11.7, y = c.h(0, Z), lean = Math.atan(0.7 / 2), back = -Math.atan(0.45 / 2);
    c.clear(0, Z, 3.2); c.clear(0, Z - 3, 2.6); c.clear(0, Z - 5.5, 2);
    for (const x of [-0.66, 0.66]) {                             // A-frame: splayed front legs, short rear braces
      box(c.G, wood, 0.16, 2.3, 0.14, x * 1.13, y + 0.95, Z - 0.35, 0, x * 0.2, lean);
      box(c.G, wood, 0.13, 2.15, 0.11, x, y + 0.95, Z + 0.23, 0, x * 0.05, back);
      box(c.G, wood, 0.17, 0.12, 0.15, x * 0.96, y + 2.07, Z + 0.02);
    }
    const panel = new THREE.Group(); panel.position.set(0, y + 1.53, Z - 0.22); panel.rotation.x = lean; c.G.add(panel);
    box(panel, wood, 1.6, 0.86, 0.09, 0, 0, 0);
    const face = summitSign(1.52, 0.8); face.position.z = -0.05; face.rotation.y = Math.PI; panel.add(face);
    for (let i = 0; i < 90; i++) {                               // the pile the legs are braced in
      const a = c.R() * 6.283, r = Math.sqrt(c.R()) * 2.1, x = Math.cos(a) * r * 1.2, z = Z + Math.sin(a) * r * 0.8, s = 0.14 + c.R() * 0.24;
      const lift = Math.max(0, 1 - r / 1.3) * 0.38 * c.R();
      stoneAt(c.R() < 0.55 ? pink : c.R() < 0.75 ? grey : lichen, s * 1.3, s * 0.65, s, x, c.h(x, z) + s * 0.25 + lift, z, i, 0.3, c.R() * 6, (c.R() - 0.5) * 0.5);
    }
    for (const [x, z, sx, sy] of [[-3.1, 12.6, 1.2, 0.75], [-2.4, 10.9, 0.7, 0.5], [3.3, 14, 1.1, 0.65], [2.6, 10.2, 0.6, 0.35]]) stoneAt(lichen, sx, sy, sx * 0.85, x, c.h(x, z) + sy * 0.45, z, x * 7, 0.34, x, 0.18);
    for (let i = 0; i < 90; i++) {
      const x = (c.R() < 0.5 ? -1 : 1) * (1.6 + c.R() * 11), z = -4 + c.R() * 24, s = 0.16 + c.R() * c.R() * 0.6;
      stoneAt(c.R() < 0.6 ? pink : grey, s * 1.2, s * 0.55, s, x, c.h(x, z) + s * 0.18, z, i + 90, 0.35, c.R() * 6);
    }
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
    G, s, M: W.M, rock: W.M.rock, ticks: [], R: rng(Math.round(site.m * 7) + 99), animals: [], glows: [],
    h: (x, z) => groundH(...toWorld(x, z)),
    // a point beside the real tread, `off` metres further up the trail
    trail: (off, lat) => {
      const q = D.pathPos(s + off, {}), r = D.pathPos(s + off + 3, {}), l = Math.hypot(r.x - q.x, r.z - q.z) || 1;
      const wx = q.x - (r.z - q.z) / l * lat - p.x, wz = q.z + (r.x - q.x) / l * lat - p.z;
      return [(wx * fz - wz * fx) * side, wx * fx + wz * fz];
    },
    // cut the ground away beyond local x0, to `depth` metres, for `half` metres either side of zc
    carve: (x0, zc, half, depth) => {
      const carve = (wx, wz) => {
        const dx = wx - p.x, dz = wz - p.z, x = (dx * fz - dz * fx) * side, z = dx * fx + dz * fz;
        if (x < x0 || x > 140 || Math.abs(z - zc) > half + 8) return 0;
        return depth * smooth(x0, x0 + 3.5, x) * (1 - smooth(80, 140, x)) * (1 - smooth(half - 6, half + 8, Math.abs(z - zc)));
      };
      const pad = { x: p.x, z: p.z, y: 0, r: -999, carve }; pads.push(pad); mine.push(pad);
    },
    cleanup: [],
    flat: (x, z, r, y) => { const [wx, wz] = toWorld(x, z); const pad = { x: wx, z: wz, y, r }; pads.push(pad); mine.push(pad); return y; },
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
      for (const f of ctx.ticks) f(t);
    },
    dispose() {
      for (const f of ctx.cleanup) { try { f(); } catch (e) {} }
      scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const q of mine) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
      if (mine.length) W.reset();                 // the ground shape changed back: rebuild the terrain so it matches groundH
    }
  };
}
