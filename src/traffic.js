// Drivers who look out (the same file in all four trail games). Cars brake for hikers and pets on the road or about to step onto it, wait, and drive on when the road is clear.
// And nobody walks through a car: you wait a moment for one that is right beside you (a player's report, 2026-12-26).
const LONG = 2.45, WIDE = 0.95, seen = new Map(), last = new WeakMap(); let walkers = [], beat = 0;
/** once a frame: list = [{ k: an object that stays the same, x, y, z }] of everybody on foot */
export function onFoot(dt, list) {
  beat++; walkers = list.map((w) => { const o = last.get(w.k), q = { x: w.x, y: w.y, z: w.z, vx: 0, vz: 0 }; if (o && dt > 0 && Math.hypot(w.x - o.x, w.z - o.z) < 3) { const k = Math.min(1, dt * 6); q.vx = o.vx + ((w.x - o.x) / dt - o.vx) * k; q.vz = o.vz + ((w.z - o.z) / dt - o.vz) * k; } last.set(w.k, q); return q; });
  for (const [g, b] of seen) if (beat - b > 2) seen.delete(g);
}
/** the speed of a car now. c.g = its model, c.v = the speed it likes, c.now = its speed; at(d) = [x, z] of its lane d metres ahead; free = metres to the car in front */
export function drive(c, dt, at, free = 1e9) {
  c.now ??= c.v; seen.set(c.g, beat); const p = c.g.position, far = c.now * c.now / 8 + 12; let want = c.v, most = 1e9, back = false, block = null, by = false;
  if (free < far + 8) want = Math.min(want, Math.sqrt(8 * Math.max(0, free - 2 * LONG - 2)));
  for (const w of walkers) {
    if (Math.abs(w.y - p.y) > 3 || Math.hypot(w.x - p.x, w.z - p.z) > far + 8) continue;
    if (Math.hypot(w.x - p.x, w.z - p.z) < 8) by = true; let off = 1e9, d = 0, soon = 1e9; for (let k = -1; k <= far; k++) { const [x, z] = at(k), a = Math.hypot(w.x - x, w.z - z), b = Math.hypot(w.x + w.vx * 1.3 - x, w.z + w.vz * 1.3 - z); if (a < off) { off = a; d = k; } if (b < soon) soon = b; }
    const sn = Math.sin(c.g.rotation.y), cs = Math.cos(c.g.rotation.y), nose = (w.x - p.x) * sn + (w.z - p.z) * cs; if (nose < LONG - 0.5 && Math.hypot(w.x - p.x, w.z - p.z) < 8 || d < 1) continue;      // beside or behind the front bumper: carry on
    const inWay = off < 1.8, room = d - LONG - 2.2; if (!inWay && !(off < 6 && soon < off - 0.25)) continue;
    if (!inWay && c.now > 1.5 && c.now * c.now / 12 > room) continue;                // too close to stop for somebody who is still at the side: pass first, they wait
    if (inWay && c.dirn && (!block || d < block.d)) block = { d, L: c.dirn * ((w.z - p.z) * sn - (w.x - p.x) * cs) };      // L: how far to the side of the car they are, as its lane counts
    if (inWay && !c.dirn && nose < LONG + 1.2 && Math.hypot(w.vx, w.vz) < 0.4) back = true;
    want = Math.min(want, Math.sqrt(8 * Math.max(0, room))); if (inWay) most = Math.min(most, Math.sqrt(28 * Math.max(0, d - LONG - 0.7)));
  }
  // somebody stays in the lane (a hiker on a stretch where the trail is the road): after a moment it drives round them at a walk. It used to roll back a little, again and again, so you pushed it down the road (AT-24)
  if (c.dirn) {
    c.side ??= 0; if (block && c.now < 0.5) c.wait = (c.wait || 0) + dt; else if (!block && !by && (c.clear = (c.clear || 0) + dt) > 0.4) c.wait = c.to = 0; if (block || by) c.clear = 0;
    if (block && c.wait > 1.4) { const at0 = c.lane + c.side + block.L, a = at0 - 2.5, b = at0 + 2.5; c.to = (Math.abs(a) < Math.abs(b) ? a : b) - c.lane; }
    const go = Math.max(-1.5 * dt, Math.min(1.5 * dt, (c.to || 0) - c.side)); c.side += go; if (c.wait > 1.4 && c.to) { most = Math.abs(c.to - c.side) > 0.3 ? 0.15 : 1.8; want = Math.max(want, most); }      // over first, then past
  }
  if (back && c.now < 0.3) return (c.now = -1.7);                       // stopped with its nose across the path: back up a little and let them by
  c.now = Math.min(most, c.now > want ? Math.max(want, c.now - 9 * dt) : Math.min(want, c.now + 2.6 * dt)); return c.now;
}
let held = 0, let_ = 0;
/** true while a car stands or rolls right where your next step would go. Never for long: after four seconds you squeeze past */
export function carInWay(dt, x, z, fx, fz) {
  let_ = Math.max(0, let_ - dt); let hit = false;
  for (const g of seen.keys()) { const p = g.position, s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), inside = (a, b) => { const dx = a - p.x, dz = b - p.z; return Math.abs(dx * s + dz * c) < LONG + 0.35 && Math.abs(dx * c - dz * s) < WIDE + 0.35; }; if (Math.hypot(p.x - x, p.z - z) < 5 && inside(x + fx * 0.45, z + fz * 0.45) && !inside(x - fx * 0.3, z - fz * 0.3)) hit = true; }
  if (!hit) { held = 0; return false; } if (let_ > 0) return false; held += dt; if (held > 4) { held = 0; let_ = 3; return false; } return true;
}
/** the car models being driven now (tests) */
export const cars = () => [...seen.keys()];
/** a pet that has run into the side of a car: the nearest spot beside it, or null */
export function besideCar(x, z) {
  for (const g of seen.keys()) { const p = g.position, s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), dx = x - p.x, dz = z - p.z, a = dx * s + dz * c, b = dx * c - dz * s, W = WIDE + 0.35, L = LONG + 0.3; if (Math.abs(a) >= L || Math.abs(b) >= W) continue;
    const na = L - Math.abs(a) < W - Math.abs(b) ? Math.sign(a) * L : a, nb = na === a ? (Math.sign(b) || 1) * W : b; return [p.x + na * s + nb * c, p.z + na * c - nb * s]; }
  return null;
}
