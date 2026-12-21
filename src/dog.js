// A trail dog: Ada (a white shepherd) or one of the dogs you meet most often on the A.T.
// The body, coat and gait come from beast.js; this file decides where it goes: it follows you, sits when you stop and lies by the fire.
import * as THREE from 'three';
import { pet } from './beast.js';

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

export class Dog {
  constructor(scene, kind, groundH) {
    const B = DOGS[kind] || DOGS.ada; this.kind = kind; this.B = B; this.scene = scene; this.groundH = groundH;
    this.root = new THREE.Group(); this.beast = pet(DOGS[kind] ? kind : 'ada', B); this.root.add(this.beast.group); this.root.userData.dog = this;
    this.x = 0; this.z = 0; this.yaw = 0; this.speed = 0; this.idle = 0; this.state = 'follow'; this.t = Math.random() * 10; this.wag = 0; this.placed = false; this.pitch = 0; this.root.visible = false; scene.add(this.root);
  }
  dispose() { this.scene.remove(this.root); this.beast.dispose(); }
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
    const st = this.state, cat = this.B.cat, b = this.beast, cam = this.camera, d = cam ? cam.position.distanceTo(this.root.position) : 4; this.wag = Math.max(0, this.wag - dt);
    const sniff = st === 'stand' && Math.sin(this.t * 0.37) > 0.8 ? 0.95 : this.speed > 0.2 && this.speed < 1.8 && Math.sin(this.t * 0.23) > 0.86 ? 0.7 : 0, happy = this.wag > 0 ? 1 : 0;
    b.update(dt, { speed: this.speed / this.B.size, pose: st === 'sit' || st === 'lie' ? st : 'stand', graze: cat ? sniff * 0.7 : sniff, lookY: this.speed < 0.3 ? Math.sin(this.t * 0.6) * 0.5 * (Math.sin(this.t * 0.17) > -0.2 ? 1 : 0) : Math.sin(this.t * 0.4) * 0.15, tilt: st === 'sit' && Math.sin(this.t * 0.29) > 0.85 ? Math.sign(Math.sin(this.t * 0.07)) : 0, happy, wag: cat ? 0 : happy ? 1 : st === 'sit' || st === 'stand' ? 0.3 : 0.12, tailUp: cat ? (st === 'follow' || st === 'stand' ? 0.55 : -0.5) : this.kind === 'husky' ? 1.1 : this.B.ear === 'erect' ? 0.1 : 0.5, swish: cat ? 0.22 : 0.05, curl: 0.5 }, d);
    if (b.tongue) { b.tongue.visible = this.speed > 1.8 || st === 'sit' || st === 'lie'; b.tongue.position.y = b.tongue.userData.y ??= b.tongue.position.y; b.tongue.rotation.x = 0.55 + Math.sin(this.t * 13) * 0.12; }
  }
}
