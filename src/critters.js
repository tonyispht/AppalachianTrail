// People, animals and trail-side things you meet, built from simple shapes.
import * as THREE from 'three';
import { atmo } from './sky.js';

const mats = new Map();
const mat = (color, rough = 0.9) => { const k = color + ':' + rough; if (!mats.has(k)) mats.set(k, atmo(new THREE.MeshStandardMaterial({ color, roughness: rough }), 'flat')); return mats.get(k); };
function add(g, geo, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true; g.add(m);
  return m;
}
const ball = new THREE.SphereGeometry(1, 16, 12), tube = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 8), cube = new THREE.BoxGeometry(1, 1, 1);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const legGeo = cap(0.085, 0.62), torsoGeo = cap(0.19, 0.34), armGeo = cap(0.058, 0.5), rollGeo = cap(0.09, 0.3);

// every figure faces its own +z
export function hiker(coat, pack) {
  const g = new THREE.Group(), skin = 0xb98868, dark = 0x2c2a26;
  for (const s of [-1, 1]) {
    add(g, legGeo, 0x3b3a33, s * 0.11, 0.48, 0);
    add(g, cube, 0x4a3524, s * 0.11, 0.06, 0.05, 0.15, 0.12, 0.3);
    add(g, armGeo, coat, s * 0.27, 1.12, 0.02, 1, 1, 1, -0.12, 0, s * 0.14);
    add(g, ball, skin, s * 0.32, 0.8, 0.06, 0.055, 0.065, 0.055);
    add(g, tube, 0x9aa0a4, s * 0.38, 0.55, 0.16, 0.011, 1.1, 0.011, 0.2, 0, s * 0.06);   // trekking poles
  }
  add(g, torsoGeo, coat, 0, 1.17, 0, 1, 1, 0.8);
  add(g, ball, skin, 0, 1.63, 0, 0.125, 0.145, 0.13);
  add(g, ball, dark, 0, 1.69, -0.025, 0.135, 0.1, 0.135);
  add(g, tube, pack, 0, 1.75, 0.005, 0.135, 0.06, 0.135);                                   // cap
  add(g, cube, pack, 0, 1.73, 0.13, 0.15, 0.015, 0.11);
  for (const s of [-1, 1]) add(g, ball, 0x17130f, s * 0.045, 1.645, 0.118, 0.014, 0.014, 0.01);
  add(g, torsoGeo, pack, 0, 1.2, -0.24, 1.05, 1.05, 0.82);                                  // backpack
  add(g, rollGeo, 0x6d7f8c, 0, 1.56, -0.25, 1, 1, 1, 0, 0, Math.PI / 2);
  return g;
}
export function bear() {
  const g = new THREE.Group(), fur = 0x15120f, muzzle = 0x6b4c33;
  add(g, ball, fur, 0, 0.72, -0.05, 0.4, 0.42, 0.68);
  add(g, ball, fur, 0, 0.82, 0.32, 0.34, 0.36, 0.34);
  const head = new THREE.Group(); head.position.set(0, 0.9, 0.66); g.add(head);
  add(head, ball, fur, 0, 0, 0, 0.23, 0.22, 0.22);
  add(head, ball, muzzle, 0, -0.06, 0.2, 0.11, 0.1, 0.15);
  add(head, ball, 0x050404, 0, -0.04, 0.34, 0.035, 0.03, 0.025);
  for (const s of [-1, 1]) { add(head, ball, fur, s * 0.16, 0.19, -0.02, 0.075, 0.09, 0.045); add(head, ball, 0x3a2410, s * 0.09, 0.04, 0.19, 0.022, 0.022, 0.018); }
  for (const x of [-0.24, 0.24]) for (const z of [-0.45, 0.36]) add(g, tube, fur, x, 0.27, z, 0.12, 0.54, 0.13);
  g.userData.head = head;
  return g;
}
export function moose() {
  const g = new THREE.Group(), fur = 0x2e2118, leg = 0x57432f, horn = 0xb59a72;
  add(g, ball, fur, 0, 1.55, -0.1, 0.46, 0.55, 1.0);
  add(g, ball, fur, 0, 1.8, 0.45, 0.42, 0.55, 0.45);                                        // shoulder hump
  add(g, tube, fur, 0, 1.82, 0.93, 0.19, 0.62, 0.23, 1.0);
  const head = new THREE.Group(); head.position.set(0, 2.02, 1.27); g.add(head);
  add(head, ball, fur, 0, 0, 0.05, 0.19, 0.2, 0.26);
  add(head, tube, fur, 0, -0.14, 0.28, 0.14, 0.42, 0.16, 2.0);
  add(head, ball, leg, 0, -0.25, 0.45, 0.15, 0.13, 0.14);
  add(head, ball, fur, 0, -0.32, 0.02, 0.05, 0.19, 0.05);                                   // dewlap
  for (const s of [-1, 1]) {
    add(head, ball, fur, s * 0.17, 0.2, -0.1, 0.05, 0.14, 0.035, 0, 0, -s * 0.5);
    add(head, tube, horn, s * 0.24, 0.2, -0.02, 0.035, 0.3, 0.035, 0, 0, -s * 1.15);
    add(head, ball, horn, s * 0.56, 0.34, -0.03, 0.27, 0.045, 0.2, 0, 0, s * 0.45);
    for (let i = 0; i < 4; i++) add(head, cone, horn, s * (0.4 + i * 0.12), 0.45 + i * 0.045, -0.12 + i * 0.07, 0.03, 0.16, 0.03, 0, 0, -s * 0.35);
  }
  for (const x of [-0.27, 0.27]) for (const z of [-0.72, 0.52]) { add(g, tube, fur, x, 1.05, z, 0.11, 0.6, 0.13); add(g, tube, leg, x, 0.45, z, 0.07, 0.9, 0.07); }
  g.userData.head = head;
  return g;
}
export function cooler() {
  const g = new THREE.Group();
  add(g, cube, 0x1f5fa8, 0, 0.23, 0, 0.75, 0.42, 0.45);
  add(g, cube, 0xe9ecee, 0, 0.62, -0.25, 0.78, 0.42, 0.08, -0.25);                          // lid propped open
  for (let i = 0; i < 8; i++) add(g, tube, [0xc8332b, 0xe8a21c, 0x2f8a46, 0xd8d8d8][i % 4], -0.27 + (i % 4) * 0.18, 0.48, -0.08 + (i >> 2) * 0.17, 0.045, 0.13, 0.045);
  add(g, tube, 0x6b4a2a, -0.7, 0.45, 0, 0.035, 0.9, 0.035);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#7a2f17'; x.textAlign = 'center';
  x.font = 'bold 44px Georgia'; x.fillText('TRAIL', 128, 52); x.fillText('MAGIC', 128, 104);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), atmo(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }), 'sign'));
  sign.position.set(-0.7, 0.98, 0); g.add(sign);
  return g;
}
export function post(paint) {
  const g = new THREE.Group();
  add(g, tube, 0x5a4330, 0, 0.6, 0, 0.09, 1.2, 0.09);
  add(g, cube, paint, 0, 0.92, 0.093, 0.07, 0.2, 0.012);
  return g;
}

// a timber rattlesnake: coiled, head up, tail buzzing. Faces +z
export function snake() {
  const g = new THREE.Group(), body = 0x8a7446, dark = 0x2e2618, pts = [];
  for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 5, r = 0.3 - i / 90 * 0.17; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.045 + i / 90 * 0.13, Math.sin(a) * r)); }
  pts.push(new THREE.Vector3(0, 0.24, 0.02), new THREE.Vector3(0, 0.33, 0.1), new THREE.Vector3(0, 0.35, 0.2));
  const c = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(c, 160, 0.042, 8), m = new THREE.Mesh(tg, mat(body)); m.castShadow = m.receiveShadow = true; g.add(m);
  for (let i = 1; i < 30; i++) { const t = i / 32, p = c.getPointAt(t), q = c.getTangentAt(t); add(g, ball, dark, p.x, p.y + 0.012, p.z, 0.046, 0.036, 0.016, 0, Math.atan2(q.x, q.z), 0); }
  const head = new THREE.Group(); head.position.set(0, 0.355, 0.24); g.add(head); add(head, ball, body, 0, 0, 0, 0.052, 0.03, 0.07); for (const s of [-1, 1]) add(head, ball, 0x0a0806, s * 0.032, 0.014, 0.035, 0.009, 0.009, 0.009);
  const tail = new THREE.Group(); tail.position.set(0.33, 0.09, 0.02); g.add(tail); for (let i = 0; i < 5; i++) add(tail, ball, 0xc8b078, 0, i * 0.03, 0, 0.02 - i * 0.002, 0.018, 0.02 - i * 0.002); g.userData.head = head; g.userData.tail = tail; return g;
}
// flat leaves gathered into one mesh. leaf(base, heading, lift, length, width, colour)
function leaves() {
  const p = [], c = [], C = new THREE.Color();
  return { add(x, y, z, a, lift, l, w, col) { const dx = Math.cos(a) * Math.cos(lift), dz = Math.sin(a) * Math.cos(lift), dy = Math.sin(lift), sx = -Math.sin(a) * w, sz = Math.cos(a) * w, m = [x + dx * l * 0.5, y + dy * l * 0.55, z + dz * l * 0.5], t = [x + dx * l, y + dy * l * 0.86, z + dz * l], b = [x, y, z], L = [m[0] + sx, m[1] + w * 0.35, m[2] + sz], R = [m[0] - sx, m[1] + w * 0.35, m[2] - sz]; p.push(...b, ...m, ...L, ...m, ...t, ...L, ...b, ...R, ...m, ...m, ...R, ...t); C.set(col); for (let i = 0; i < 12; i++) { const k = i < 6 ? 1.12 : 0.88; c.push(C.r * k, C.g * k, C.b * k); } },
    mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, leafMat ||= atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 'flat')); m.castShadow = m.receiveShadow = true; return m; } };
}
let leafMat = null;
export const reedClump = () => { const L = leaves(); for (let i = 0; i < 9; i++) L.add(Math.sin(i * 2.4) * 0.09, 0, Math.cos(i * 2.4) * 0.09, i * 2.4, 1.3 + (i % 3) * 0.08, 0.9 + (i % 4) * 0.2, 0.018, [0x6f8a3c, 0x86984a, 0x5d7a34][i % 3]); return L.mesh(); };
// ramps (broad spring leaves) or a low blueberry patch
export function patch(food) {
  const g = new THREE.Group(), L = leaves(); let h = 77; const r = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  if (food === 'ramps') for (let i = 0; i < 48; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.15, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.8 + r() * 0.5; for (let j = 0; j < 3; j++) L.add(x, 0.01, z, a + j * 2.1 + r(), 0.85 + r() * 0.4, 0.27 * k, 0.042 * k, r() < 0.5 ? 0x4c8a34 : 0x62a040); add(g, tube, 0x9a4a5a, x, 0.03, z, 0.008, 0.07, 0.008); }
  else for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.1, x = Math.cos(a) * d, z = Math.sin(a) * d, H = 0.2 + r() * 0.2, tx = (r() - 0.5) * 0.18, tz = (r() - 0.5) * 0.18; add(g, tube, 0x5a4030, x + tx / 2, H / 2, z + tz / 2, 0.005, H, 0.005, tz, 0, -tx); for (let j = 0; j < 17; j++) { const t = 0.3 + r() * 0.75; L.add(x + tx * t + (r() - 0.5) * 0.13, H * t, z + tz * t + (r() - 0.5) * 0.13, r() * 6.28, r() * 0.7 - 0.1, 0.06 + r() * 0.03, 0.017, [0x3f6a34, 0x54803e, 0x6a8f48, 0x7a5a3a][r() < 0.06 ? 3 : Math.floor(r() * 3)]); } if (i % 5 < 3) for (let k = 0; k < 4; k++) add(g, ball, k % 3 ? 0x34406e : 0x4a5a94, x + tx + (r() - 0.5) * 0.09, H * (0.75 + r() * 0.3), z + tz + (r() - 0.5) * 0.09, 0.0125, 0.0125, 0.0125); }
  g.add(L.mesh()); return g;
}
// a big oak down across the trail (lies along x), with a crosscut saw in it
export function blowdown() {
  const g = new THREE.Group(); add(g, tube, 0x5a4a3a, 0, 0.42, 0, 0.4, 7, 0.4, 0, 0, Math.PI / 2 + 0.03); for (let i = 0; i < 7; i++) add(g, tube, 0x4e4032, 2 + i * 0.35, 0.8 + (i % 3) * 0.3, (i % 2 ? 1 : -1) * 0.5, 0.06, 1.6, 0.06, (i % 2 ? 1 : -1) * 0.9, 0, 0.6); for (const e of [-3.52, 3.52]) add(g, tube, 0xcaa878, e, 0.42 + e * -0.03, 0, 0.385, 0.03, 0.385, 0, 0, Math.PI / 2);
  add(g, cube, 0xb8bcc0, -0.9, 0.85, 0, 0.012, 0.16, 1.9); for (const z of [-0.95, 0.95]) add(g, tube, 0x8a5a34, -0.9, 0.98, z, 0.022, 0.3, 0.022); for (let i = 0; i < 9; i++) add(g, ball, 0xd8b988, -0.9 + Math.sin(i * 2) * 0.35, 0.03, Math.cos(i * 3) * 0.45, 0.16, 0.03, 0.14); return g;
}
