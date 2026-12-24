// Flying as a bird (the owner's animal mode): take off, steer, climb, dive, hover, and land on real branches or on the ground. main.js draws the bird and the camera from it.
// Distances in metres. yaw as in main.js: ahead is (-sin yaw, -cos yaw).
import { KINDS } from './menagerie.js';
import { clamp, lerp } from './util.js';

export const isBird = (k) => KINDS[k]?.g === 'bird';
// v: cruising speed (m/s); dive: how many times faster in a stoop; turn: how tightly it turns; glide: how much of level flight is done on still wings
const FLY = { eagle: { v: 13, dive: 2.6, turn: 0.95, glide: 0.72 }, golden: { v: 14, dive: 3.1, turn: 0.95, glide: 0.72 }, redtail: { v: 12, dive: 2.6, turn: 1.15, glide: 0.65 }, peregrine: { v: 17, dive: 4.4, turn: 1.2, glide: 0.3 }, vulture: { v: 11, dive: 1.9, turn: 0.9, glide: 0.9 }, barred: { v: 9, dive: 1.7, turn: 1.4, glide: 0.45 }, greathorn: { v: 10, dive: 1.8, turn: 1.3, glide: 0.45 }, barnowl: { v: 8.5, dive: 1.6, turn: 1.6, glide: 0.4 }, raven: { v: 12, dive: 2.2, turn: 1.5, glide: 0.4 }, bluejay: { v: 9, dive: 1.6, turn: 2, glide: 0.18 }, cardinal: { v: 8, dive: 1.5, turn: 2.1, glide: 0.2 } };
export const flyOf = (k) => FLY[k] || FLY.redtail;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TOP = 3500, FASTEST = 75;
export const wingsOf = (kind, t, o = {}) => { const g = flyOf(kind).glide, c = (t * 0.16 + Math.sin(t * 0.23) * 0.3) % 1, rest = ((c + 1) % 1) < g; return o.work ? 1 : rest ? 0 : 0.8; };      // flap a while, glide a while

// X: { groundH, waterAt, perches(x, z, r), trail() -> { x, z, y, d } the nearest path, known(x, z) is there any land mapped here, toast, sound(name, rate, vol) }
export function makeFlight(X) {
  const F = { mode: 'ground', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, t: 0, hover: false, home: false, launch: 0, wing: 0, air: {}, kind: '', alt: 0 }; let L = null, edge = 0;
  const floor = (x, z) => { const w = X.waterAt(x, z), g = X.groundH(x, z); return w.depth > 0.15 ? Math.max(g, w.y) : g; };
  const api = {
    F, get mode() { return F.mode; }, get air() { return F.mode !== 'ground'; }, get flying() { return F.mode === 'fly' || F.mode === 'land'; }, get perched() { return F.mode === 'perch'; },
    off() { F.mode = 'ground'; F.v = F.pitch = F.roll = 0; F.home = F.hover = false; L = null; },
    // up and away, from the ground or a branch
    launch(kind, x, z, yaw) { if (F.mode === 'fly') return; if (F.mode === 'ground') { F.x = x; F.z = z; F.y = floor(x, z); F.yaw = yaw; } F.kind = kind; F.mode = 'fly'; F.v = 3.5; F.pitch = 0.5; F.launch = 1; F.hover = F.home = false; L = null; X.sound('arustle', 0.75, 0.6); },
    hover(on = !F.hover) { if (F.mode === 'land') { F.mode = 'fly'; L = null; } F.hover = on; F.home = false; },
    turn() { F.about = Math.PI; F.home = false; },
    goHome() { if (F.mode === 'perch') api.launch(F.kind); F.home = true; F.hover = false; },
    // the best branch from here: near, more or less ahead, sturdy enough, and well off the ground
    branch() {
      const fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw), big = KINDS[F.kind].h > 0.4; let b = null, bs = 1e9; for (const p of X.perches(F.x + fx * 20, F.z + fz * 20, 58)) { const dx = p.x - F.x, dz = p.z - F.z, d = Math.hypot(dx, dz); if (d < 5 || (big && p.r < 0.028 && !p.top) || p.y - X.groundH(p.x, p.z) < 2.4 || (p.top && !big)) continue; const ah = (dx * fx + dz * fz) / d, s = Math.abs(d - 20) * 0.7 + Math.abs(p.y - F.y + 1.5) * (p.y > F.y + 6 ? 1.6 : 0.9) + (1 - ah) * 26 + (p.top ? 4 : 0) - Math.min(0.12, p.r) * 40; if (s < bs) { bs = s; b = p; } } return b;
    },
    land(p = api.branch()) { if (F.mode === 'perch' || F.mode === 'ground') return false; if (!p) { X.toast('No branch within reach', 'fly closer to the trees, or land on the ground', 4); return false; } approach(p); return true; },
    landGround() { if (!api.flying) return false; const fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw); for (const a of [0, 0.5, -0.5, 1.1, -1.1, 2, -2, 3.1]) { const c = Math.cos(a), s = Math.sin(a), d = 12 + Math.min(40, (F.y - floor(F.x, F.z)) * 0.7), x = F.x + (fx * c - fz * s) * d, z = F.z + (fz * c + fx * s) * d; if (X.waterAt(x, z).depth < 0.12) { approach({ x, y: X.groundH(x, z), z, ground: true }); return true; } } X.toast('Only water down there', 'find dry land first', 4); return false; },
    // the world was laid out afresh round a new centre
    shift(x, z) { F.x = x; F.z = z; if (F.mode === 'land') { F.mode = 'fly'; L = null; } },
    // inp: { turn -1..1 (+ left), up 0..1, down 0..1 (a stick can ask for a little), fast, pace }
    step(dt, inp) {
      F.t += dt; F.launch = Math.max(0, F.launch - dt * 0.7); const K = flyOf(F.kind), air = (F.air = { perch: 0, flap: 0, soar: 0, dive: 0, brake: 0, launch: 0, roll: 0, pitch: 0 }); if (F.mode === 'ground') return;
      if (F.mode === 'perch') { air.perch = 1; F.v = 0; F.roll = F.pitch = 0; if (inp.turn) F.yaw += inp.turn * dt * 2.2; F.alt = F.y - X.groundH(F.x, F.z); return; }
      if (F.mode === 'land') { if (inp.turn || inp.up) { F.mode = 'fly'; F.v = Math.max(5, F.v); F.launch = 0.6; L = null; } else return glideIn(dt, air); }
      let turn = inp.turn; if (inp.turn || inp.up || inp.down) F.home = false; if (inp.turn) F.about = 0;
      if (F.about) { const s = Math.min(Math.abs(F.about), dt * K.turn * 1.5); F.about = Math.abs(F.about) - s < 0.02 ? 0 : F.about - s; F.yaw += s; turn = 0.9; }
      let up = +inp.up || 0, down = +inp.down || 0; const here = floor(F.x, F.z);
      if (F.home) { const q = X.trail(), dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz), w = wrap(Math.atan2(-dx, -dz) - F.yaw); turn = clamp(w * 2, -1, 1); if (d < 34 && Math.abs(w) < 0.8) { approach({ x: q.x, y: q.y, z: q.z, ground: true, path: true }); F.home = false; return glideIn(dt, air); } if (F.y > q.y + 30 + d * 0.35) down = 0.5; }
      const cruise = K.v * (inp.fast ? 1.8 : 1) * (F.hover ? 0 : 1), wantP = F.hover ? 0 : up ? 0.55 * up : down ? -(inp.fast ? 1.05 : 0.6) * down : 0; F.pitch += (wantP - F.pitch) * (1 - Math.exp(-dt * (F.launch > 0 ? 1.4 : 2.2)));
      const top = K.v * K.dive * (inp.fast ? 1 : 0.7), goal = F.pitch < -0.12 ? lerp(cruise, Math.max(cruise, top), clamp(-F.pitch / 0.95, 0, 1)) : cruise * (1 - 0.35 * clamp(F.pitch, 0, 1)); F.v += (goal - F.v) * (1 - Math.exp(-dt * (goal > F.v ? 0.9 : F.hover ? 1.6 : 0.55)));
      const sp = Math.min(FASTEST, F.v * (inp.pace || 1)), k = sp / Math.max(0.01, F.v || 0.01), fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw), h = Math.cos(F.pitch) * sp * dt; F.yaw += turn * dt * K.turn * (F.hover ? 1.4 : 1); F.speed = sp;
      const nx = F.x + fx * h, nz = F.z + fz * h; if (!X.known(nx + fx * 400, nz + fz * 400)) { if (F.t - edge > 14) { edge = F.t; X.toast('The edge of the map', 'nothing is mapped beyond here, so you turn back', 5); } F.home = false; F.about = F.about || Math.PI; } F.x = nx; F.z = nz;
      F.y += Math.sin(F.pitch) * sp * dt + (F.hover ? (up - down) * 4.5 * dt : 0) + Math.sin(F.t * 0.7) * 0.12 * dt;
      // the hills come up to meet you: lift over them unless you mean to go down
      const g = floor(F.x, F.z), g2 = Math.max(floor(F.x + fx * sp * 0.5, F.z + fz * sp * 0.5), floor(F.x + fx * sp * 1.2, F.z + fz * sp * 1.2) - 3), low = down > 0.35 ? g + 0.3 : Math.max(g + 1.6, g2 + 2.6); if (F.y < low) { F.y += (low - F.y) * (1 - Math.exp(-dt * (down > 0.35 ? 9 : 3.2 + sp * 0.05))); if (F.pitch < 0) F.pitch *= 1 - Math.min(1, dt * 5); }
      if (F.y < g + 0.25) F.y = g + 0.25; if (F.y > here + TOP) F.y = here + TOP; F.alt = F.y - g;
      if (down > 0.35 && F.alt < 0.55 && F.launch <= 0 && !F.home) { if (X.waterAt(F.x, F.z).depth < 0.12) { F.mode = 'ground'; F.v = 0; F.landed = null; X.sound('arustle', 0.9, 0.4); return; } if (F.t - edge > 9) { edge = F.t; X.toast('Skimming the water', 'land on a branch or on dry ground', 3); } }
      const work = F.launch > 0 || up > 0.25 || F.hover || inp.fast && F.pitch > -0.15 || F.v < K.v * 0.62, dive = clamp((-F.pitch - 0.2) / 0.6, 0, 1); air.flap = dive > 0.25 ? 0 : wingsOf(F.kind, F.t, { work }); air.dive = dive; air.soar = air.flap < 0.1 && !dive ? 1 : 0; air.launch = F.launch; air.brake = F.hover ? 0.42 * clamp(1 - F.v / 6, 0, 1) : 0;
      F.roll += (-turn * 0.8 * (F.hover ? 0.25 : 1) - F.roll) * (1 - Math.exp(-dt * 4)); air.roll = F.roll; air.pitch = F.pitch * 0.85;
    }
  };
  // a smooth curve from where you are to the branch, coming in a little low and swinging up to it with spread wings, the way birds really land
  function approach(p) {
    const fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw), dx = p.x - F.x, dz = p.z - F.z, d = Math.hypot(dx, p.y - F.y, dz), h = Math.hypot(dx, dz) || 1, ix = lerp(fx, dx / h, 0.75), iz = lerp(fz, dz / h, 0.75), m = clamp(F.v, 5, 16), T = clamp(d / (m * 0.62), 1.1, 9), a = d * 0.36, b = Math.min(d * 0.34, 9);
    L = { p, t: 0, T, a: [F.x, F.y, F.z], b: [F.x + fx * a, F.y + Math.sin(F.pitch) * a * 0.6, F.z + fz * a], c: [p.x - ix * b, p.y + (p.ground ? b * 0.28 : -b * 0.16), p.z - iz * b], y0: F.yaw, face: null }; F.mode = 'land'; F.hover = false; F.home = false; F.about = 0;
  }
  function glideIn(dt, air) {
    L.t = Math.min(1, L.t + dt / L.T); const u = L.t, k = 1 - (1 - u) ** 1.7, i = 1 - k, p = [L.p.x, L.p.y, L.p.z], o = [F.x, F.y, F.z], q = [0, 1, 2].map((n) => i * i * i * L.a[n] + 3 * i * i * k * L.b[n] + 3 * i * k * k * L.c[n] + k * k * k * p[n]);
    if (u < 0.9) q[1] = Math.max(q[1], floor(q[0], q[2]) + 0.5 * Math.min(1, (0.95 - u) * 6)); F.x = q[0]; F.y = q[1]; F.z = q[2]; const vx = (q[0] - o[0]) / Math.max(dt, 1e-3), vy = (q[1] - o[1]) / Math.max(dt, 1e-3), vz = (q[2] - o[2]) / Math.max(dt, 1e-3), sp = Math.hypot(vx, vz); F.v = F.speed = Math.hypot(sp, vy);
    const go = sp > 0.6 ? Math.atan2(-vx, -vz) : F.yaw; let want = go; if (!L.p.ground && u > 0.62) { if (L.face === null) { const c1 = L.p.yaw + Math.PI / 2 - Math.PI, c2 = L.p.yaw - Math.PI / 2 - Math.PI; L.face = L.p.top ? go : Math.abs(wrap(c1 - go)) < Math.abs(wrap(c2 - go)) ? c1 : c2; } want = L.face; }
    const turn = wrap(want - F.yaw); F.yaw += turn * (1 - Math.exp(-dt * 5)); F.roll += (clamp(-turn * 0.9, -0.7, 0.7) * (1 - u) - F.roll) * (1 - Math.exp(-dt * 4)); F.pitch = lerp(clamp(Math.atan2(vy, Math.max(1, sp)), -0.7, 0.5), 0, clamp(u * 1.4 - 0.4, 0, 1)); F.alt = F.y - X.groundH(F.x, F.z);
    const b = clamp((u - 0.5) / 0.3, 0, 1); air.brake = b; air.flap = u < 0.45 ? (vy > 1 ? 0.9 : 0.15) : 0.55 + 0.45 * b; air.roll = F.roll; air.pitch = F.pitch * 0.8 * (1 - b); air.soar = u < 0.45 ? 0.5 : 0;
    if (u >= 1) { if (L.p.ground) { F.mode = 'ground'; } else { F.mode = 'perch'; F.perch = L.p; air.perch = 1; } air.brake = air.flap = 0; F.v = F.roll = F.pitch = 0; F.landed = L.p; L = null; X.sound('arustle', 1.15, 0.4); }
  }
  return api;
}
