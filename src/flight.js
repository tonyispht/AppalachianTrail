// Flying as a bird (the owner's animal mode): take off, steer, climb, dive, hover, and land on real branches or on the ground. main.js draws the bird and the camera from it.
// Distances in metres. yaw as in main.js: ahead is (-sin yaw, -cos yaw).
import { KINDS } from './menagerie.js';
import { clamp, lerp } from './util.js';

export const isBird = (k) => KINDS[k]?.g === 'bird';
// The handling is that of flying in Born To Live (owner's wish, 2026-12-29): it flies forward by itself, the stick only steers, let go and it levels out; height turns into speed in a dive, and speed won is only slowly lost.
// v: cruising speed (m/s); top: how fast a long stoop can get; turn: how tightly it turns; glide: how much of level flight is done on still wings
const FLY = { eagle: { v: 13, top: 62, turn: 0.95, glide: 0.72 }, golden: { v: 14, top: 78, turn: 0.95, glide: 0.72 }, redtail: { v: 12, top: 56, turn: 1.15, glide: 0.65 }, peregrine: { v: 17, top: 104, turn: 1.2, glide: 0.3 }, vulture: { v: 11, top: 44, turn: 0.9, glide: 0.9 }, barred: { v: 9, top: 36, turn: 1.4, glide: 0.45 }, greathorn: { v: 10, top: 40, turn: 1.3, glide: 0.45 }, barnowl: { v: 8.5, top: 34, turn: 1.6, glide: 0.4 }, raven: { v: 12, top: 46, turn: 1.5, glide: 0.4 }, bluejay: { v: 9, top: 34, turn: 2, glide: 0.18 }, cardinal: { v: 8, top: 30, turn: 2.1, glide: 0.2 } };
export const flyOf = (k) => FLY[k] || FLY.redtail;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TOP = 3500, FASTEST = 75, sm = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };      // FASTEST: over the ground, because the land has to keep up
export const wingsOf = (kind, t, o = {}) => { const g = flyOf(kind).glide, c = (t * 0.16 + Math.sin(t * 0.23) * 0.3) % 1, rest = ((c + 1) % 1) < g; return o.work ? 1 : rest ? 0 : 0.8; };      // flap a while, glide a while

// X: { groundH, waterAt, perches(x, z, r), trail() -> { x, z, y, d } the nearest path, known(x, z) is there any land mapped here, toast, sound(name, rate, vol) }
export function makeFlight(X) {
  const F = { mode: 'ground', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, t: 0, hover: false, home: false, launch: 0, wing: 0, air: {}, kind: '', alt: 0, pt: 0, yv: 0, yr: 0, vy: 0, rush: 0, boom: 0, bang: 0, boost: 0, rise: 0 }; let L = null, edge = 0;
  const floor = (x, z) => { const w = X.waterAt(x, z), g = X.groundH(x, z); return w.depth > 0.15 ? Math.max(g, w.y) : g; };
  const api = {
    F, get mode() { return F.mode; }, get air() { return F.mode !== 'ground'; }, get flying() { return F.mode === 'fly' || F.mode === 'land'; }, get perched() { return F.mode === 'perch'; },
    off() { F.mode = 'ground'; calm(); F.home = F.hover = false; L = null; },
    // power: held for speed, or tapped to stay on
    boost(v) { F.boost = v && api.flying ? 1 : 0; if (F.boost) { F.hover = F.home = false; if (F.mode === 'land') { F.mode = 'fly'; F.pt = F.pitch; L = null; } } },
    // up and away, from the ground or a branch
    launch(kind, x, z, yaw) { if (F.mode === 'fly') return; if (F.mode === 'ground') { F.x = x; F.z = z; F.y = floor(x, z); F.yaw = yaw; } F.kind = kind; F.mode = 'fly'; calm(); F.v = 3.5; F.pitch = F.pt = 0.5; F.launch = 1; F.rise = 9; F.hover = F.home = false; L = null; X.sound('arustle', 0.75, 0.6); },
    hover(on = !F.hover) { if (F.mode === 'land') { F.mode = 'fly'; F.pt = F.pitch; L = null; } F.hover = on; F.home = false; if (on) F.boost = 0; },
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
    // inp: { turn -1..1 (+ left), up 0..1, down 0..1 (a stick can ask for a little), pace }
    step(dt, inp) {
      F.t += dt; F.launch = Math.max(0, F.launch - dt * 0.7); const K = flyOf(F.kind), air = (F.air = { perch: 0, flap: 0, soar: 0, dive: 0, brake: 0, launch: 0, roll: 0, pitch: 0 }); F.bang = 0; if (F.mode !== 'fly') { F.rush += -F.rush * (1 - Math.exp(-dt * 4)); F.boost = 0; } F.boom *= Math.exp(-dt * 3.2); if (F.mode === 'ground') return;
      if (F.mode === 'perch') { air.perch = 1; F.v = 0; F.roll = F.pitch = 0; if (inp.turn) F.yaw += inp.turn * dt * 2.2; F.alt = F.y - X.groundH(F.x, F.z); return; }
      if (F.mode === 'land') { if (inp.turn || inp.up) { F.mode = 'fly'; F.pt = F.pitch; F.vy = 0; F.v = Math.max(5, F.v); F.launch = 0.6; L = null; } else return glideIn(dt, air); }
      let turn = inp.turn; if (inp.turn || inp.up || inp.down) F.home = false; if (inp.turn) F.about = 0;
      if (F.about) turn = clamp(F.about * 2.5, 0.25, 1);
      let up = +inp.up || 0, down = +inp.down || 0; const here = floor(F.x, F.z);
      if (F.home) { const q = X.trail(), dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz), w = wrap(Math.atan2(-dx, -dz) - F.yaw); turn = clamp(w * 2, -1, 1); if (d < 34 && Math.abs(w) < 0.8) { approach({ x: q.x, y: q.y, z: q.z, ground: true, path: true }); F.home = false; return glideIn(dt, air); } if (F.y > q.y + 30 + d * 0.35) down = 0.5; }
      const k = (r) => 1 - Math.exp(-dt * r), V0 = F.v, boost = F.boost && !F.hover, lift = up || -down;
      // turning: the heading swings with a little weight, tighter when slow
      const yw = turn * (F.hover ? 1.4 * K.turn : lerp(1.3 + 0.28 * K.turn, 0.95 + 0.18 * K.turn, sm(25, 75, V0))); F.yv += (yw - F.yv) * k(Math.abs(yw) > Math.abs(F.yv) ? 6.5 : 8.5); F.yaw += F.yv * dt; if (F.about) { F.about -= F.yv * dt; if (F.about < 0.03) F.about = 0; }
      // from under the trees it climbs out by itself, until you have other plans
      if (F.rise && ((F.rise -= dt) <= 0 || F.alt > (KINDS[F.kind].h > 0.4 ? 26 : 15) || down > 0.15)) F.rise = 0;
      const pw = F.hover ? 0 : F.rise && lift < 0.5 ? 0.5 : lift > 0 ? 0.95 * lift : F.launch > 0.4 ? 0 : 1.15 * lift; F.pt += (pw - F.pt) * k(F.launch > 0 ? 2.4 : lift ? 3.6 : 3);
      // speed: a dive gathers it the longer it lasts, a boost beats the wings for it, a climb costs some
      const sn = Math.sin(F.pt), sink = clamp(-F.vy / Math.max(1, V0), 0, 1), cruise = K.v * lerp(1, 1.5, sm(12, 240, F.alt)) * (down > 0.35 && F.alt < 4 && !boost ? 0.7 : 1), want = F.hover ? 0 : (boost ? K.v * 2.5 : cruise) * (1 - 0.16 * Math.max(0, sn)), most = lerp(want, K.top * (F.home ? 0.3 : boost ? 1 : 0.85), sm(0, 0.85, sink));
      if (!F.hover && sink > 0.04 && V0 < most) F.v += (9.8 + 8) * sink * (boost ? 1.45 : 1) * (1.03 - (V0 / most) ** 2) * dt + (V0 < want ? Math.min(want - V0, 7 * dt) : 0);
      else if (V0 < want) F.v += Math.min(want - V0, (boost ? 14 + V0 * 0.4 : 7) * dt); else F.v += (want - V0) * k(F.hover ? 1.6 : down > 0.35 && F.alt < 5 ? 1.2 : 0.18) - Math.max(0, sn) * 5 * dt * (V0 > want ? 1 : 0);
      F.v = Math.max(0, F.v); const sp = F.v * (inp.pace || 1), fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw); let ty = sn * sp + (F.hover ? (up - down) * 5 + Math.sin(F.t * 1.3) * 0.14 : 0), ahead = Math.min(FASTEST, Math.sqrt(Math.max(sp * sp * 0.12, sp * sp - F.vy * F.vy)));
      // the ground is never flown into: it skims over whatever is ahead, and slows to a landing if you keep going down
      const settle = down > 0.35 && !boost && F.v < K.v * 1.25; { const t_ = lerp(0.9, 0.65, sm(20, 70, sp)), G = Math.max(here, settle ? -1e9 : floor(F.x + fx * ahead * t_, F.z + fz * ahead * t_), floor(F.x + fx * ahead * t_ * (settle ? 0.25 : 0.5), F.z + fz * ahead * t_ * (settle ? 0.25 : 0.5))) + (settle ? 0.15 : lerp(1.4, 3.2, sm(12, 40, sp))), need = (G - F.y) / (t_ * 0.8); if (ty < need) ty = need > 0 ? Math.min(Math.max(4, sp * 0.85), need) : need; }
      F.vy += (ty - F.vy) * k(7.5); const nx = F.x + fx * ahead * dt, nz = F.z + fz * ahead * dt; F.speed = Math.hypot(ahead, F.vy);
      if (!X.known(nx + fx * 400, nz + fz * 400)) { if (F.t - edge > 14) { edge = F.t; X.toast('The edge of the map', 'nothing is mapped beyond here, so you turn back', 5); } F.home = false; F.about = F.about || Math.PI; } F.x = nx; F.z = nz; F.y += F.vy * dt;
      const g = floor(F.x, F.z); if (F.y < g + 0.25) { F.y = g + 0.25; if (F.vy < 0) F.vy = 0; } if (F.y > here + TOP) F.y = here + TOP; F.alt = F.y - g;
      F.pitch += ((F.hover || F.v < 1 ? 0 : Math.asin(clamp(F.vy / Math.max(1, F.speed), -1, 1))) - F.pitch) * k(9);
      // how fast it feels, against what this bird does every day; past a point it breaks through
      const r = sm(0.2, 0.82, (F.v - K.v) / (K.top - K.v)); F.rush += (r - F.rush) * k(4); if (r > 0.72 && !F.burst) { F.burst = 1; F.boom = 1; F.bang = 1; } if (r < 0.2) F.burst = 0;
      if (down > 0.35 && F.alt < 0.55 && F.launch <= 0 && !F.home) { if (X.waterAt(F.x, F.z).depth < 0.12) { F.mode = 'ground'; calm(); F.landed = null; X.sound('arustle', 0.9, 0.4); return; } if (F.t - edge > 9) { edge = F.t; X.toast('Skimming the water', 'land on a branch or on dry ground', 3); } }
      const work = F.launch > 0 || F.rise > 0 || up > 0.25 && F.v < cruise * 1.35 || F.hover || boost && F.pitch > -0.15 || F.v < K.v * 0.62, dive = Math.max(clamp((-F.pitch - 0.2) / 0.6, 0, 1), boost ? 0 : F.rush * 0.45); air.flap = dive > 0.25 ? 0 : wingsOf(F.kind, F.t, { work }); air.dive = dive; air.soar = air.flap < 0.1 && !dive ? 1 : 0; air.launch = F.launch; air.brake = F.hover ? 0.42 * clamp(1 - F.v / 6, 0, 1) : 0;
      // the wing goes down quickly as a turn begins and stays down for as long as it lasts
      const u = clamp(F.yv / 1.15, -1, 1); F.yr += (u - F.yr) * k(2.3); F.roll += (-clamp(u * 0.6 + (u - F.yr) * 0.75, -1, 1) * lerp(0.95, 1.2, F.rush) * (F.hover ? 0.25 : 1) - F.roll) * k(7); air.roll = F.roll; air.pitch = F.pitch * 0.85;
    }
  };
  function calm() { F.v = F.pitch = F.roll = F.pt = F.yv = F.yr = F.vy = F.rush = F.boom = F.bang = F.boost = F.rise = F.burst = 0; }
  // a smooth curve from where you are to the branch, coming in a little low and swinging up to it with spread wings, the way birds really land
  function approach(p) {
    const fx = -Math.sin(F.yaw), fz = -Math.cos(F.yaw), dx = p.x - F.x, dz = p.z - F.z, d = Math.hypot(dx, p.y - F.y, dz), h = Math.hypot(dx, dz) || 1, ix = lerp(fx, dx / h, 0.75), iz = lerp(fz, dz / h, 0.75), m = clamp(F.v, 5, 40), T = clamp(d / (m * 0.62), 1.1, 9), a = d * 0.36, b = Math.min(d * 0.34, 9);
    L = { p, t: 0, T, a: [F.x, F.y, F.z], b: [F.x + fx * a, F.y + Math.sin(F.pitch) * a * 0.6, F.z + fz * a], c: [p.x - ix * b, p.y + (p.ground ? b * 0.28 : -b * 0.16), p.z - iz * b], y0: F.yaw, face: null }; F.mode = 'land'; F.hover = false; F.home = false; F.about = 0;
  }
  function glideIn(dt, air) {
    L.t = Math.min(1, L.t + dt / L.T); const u = L.t, k = 1 - (1 - u) ** 1.7, i = 1 - k, p = [L.p.x, L.p.y, L.p.z], o = [F.x, F.y, F.z], q = [0, 1, 2].map((n) => i * i * i * L.a[n] + 3 * i * i * k * L.b[n] + 3 * i * k * k * L.c[n] + k * k * k * p[n]);
    if (u < 0.9) q[1] = Math.max(q[1], floor(q[0], q[2]) + 0.5 * Math.min(1, (0.95 - u) * 6)); F.x = q[0]; F.y = q[1]; F.z = q[2]; const vx = (q[0] - o[0]) / Math.max(dt, 1e-3), vy = (q[1] - o[1]) / Math.max(dt, 1e-3), vz = (q[2] - o[2]) / Math.max(dt, 1e-3), sp = Math.hypot(vx, vz); F.v = F.speed = Math.hypot(sp, vy);
    const go = sp > 0.6 ? Math.atan2(-vx, -vz) : F.yaw; let want = go; if (!L.p.ground && u > 0.62) { if (L.face === null) { const c1 = L.p.yaw + Math.PI / 2 - Math.PI, c2 = L.p.yaw - Math.PI / 2 - Math.PI; L.face = L.p.top ? go : Math.abs(wrap(c1 - go)) < Math.abs(wrap(c2 - go)) ? c1 : c2; } want = L.face; }
    const turn = wrap(want - F.yaw); F.yaw += turn * (1 - Math.exp(-dt * 5)); F.roll += (clamp(-turn * 0.9, -0.7, 0.7) * (1 - u) - F.roll) * (1 - Math.exp(-dt * 4)); F.pitch = lerp(clamp(Math.atan2(vy, Math.max(1, sp)), -0.7, 0.5), 0, clamp(u * 1.4 - 0.4, 0, 1)); F.alt = F.y - X.groundH(F.x, F.z);
    const b = clamp((u - 0.5) / 0.3, 0, 1); air.brake = b; air.flap = u < 0.45 ? (vy > 1 ? 0.9 : 0.15) : 0.55 + 0.45 * b; air.roll = F.roll; air.pitch = F.pitch * 0.8 * (1 - b); air.soar = u < 0.45 ? 0.5 : 0;
    if (u >= 1) { if (L.p.ground) { F.mode = 'ground'; } else { F.mode = 'perch'; F.perch = L.p; air.perch = 1; } air.brake = air.flap = 0; calm(); F.landed = L.p; L = null; X.sound('arustle', 1.15, 0.4); }
  }
  return api;
}
