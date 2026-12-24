// Wild birds for everyone: hawks, eagles and vultures turning over the ridges by day, jays, cardinals and ravens on a branch, owls after dark. One in the sky and one in the
// trees at a time. They never stop anybody; the first of each kind is named. Bodies: birds.js, flown through Critter (menagerie.js).
import { Critter, KINDS } from './menagerie.js';
import { prepareBird } from './birds.js';
import { wingsOf, flyOf } from './flight.js';
import { clamp, smooth } from './util.js';

const FACT = { eagle: 'white head and tail: at least five years old', golden: 'a rare winter visitor to these ridges', redtail: 'that scream in every western film is really a red-tailed hawk', peregrine: 'the fastest animal alive: over 200 miles an hour in a dive', vulture: 'it finds its dinner by smell, from high in the air', barred: '“who cooks for you, who cooks for you-all?”', greathorn: 'the tufts are not ears, only feathers', barnowl: 'it can catch a mouse in total darkness, by sound alone', raven: 'they mate for life, and play in the wind', bluejay: 'it plants more oaks than any forester', cardinal: 'the male stays this red all winter' };
const SONG = { bluejay: 1, cardinal: 1 };

// X: { scene, camera, world, groundH, audio, path(ahead) -> { x, z, fx, fz } or null, saw(kind, fact) }
export function makeRaptors(X) {
  const live = []; let sky = 14, tree = 9, want = null, last = '';
  const pick = (w) => { let t = 0; for (const k in w) t += w[k]; let r = Math.random() * Math.max(t, 0.5); for (const k in w) { r -= w[k]; if (r <= 0) return k; } return null; };
  // c: { mi, month (0-11.99), hour, night, rain, open, high }
  function soarers(c) { const fair = (1 - clamp(c.rain * 2, 0, 1)) * (1 - c.night), cold = c.month < 2.5 || c.month > 9.5 ? 1 : 0, north = smooth(1700, 1950, c.mi); return { redtail: fair * 0.6, vulture: fair * 0.55 * (cold ? 0.25 : 1) * (1 - north * 0.7), eagle: fair * (0.14 + 0.45 * north), golden: fair * 0.1 * cold, raven: fair * (0.12 + 0.45 * c.high + 0.2 * c.open), peregrine: fair * 0.1 }; }
  function sitters(c) { const wet = 1 - 0.6 * clamp(c.rain, 0, 1), day = 1 - c.night, north = smooth(1500, 1800, c.mi); return c.open ? {} : { barred: c.night * 0.8, greathorn: c.night * 0.4, barnowl: c.night * 0.1 * (1 - north) * (1 - c.high), bluejay: day * 0.5 * wet, cardinal: day * 0.5 * wet * (1 - north) * (1 - c.high), redtail: day * 0.12, raven: day * 0.15 * c.high }; }
  const voice = (a, d, k = 1) => { const s = KINDS[a.kind].snd, cam = X.camera, r = cam.rotation.y, dx = a.x - cam.position.x, dz = a.z - cam.position.z, l = Math.hypot(dx, dz) || 1; a.c.act('call'); X.audio.animal(s[0], s[1], s[2] * k * Math.min(1, 16 / (12 + d)), clamp((dx * Math.cos(r) - dz * Math.sin(r)) / l, -0.9, 0.9), Math.min(1, d / 120)); };
  function add(kind, o) { const c = new Critter(kind); X.scene.add(c.group); const a = { kind, c, yaw: 0, t: Math.random() * 20, age: 0, call: 4 + Math.random() * 14, v: flyOf(kind).v, roll: 0, ...o }; live.push(a); last = kind; return a; }
  function rid(a) { a.c.dispose(); live.splice(live.indexOf(a), 1); }
  function spawnSky(kind, P) { const a = Math.random() * 6.28, r = 45 + Math.random() * 55, cx = P.x + Math.cos(a) * r, cz = P.z + Math.sin(a) * r; let top = -1e9; for (let i = 0; i < 8; i++) top = Math.max(top, X.groundH(cx + Math.cos(i * 0.785) * 30, cz + Math.sin(i * 0.785) * 30)); return add(kind, { sky: 1, cx, cz, R: 17 + Math.random() * 20, ang: Math.random() * 6.28, dir: Math.random() < 0.5 ? 1 : -1, y: Math.max(top + 30, P.y + 24) + Math.random() * 26, x: cx, z: cz, stay: 55 + Math.random() * 50 }); }
  function spawnTree(kind) { const p = X.path(12 + Math.random() * 10); if (!p) return null; const big = KINDS[kind].h > 0.4, L = X.world.perches(p.x, p.z, 11).filter((q) => { const h = q.y - X.groundH(q.x, q.z); return h > (SONG[kind] ? 1.8 : 2.8) && h < 10 && (!big || q.r > 0.028) && !q.top && Math.hypot(q.x - p.x, q.z - p.z) > 1.8; }); if (!L.length) return null; const q = L[Math.floor(Math.random() * L.length)], cam = X.camera.position, y1 = q.yaw + Math.PI / 2, to = Math.atan2(cam.x - q.x, cam.z - q.z); return add(kind, { x: q.x, y: q.y, z: q.z, yaw: Math.cos(y1 - to) > 0 ? y1 : y1 + Math.PI, stay: 60 + Math.random() * 60, face: 1 }); }
  function step(a, dt, d, dx, dz) {
    a.t += dt; a.age += dt; const c = a.c, K = flyOf(a.kind), air = { perch: 0, flap: 0, soar: 0, dive: 0, brake: 0, launch: 0, roll: 0, pitch: 0 }; if ((a.call -= dt) < 0) { a.call = 14 + Math.random() * 26; if (d < 170) voice(a, d); }
    if (a.sky) {
      if (!a.leave) { a.ang += a.dir * K.v * 0.75 / a.R * dt; a.cx += dt * 0.9; const x = a.cx + Math.cos(a.ang) * a.R, z = a.cz + Math.sin(a.ang) * a.R; a.yaw = Math.atan2(x - a.x, z - a.z); a.x = x; a.z = z; a.y += dt * 0.35; a.roll += (0.42 * a.dir - a.roll) * Math.min(1, dt * 2); if (a.age > a.stay) a.leave = 1; }
      else { a.x += Math.sin(a.yaw) * K.v * dt; a.z += Math.cos(a.yaw) * K.v * dt; a.y += dt * 0.5; a.roll *= 1 - Math.min(1, dt * 1.5); if (d > 330) return false; }
      air.flap = a.age % 17 > 13 || a.leave ? wingsOf(a.kind, a.t) : 0; air.soar = air.flap ? 0 : 1; air.roll = a.roll; if (d > 420) return false;
    } else if (!a.gone) {
      air.perch = 1; const to = Math.atan2(-dx, -dz); a.look = d < 24 ? clamp(Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)), -2.2, 2.2) : null; if (d < (SONG[a.kind] ? 4.5 : 6) || a.age > a.stay) { a.gone = 0.001; a.v = 2.5; a.vy = 1.2; a.to = Math.atan2(dx, dz) + (Math.random() - 0.5); if (d < 14) X.audio.animal('arustle', 0.8, SONG[a.kind] || KINDS[a.kind].owl ? 0.2 : 0.5, 0, Math.min(1, d / 60)); } if (d > 95) return false;
    } else {                                                      // off through the trees
      a.gone += dt; a.v += (K.v - a.v) * Math.min(1, dt * 1.2); const w = Math.atan2(Math.sin(a.to - a.yaw), Math.cos(a.to - a.yaw)); a.yaw += w * Math.min(1, dt * 2.2); a.vy += (0.9 - a.vy) * dt; a.x += Math.sin(a.yaw) * a.v * dt; a.z += Math.cos(a.yaw) * a.v * dt; a.y = Math.max(a.y + a.vy * dt, X.groundH(a.x, a.z) + 2); air.flap = a.gone < 1.6 ? 1 : wingsOf(a.kind, a.t); air.launch = clamp(1.4 - a.gone, 0, 1); air.roll = clamp(-w, -0.6, 0.6); air.soar = air.flap ? 0 : 0.5; if (d > 75) return false;
    }
    c.fly = { y: a.y, air }; c.put(a.x, a.z, a.yaw, X.groundH); c.update(dt, 0, d, a.look ?? null); if (d < (a.sky ? 95 : 16) && a.age > 2.5 && !a.named) a.named = X.saw(a.kind, FACT[a.kind]); return true;
  }
  return {
    live, who: (c) => ({ ...soarers(c), ...sitters(c) }), clear() { for (const a of [...live]) a.c.dispose(); live.length = 0; },
    // test hook: put one in the sky or on a branch now
    add: (kind, P, inTree) => (inTree ? spawnTree(kind) : spawnSky(kind, P)),
    update(dt, P, c, on) {
      if (!on) { if (live.length) this.clear(); return; } if (dt <= 0) return;
      if (want) { if (prepareBird(want.kind, 3)) { const w = want; want = null; w.sky ? spawnSky(w.kind, P) : spawnTree(w.kind); } }
      else { sky -= dt; tree -= dt; const up = live.some((a) => a.sky), sat = live.some((a) => !a.sky); if (!up && sky < 0) { sky = 35 + Math.random() * 70; const k = pick(soarers(c)); if (k && k !== last) want = { kind: k, sky: 1 }; } else if (!sat && tree < 0) { tree = 30 + Math.random() * 60; const k = pick(sitters(c)); if (k && k !== last) want = { kind: k }; } }
      for (const a of [...live]) { const dx = a.x - P.x, dz = a.z - P.z; if (!step(a, Math.min(dt, 0.1), Math.hypot(dx, a.y - P.y - 1.5, dz), dx, dz)) rid(a); }
    }
  };
}
