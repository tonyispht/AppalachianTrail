// The owner's animal mode: every animal you can become, how it stands, moves and sounds. Used for your own body (main.js) and for what other players see (others.js).
import * as THREE from 'three';
import * as B from './beast.js';
import { DOGS } from './dog.js';

const wild = (o) => ({ snout: 1, size: 1, fluff: 1, ear: 'erect', nose: 0x1a1512, bare: true, ...o });
const COYOTE = wild({ body: 0x9a8468, chest: 0xd9cbb0, legs: 0xa98a60, head: 0x94795a, muzzle: 0xc9b797, ears: 0x8c6a48, tail: 0x7d6a54, size: 0.86, snout: 1.05, fluff: 0.95 }), FOX = wild({ body: 0xc0602a, chest: 0xf0e6d8, legs: 0x2a1f1a, head: 0xc4652e, muzzle: 0xf0e6d8, ears: 0x2a1f1a, tail: 0xc96a34, size: 0.6, snout: 0.95, fluff: 1.5 }), BOBCAT = wild({ cat: true, body: 0xa9835a, stripe: 0x5a4028, soft: 0.55, chest: 0xe8dcc4, legs: 0xa9835a, paws: 0xb89468, muzzle: 0xeee3cf, nose: 0xb87a6a, eye: 0xc2a83a, size: 1.9, fluff: 1.0 });
// h: eye height the camera looks over; far: how much further back the camera sits; poses it can hold (beside standing); snd: [recording, speed, loudness]
const W = {
  bear: { n: 'Black bear', e: '🐻', make: () => B.bear(), h: 1.0, far: 1.25, poses: ['sit', 'lie', 'eat', 'rear'], snd: ['abear', 1, 1] }, cub: { n: 'Bear cub', e: '🧸', make: () => B.bear(true), h: 0.55, far: 0.85, poses: ['sit', 'lie', 'eat', 'rear'], snd: ['abear', 1.75, 0.55] },
  moose: { n: 'Bull moose', e: '🫎', make: () => B.moose(true), h: 2.0, far: 1.7, poses: ['lie', 'eat'], snd: ['amoose', 0.86, 1] }, cowmoose: { n: 'Cow moose', e: '🫎', make: () => B.moose(false), h: 1.95, far: 1.6, poses: ['lie', 'eat'], snd: ['amoose', 1, 0.95] },
  buck: { n: 'Buck', e: '🦌', make: () => B.deer(true), h: 1.35, far: 1.2, poses: ['lie', 'eat'], snd: ['asnort', 1.1, 0.9] }, doe: { n: 'Doe', e: '🦌', make: () => B.deer(false), h: 1.3, far: 1.15, poses: ['lie', 'eat'], snd: ['ableat', 1, 0.7] }, fawn: { n: 'Fawn', e: '🦌', make: () => B.deer(false, true), h: 0.8, far: 0.9, poses: ['lie', 'eat'], snd: ['ableat', 1.4, 0.5] },
  turkey: { n: 'Wild turkey', e: '🦃', make: () => B.turkey(), h: 0.7, far: 0.9, poses: ['eat'], snd: ['aturkey', 1, 0.85] },
  coyote: { n: 'Coyote', e: '🐺', make: () => B.pet('coyote', COYOTE), h: 0.75, far: 0.95, poses: ['sit', 'lie', 'eat'], snd: ['acoyote', 1, 0.9], howl: 3.4 }, fox: { n: 'Red fox', e: '🦊', make: () => B.pet('fox', FOX), h: 0.5, far: 0.8, poses: ['sit', 'lie', 'eat'], snd: ['afox', 1, 0.75] }, bobcat: { n: 'Bobcat', e: '🐆', make: () => B.pet('bobcat', BOBCAT), h: 0.6, far: 0.85, poses: ['sit', 'lie', 'eat'], snd: ['acat', 0.62, 0.8] }
};
for (const [k, D] of Object.entries(DOGS)) W[k] = { n: `${D.name} (${D.desc})`, e: D.cat ? '🐈' : '🐕', make: () => B.pet(k, D), h: (D.cat ? 0.35 : 0.8) * D.size, far: D.cat ? 0.7 : 0.95, poses: ['sit', 'lie', 'eat'], snd: D.cat ? ['acat', k === 'midnight' ? 1.12 : 1, 0.6] : D.size < 0.92 ? ['asmalldog', 1, 0.7] : ['adog', 1, 0.9], pet: true };
export const KINDS = W, POSES = ['stand', 'sit', 'lie', 'eat', 'rear'], ACTS = ['call', 'shake', 'jump', 'wag'];

export class Critter {
  constructor(kind) { this.kind = W[kind] ? kind : 'bear'; this.k = W[this.kind]; this.beast = this.k.make(); this.group = new THREE.Group(); this.group.add(this.beast.group); this.t = Math.random() * 9; this.a = {}; this.pose = 'stand'; this.h = this.k.h; this.scale = this.beast.group.scale.x; this.pitch = 0; this.beast.update(0.01, {}, 5); }
  act(name) { this.a[name] = name === 'call' ? this.k.howl || 1.5 : name === 'jump' ? 0.62 : name === 'wag' ? 3 : 0.9; }
  // place it: feet on the ground, body tilted with the slope
  put(x, z, yaw, groundH) { const L = Math.max(0.3, this.h * 0.45), fx = Math.sin(yaw) * L, fz = Math.cos(yaw) * L, to = Math.atan2(groundH(x - fx, z - fz) - groundH(x + fx, z + fz), 2 * L); this.pitch += (to - this.pitch) * 0.25; this.group.position.set(x, groundH(x, z), z); this.group.rotation.set(this.pitch * (this.pose === 'rear' ? 0.2 : 1), yaw, 0, 'YXZ'); }
  update(dt, speed, camD, lookY = null) {
    this.t += dt; const a = this.a, b = this.beast, still = speed < 0.12, on = (n) => (a[n] || 0) > 0, p = still ? this.pose : 'stand'; for (const n in a) a[n] = Math.max(0, a[n] - dt);
    const bell = (n, d) => (on(n) ? Math.sin(Math.min(1, a[n] / d) * Math.PI) : 0), D = this.k.howl || 1.5;
    b.update(dt, { speed: speed / this.scale, pose: p === 'sit' || p === 'lie' ? p : 'stand', graze: p === 'eat' ? 0.95 : 0, rear: p === 'rear' ? 1 : 0, call: on('call') ? Math.min(1, bell('call', D) * 1.6) : 0, alert: on('call') ? 1 : 0.15, lookY: lookY ?? (still ? Math.sin(this.t * 0.6) * 0.55 * (Math.sin(this.t * 0.19) > -0.2 ? 1 : 0) : 0), wag: on('wag') ? 1 : this.k.pet && speed > 0.2 ? 0.4 : 0.06, happy: on('wag') ? 1 : 0, tailUp: this.k.pet ? 0.3 : 0 }, camD);
    b.body.rotation.z = on('shake') ? Math.sin(this.t * 34) * 0.16 * bell('shake', 0.9) : 0; b.body.position.y = on('jump') ? bell('jump', 0.62) * (0.35 + this.h * 0.35) / this.scale : 0;
    if (b.tongue) b.tongue.visible = speed > 1.8 || p === 'sit' || p === 'lie';
  }
  dispose() { this.group.removeFromParent(); this.beast.dispose(); }
}
