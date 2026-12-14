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
