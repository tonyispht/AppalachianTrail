// A trail dog: Ada (a white shepherd) or one of the dogs you meet most often on the A.T.
// Built from simple shapes, with a trotting gait, and it follows you, sits when you stop and lies by the fire.
import * as THREE from 'three';
import { atmo } from './sky.js';

export const DOGS = {
  ada:    { name: 'Ada', desc: 'White shepherd', body: 0xf4f1ea, chest: 0xf7f5ef, legs: 0xf4f1ea, head: 0xf4f1ea, muzzle: 0xf4f1ea, ears: 0xf4f1ea, tail: 0xf4f1ea, nose: 0xc98a8a, collar: 0x1f9aa6, ear: 'erect', size: 1.0, snout: 1.0, fluff: 1.0 },
  lab:    { name: 'Copper', desc: 'Yellow Lab', body: 0xd9b46a, chest: 0xe2c284, legs: 0xd9b46a, head: 0xd9b46a, muzzle: 0xd9b46a, ears: 0xc89c50, tail: 0xd2ab5e, nose: 0x1a1512, collar: 0xc23b3b, ear: 'floppy', size: 1.0, snout: 0.9, fluff: 0.5 },
  collie: { name: 'Scout', desc: 'Border Collie', body: 0x1c1b1d, chest: 0xf3f0e8, legs: 0xf0ede4, head: 0x1c1b1d, muzzle: 0xf0ede4, ears: 0x1c1b1d, tail: 0x1c1b1d, nose: 0x111111, collar: 0xe0a21a, ear: 'semi', size: 0.9, snout: 0.9, fluff: 0.9 },
  husky:  { name: 'Juneau', desc: 'Siberian Husky', body: 0x7d8288, chest: 0xf2f2ee, legs: 0xf0f0ec, head: 0x7d8288, muzzle: 0xf2f2ee, ears: 0x6d7278, tail: 0x7d8288, nose: 0x1a1a1a, collar: 0x7a2fb0, ear: 'erect', size: 0.95, snout: 0.85, fluff: 1.1 },
  cloud:  { name: 'St Cloud', desc: 'Golden Retriever', body: 0xe0a94a, chest: 0xebbb62, legs: 0xdca24a, head: 0xe0a94a, muzzle: 0xe6b866, ears: 0xc98a30, tail: 0xd9a040, nose: 0x1a1512, collar: 0x1f9aa6, ear: 'floppy', size: 1.05, snout: 0.85, fluff: 0.9 },
  beagle: { name: 'Pickle', desc: 'Beagle', body: 0xb8864f, chest: 0xf1ece0, legs: 0xf1ece0, head: 0xb8864f, muzzle: 0xe9dcc4, ears: 0x6a4527, tail: 0xb8864f, nose: 0x1a1512, collar: 0x3b8a4a, ear: 'floppy', size: 0.68, snout: 0.8, fluff: 0.4 },
  // cats: smaller, built by buildCat(); 'he' picks the pronouns in messages
  george: { cat: true, he: true, name: 'Sir George', desc: 'Grey long-haired cat', body: 0x7b7c81, stripe: 0x55565c, soft: 0.45, chest: 0x86878c, legs: 0x7b7c81, paws: 0xf2efe8, muzzle: 0xd8d6d0, nose: 0xc98a8a, eye: 0xc9a227, collar: 0x16171a, fluff: 1.25, size: 1.0 },
  pumpkin: { cat: true, he: true, name: 'Pumpkin', desc: 'Ginger tabby cat', body: 0xd98a3c, stripe: 0xa85a20, soft: 0.6, chest: 0xf0c48a, legs: 0xd98a3c, paws: 0xf3e3c8, muzzle: 0xf3e3c8, nose: 0xd98a8a, eye: 0x9cb84a, collar: 0x1f6fb0, fluff: 0.9, size: 1.0 },
  midnight: { cat: true, name: 'Midnight', desc: 'Black cat', body: 0x232327, stripe: 0x1a1a1d, soft: 0.3, chest: 0x29292d, legs: 0x232327, paws: 0x252529, muzzle: 0x2c2c30, nose: 0x2a2224, eye: 0xd8b62a, collar: 0xc23b3b, fluff: 0.85, size: 0.95 }
};
export const isCat = (k) => !!DOGS[k]?.cat;
// words for messages about the companion
export function petWords(k) {
  const B = DOGS[k] || DOGS.ada, he = B.he;
  return { name: B.name, cat: !!B.cat, they: he ? 'he' : 'she', They: he ? 'He' : 'She', their: he ? 'his' : 'her', icon: B.cat ? '🐈' : '🐕', kind: B.cat ? 'pets' : 'dogs' };
}
export const dogName = (S) => (S?.dog && DOGS[S.dog.kind]?.name) || '';
// dogs are not allowed here: the Smokies, and Baxter State Park around Katahdin (trail miles)
export const NO_DOGS = [[166, 239, 'the Great Smoky Mountains National Park', 'Fontana Dam', 'Davenport Gap'], [2185, 2198, 'Baxter State Park', 'Abol Bridge', 'the summit']];
export const bannedAt = (mile) => NO_DOGS.find(([a, b]) => mile >= a && mile <= b) || null;

const mats = new Map();
const M = (c, rough = 0.9) => { const k = c + ':' + rough; if (!mats.has(k)) mats.set(k, atmo(new THREE.MeshStandardMaterial({ color: c, roughness: rough }))); return mats.get(k); };

const tabbies = new Map();
function tabby(c, st, alpha = 0.75, rough = 0.95) {                                                  // fur with darker tabby stripes running round the body
  const k = c + ':' + st + ':' + alpha; if (tabbies.has(k)) return tabbies.get(k);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d');
  const hx = (n) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = hx(c); g.fillRect(0, 0, 128, 64); g.fillStyle = hx(st); g.globalAlpha = alpha; g.filter = alpha < 0.6 ? 'blur(1.5px)' : 'none';
  for (let i = 0; i < 14; i++) { const x = i * 9.2 + (i % 3) * 2; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 64; y += 8) g.lineTo(x + Math.sin(y * 0.2 + i) * 2.5, y); g.lineTo(x + 3 + (i % 2) * 2, 64); for (let y = 64; y >= 0; y -= 8) g.lineTo(x + 3 + (i % 2) * 2 + Math.sin(y * 0.2 + i) * 2.5, y); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = atmo(new THREE.MeshStandardMaterial({ map: t, roughness: rough })); tabbies.set(k, m); return m;
}

export class Dog {
  constructor(scene, kind, groundH) {
    const B = DOGS[kind] || DOGS.ada;
    this.kind = kind; this.B = B; this.scene = scene; this.groundH = groundH;
    const root = this.root = new THREE.Group(), g = this.g = new THREE.Group(); root.add(g);
    const sc = B.size; g.scale.setScalar(sc);
    this.drop = 1;
    if (B.cat) { this.buildCat(B); this.root.userData.dog = this; this.init(); return; }
    const mesh = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const f = B.fluff;
    // torso: chest, back end and the barrel between them
    this.chest = mesh(new THREE.SphereGeometry(0.17, 14, 10), M(B.chest), 0, 0.52, 0.22); this.chest.scale.set(0.95 + f * 0.05, 1.12, 1.15);
    this.hind = mesh(new THREE.SphereGeometry(0.16, 14, 10), M(B.body), 0, 0.5, -0.27); this.hind.scale.set(0.92, 1.0, 1.15);
    const barrel = mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.5, 12), M(B.body), 0, 0.5, -0.02); barrel.rotation.x = Math.PI / 2; barrel.scale.set(1, 1, 0.92);
    mesh(new THREE.SphereGeometry(0.15, 12, 8), M(B.body), 0, 0.55, 0.05).scale.set(0.95, 0.9, 1.4);   // back, a little higher than the belly
    // neck and head
    const neck = mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.26, 10), M(B.head), 0, 0.68, 0.38); neck.rotation.x = -0.75;
    const head = this.head = new THREE.Group(); head.position.set(0, 0.8, 0.5); g.add(head);
    const skull = mesh(new THREE.SphereGeometry(0.1, 14, 10), M(B.head), 0, 0, 0, head); skull.scale.set(0.95, 0.92, 1.05);
    const sn = B.snout, snout = mesh(new THREE.BoxGeometry(0.075, 0.07, 0.15 * sn), M(B.muzzle), 0, -0.03, 0.12 + 0.02 * sn, head);
    mesh(new THREE.SphereGeometry(0.036, 10, 8), M(B.nose, 0.4), 0, -0.012, 0.19 + 0.045 * sn, head);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.014, 8, 6), M(0x1b1410, 0.2), s * 0.052, 0.025, 0.075, head);
    this.tongue = mesh(new THREE.BoxGeometry(0.03, 0.012, 0.06), M(0xd9706f, 0.5), 0, -0.075, 0.15 + 0.03 * sn, head); this.tongue.visible = false;
    this.ears = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.058, 0.07, -0.005); head.add(e);
      let m;
      if (B.ear === 'erect') { m = mesh(new THREE.ConeGeometry(0.052, 0.17, 4), M(B.ears), 0, 0.075, 0, e); e.rotation.z = -s * 0.18; e.rotation.x = 0.1; }
      else if (B.ear === 'semi') { m = mesh(new THREE.ConeGeometry(0.052, 0.14, 4), M(B.ears), 0, 0.05, 0, e); e.rotation.z = -s * 0.5; m.rotation.x = 0.7; }
      else { m = mesh(new THREE.BoxGeometry(0.02, 0.14, 0.075), M(B.ears), 0, -0.05, 0, e); e.rotation.z = s * 0.35; e.position.y = 0.03; e.position.x = s * 0.085; }
      this.ears.push(e);
    }
    // collar
    const collar = mesh(new THREE.TorusGeometry(0.085, 0.014, 6, 16), M(B.collar, 0.6), 0, 0.64, 0.33); collar.rotation.x = Math.PI / 2 - 0.75;
    // legs: [shoulder or hip pivot], upper and lower segments, paw
    this.legs = [];
    for (const [x, z, front] of [[-0.085, 0.24, 1], [0.085, 0.24, 1], [-0.085, -0.27, 0], [0.085, -0.27, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, 0.43, z); g.add(hip);
      const up = mesh(new THREE.BoxGeometry(0.07, 0.24, 0.085), M(front ? B.legs : B.body), 0, -0.1, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -0.21; hip.add(knee);
      const lo = mesh(new THREE.BoxGeometry(0.052, 0.22, 0.058), M(B.legs), 0, -0.1, 0, knee);
      mesh(new THREE.SphereGeometry(0.04, 8, 6), M(B.legs), 0, -0.21, 0.015, knee).scale.set(0.9, 0.6, 1.3);
      this.legs.push({ hip, knee, front: !!front, side: x < 0 ? 0 : 1 });
    }
    // tail
    const tail = this.tail = new THREE.Group(); tail.position.set(0, 0.57, -0.4); g.add(tail);
    const tl = B.fluff > 0.8 ? 0.34 : 0.28;
    const tm = mesh(new THREE.CapsuleGeometry(B.fluff > 0.8 ? 0.045 : 0.032, tl, 4, 8), M(B.tail), 0, -0.05, -0.1, tail); tm.rotation.x = -1.1;
    if (kind === 'beagle') mesh(new THREE.SphereGeometry(0.04, 8, 6), M(0xf6f3ea), 0, 0.09, -0.2, tail);
    this.root.userData.dog = this;
    this.init();
  }
  init() {
    // state
    this.x = 0; this.z = 0; this.yaw = 0; this.speed = 0; this.phase = 0; this.idle = 0; this.state = 'follow'; this.t = Math.random() * 10; this.wag = 0; this.placed = false; this.pitch = 0; this.hold = 0;
    this.root.visible = false; this.scene.add(this.root);
  }
  // a cat about a third the height of a shepherd: round head, small ears, long tail held up, white paws
  buildCat(B) {
    const g0 = this.g, f = B.fluff, fur = tabby(B.body, B.stripe, B.soft ?? 0.75), M2 = (c, r) => M(c, r);
    const g = new THREE.Group(); g.position.y = -0.04; g0.add(g);                    // the body sits low on short legs
    const mesh = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    this.drop = 0.42;
    this.chest = mesh(new THREE.SphereGeometry(0.075, 14, 10), M2(B.chest), 0, 0.245, 0.1); this.chest.scale.set(1.0 * f, 1.08, 1.15);
    this.hind = mesh(new THREE.SphereGeometry(0.082, 14, 10), fur, 0, 0.25, -0.12); this.hind.scale.set(0.98 * f, 1.0, 1.15);
    const barrel = mesh(new THREE.CylinderGeometry(0.07, 0.074, 0.24, 14), fur, 0, 0.245, -0.01); barrel.rotation.x = Math.PI / 2; barrel.scale.set(f, 1, f * 0.95);
    mesh(new THREE.SphereGeometry(0.072, 12, 8), fur, 0, 0.27, 0.0).scale.set(0.95 * f, 0.82, 1.55);
    const neck = mesh(new THREE.SphereGeometry(0.06, 12, 10), fur, 0, 0.3, 0.155); neck.scale.set(0.95 * f, 1.25, 0.95 * f); neck.rotation.x = -0.75;
    mesh(new THREE.SphereGeometry(0.055, 12, 8), M2(B.chest), 0, 0.27, 0.16).scale.set(f, 1.05, 0.9);   // ruff under the chin
    const head = this.head = new THREE.Group(); head.position.set(0, 0.35, 0.2); g.add(head);
    const skull = mesh(new THREE.SphereGeometry(0.056, 16, 12), fur, 0, 0, 0, head); skull.scale.set(1.08, 0.95, 0.95);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.032, 10, 8), M2(B.chest), s * 0.03, -0.018, 0.02, head).scale.set(f, 0.85, 0.9);   // cheek ruffs
    mesh(new THREE.SphereGeometry(0.022, 10, 8), M2(B.muzzle), 0, -0.022, 0.044, head).scale.set(1.25, 0.8, 0.9);
    mesh(new THREE.SphereGeometry(0.0085, 8, 6), M2(B.nose, 0.4), 0, -0.006, 0.06, head).scale.set(1.2, 0.8, 0.8);
    for (const s of [-1, 1]) {
      const eye = mesh(new THREE.SphereGeometry(0.0115, 10, 8), M2(B.eye, 0.2), s * 0.023, 0.01, 0.043, head); eye.scale.set(1, 0.9, 0.6);
      mesh(new THREE.BoxGeometry(0.004, 0.014, 0.004), M2(0x0b0b0b, 0.2), s * 0.023, 0.01, 0.05, head);
      for (const w of [-1, 0, 1]) { const wh = mesh(new THREE.BoxGeometry(0.075, 0.0012, 0.0012), M2(0xf4f2ec, 0.5), s * 0.05, -0.022 + w * 0.006, 0.05, head); wh.rotation.z = s * w * 0.12; wh.rotation.y = -s * 0.25; }
    }
    this.ears = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.032, 0.04, -0.008); head.add(e);
      mesh(new THREE.ConeGeometry(0.024, 0.052, 4), fur, 0, 0.022, 0, e).rotation.y = Math.PI / 4;
      mesh(new THREE.ConeGeometry(0.014, 0.036, 4), M2(0xd9a8a0, 0.8), 0, 0.017, 0.007, e).rotation.y = Math.PI / 4;
      e.rotation.z = -s * 0.32; e.rotation.x = -0.1; this.ears.push(e);
    }
    this.tongue = new THREE.Object3D(); this.tongue.visible = false;
    // collar and harness, with the leash clip
    const harnessM = M2(B.collar, 0.6);
    const collar = mesh(new THREE.TorusGeometry(0.06 * f, 0.006, 6, 18), harnessM, 0, 0.295, 0.15); collar.rotation.x = Math.PI / 2 - 0.75;
    mesh(new THREE.TorusGeometry(0.078 * f, 0.008, 6, 20), harnessM, 0, 0.247, 0.04);
    mesh(new THREE.BoxGeometry(0.012, 0.008, 0.14), harnessM, 0, 0.247 + 0.072 * 0.82 + 0.004, 0.09);
    mesh(new THREE.TorusGeometry(0.008, 0.002, 4, 8), M2(0xb0b0b0, 0.3), 0, 0.247 + 0.072 * 0.82 + 0.014, 0.05);
    this.legs = [];
    for (const [x, z, front] of [[-0.04, 0.1, 1], [0.04, 0.1, 1], [-0.045, -0.13, 0], [0.045, -0.13, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, 0.17, z); g0.add(hip);
      mesh(new THREE.CapsuleGeometry(front ? 0.022 : 0.034, front ? 0.05 : 0.04, 4, 8), front ? M2(B.legs) : fur, 0, front ? -0.035 : -0.03, front ? 0 : -0.008, hip).scale.set(f * 0.95, 1, front ? 1 : 1.3);
      const knee = new THREE.Group(); knee.position.y = -0.085; hip.add(knee);
      mesh(new THREE.SphereGeometry(0.018, 8, 6), M2(B.legs), 0, 0, 0, knee);
      mesh(new THREE.CapsuleGeometry(0.016, 0.055, 4, 8), M2(B.legs), 0, -0.04, 0, knee);
      mesh(new THREE.SphereGeometry(0.02, 8, 6), M2(B.paws), 0, -0.078, 0.008, knee).scale.set(1, 0.6, 1.3);
      this.legs.push({ hip, knee, front: !!front, side: x < 0 ? 0 : 1 });
    }
    // a long tail, carried up like a question mark, in three joints so it can curl and swish
    const tail = this.tail = new THREE.Group(); tail.position.set(0, 0.275, -0.19); g.add(tail);
    this.tailJ = []; let par = tail;
    for (let i = 0; i < 3; i++) {
      const j = new THREE.Group(); if (i) j.position.y = 0.085; par.add(j);
      const r = (0.018 - i * 0.002) * f;
      mesh(new THREE.CapsuleGeometry(r, 0.07, 4, 8), i === 2 ? M2(B.stripe) : fur, 0, 0.042, 0, j);
      this.tailJ.push(j); par = j;
    }
  }
  dispose() { this.scene.remove(this.root); }
  wagTail(s = 2) { this.wag = s; }
  // hiker: {x, z, hx, hz (heading unit vector), moving, speed}; anchor: a spot to settle at (the fire at a shelter)
  tick(dt, hiker, anchor, visible) {
    this.root.visible = visible;
    if (!visible) { this.placed = false; return; }
    this.t += dt;
    const rx = -hiker.hz, rz = hiker.hx;                                          // right of the way you are heading
    let tx, tz, want = 0;
    if (anchor) { tx = anchor.x; tz = anchor.z; }
    else {
      const ahead = Math.sin(this.t * 0.31) * 2.6 + Math.sin(this.t * 0.83) * 0.8;       // wanders up and down the trail
      const side = Math.sin(this.t * 0.47 + 1.3) * 1.1 + 0.6;
      tx = hiker.x + hiker.hx * (ahead - 0.2) + rx * side; tz = hiker.z + hiker.hz * (ahead - 0.2) + rz * side;
    }
    if (!this.placed) { this.x = hiker.x - hiker.hx * 2 + rx; this.z = hiker.z - hiker.hz * 2 + rz; this.placed = true; }
    let dx = tx - this.x, dz = tz - this.z, dist = Math.hypot(dx, dz);
    if (dist > 10 && !anchor) { this.x = tx - hiker.hx * 2; this.z = tz - hiker.hz * 2; dx = tx - this.x; dz = tz - this.z; dist = Math.hypot(dx, dz); }
    const moving = !anchor && hiker.moving;
    const stopDist = anchor ? 0.6 : moving ? 0.3 : 1.6;
    if (dist > stopDist) { want = Math.min(anchor ? 2.4 : 5.2, 0.8 + dist * (anchor ? 1.1 : 2.2) + (moving ? Math.min(hiker.speed, 3) : 0)); this.idle = 0; this.state = 'follow'; }
    else this.idle += dt;
    this.speed += (want - this.speed) * Math.min(1, dt * 5);
    if (this.speed > 0.05 && dist > 0.01) {
      this.x += (dx / dist) * this.speed * dt; this.z += (dz / dist) * this.speed * dt;
      const ty = Math.atan2(dx, dz); this.yaw += Math.atan2(Math.sin(ty - this.yaw), Math.cos(ty - this.yaw)) * Math.min(1, dt * 7);
    } else if (this.state !== 'lie') {                                           // stopped: face the hiker
      const ty = Math.atan2(hiker.x - this.x, hiker.z - this.z); this.yaw += Math.atan2(Math.sin(ty - this.yaw), Math.cos(ty - this.yaw)) * Math.min(1, dt * 2);
    }
    if (this.speed < 0.1) this.state = this.idle > (anchor ? 3 : 18) ? 'lie' : this.idle > (anchor ? 1.2 : 4) ? 'sit' : 'stand';
    this.root.position.set(this.x, this.groundH(this.x, this.z), this.z);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), yb = this.groundH(this.x - fx * 0.4, this.z - fz * 0.4), yf = this.groundH(this.x + fx * 0.4, this.z + fz * 0.4);
    this.pitch += (Math.atan2(yb - yf, 0.8) - this.pitch) * Math.min(1, dt * 8);
    this.root.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.animate(dt);
  }
  animate(dt) {
    const sp = this.speed, run = sp > 2.8, st = this.state, L = this.legs;
    this.phase += dt * Math.min(sp, 5.5) * (run ? 3.0 : 4.2);
    const amp = Math.min(0.75, 0.15 + sp * 0.2);
    for (const l of L) {
      const ph = this.phase + (run ? (l.front ? 0 : 0.9) + l.side * 0.3 : ((l.front ? 0 : Math.PI) + (l.side ? Math.PI : 0)));   // trot: diagonal pairs
      let h = sp > 0.15 ? Math.sin(ph) * amp : 0, k = sp > 0.15 ? Math.max(0, Math.cos(ph)) * amp * 1.2 : 0;
      if (st === 'sit' && !l.front) { h = -1.3; k = 1.9; }
      if (st === 'lie') { h = l.front ? -1.25 : -1.0; k = l.front ? 1.9 : 1.6; }
      l.hip.rotation.x += (h - l.hip.rotation.x) * Math.min(1, dt * 10); l.knee.rotation.x += (-k - l.knee.rotation.x) * Math.min(1, dt * 10);
    }
    // body: lower when sitting or lying, a little bob when trotting
    const tgtY = st === 'lie' ? -0.28 : st === 'sit' ? -0.16 : Math.abs(Math.sin(this.phase * 0.5)) * 0.012 * Math.min(1, sp);
    this.g.position.y += (tgtY * this.B.size * this.drop - this.g.position.y) * Math.min(1, dt * 6);
    this.g.rotation.x += ((st === 'sit' ? -0.38 : 0) - this.g.rotation.x) * Math.min(1, dt * 6);
    this.head.rotation.x = (st === 'lie' ? 0.1 : 0) + Math.sin(this.t * 0.9) * 0.05 + (sp > 0.3 ? Math.sin(this.phase) * 0.03 : 0) + (st === 'stand' && Math.sin(this.t * 0.37) > 0.85 ? 0.6 : 0);   // now and then, a sniff
    this.head.rotation.y = st === 'stand' || st === 'sit' ? Math.sin(this.t * 0.6) * 0.3 : 0;
    this.tongue.visible = sp > 1.8 || st === 'sit' || st === 'lie';
    this.tongue.scale.y = 1 + Math.sin(this.t * 14) * 0.3;
    this.wag = Math.max(0, this.wag - dt);
    if (this.B.cat) {
      this.g.rotation.x += ((st === 'sit' ? -0.55 : 0) - this.g.rotation.x) * Math.min(1, dt * 6);     // a cat sits upright
      if (st === 'sit') for (const l of L) if (l.front) { l.hip.rotation.x = 0.55; l.knee.rotation.x = 0; }
    }
    if (this.B.cat) {                                                               // tail up and swishing slowly; low and curled when lying
      const happy = this.wag > 0 ? 1 : 0, lie = st === 'lie' || st === 'sit';
      this.tail.rotation.x = lie ? -1.75 : -0.35 + Math.min(0.2, sp * 0.05);
      this.tail.rotation.y = Math.sin(this.t * (happy ? 3 : 1.3)) * (lie ? 0.5 : 0.18);
      this.tailJ[1].rotation.x = lie ? -0.25 : 0.25 + happy * 0.2; this.tailJ[2].rotation.x = lie ? -0.3 : 0.75 + Math.sin(this.t * 1.7) * 0.15;
      this.tailJ[1].rotation.z = lie ? 0.6 : 0;
      for (const [i, e] of this.ears.entries()) e.rotation.y = Math.sin(this.t * 0.5 + i * 2) > 0.92 ? (i ? -0.5 : 0.5) : 0;   // an ear flicks round now and then
      return;
    }
    const wagAmp = this.wag > 0 ? 0.9 : st === 'sit' || st === 'stand' ? 0.25 : 0.15;
    this.tail.rotation.y = Math.sin(this.t * (this.wag > 0 ? 18 : 6)) * wagAmp;
    this.tail.rotation.x = (this.B.fluff > 0.8 ? -0.35 : -0.15) + (st === 'lie' ? 0.35 : 0);
    for (const [i, e] of this.ears.entries()) if (this.B.ear !== 'erect') e.rotation.x = (sp > 1 ? -0.35 : 0) + Math.sin(this.phase + i) * 0.05 * Math.min(1, sp);
  }
}
