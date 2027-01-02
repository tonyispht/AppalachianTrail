// Other hikers: the friends you keep meeting, and strangers who pass you on the trail.
import { Person } from './person.js';
import { NAMED, NAMED_PACKS, randomHiker, modernise } from './looks.js';
import { prepare } from './wardrobe.js';
import { overBraid } from './frontbraid.js';

const cache = new Map();
const NPC = { res: 256, skinRes: 512 }, specOf = (id) => { const s = typeof id === 'string' ? { look: NAMED[id], pack: NAMED_PACKS[id] } : randomHiker(id); modernise(s.look); return s; };
// a hiker by name ('moss') or by number (a stranger); built once and reused
export function hiker(id) {
  if (cache.has(id)) { const p = cache.get(id); p.group.removeFromParent(); return p; }
  const spec = specOf(id);
  const p = new Person(spec.look, { ...NPC, pack: spec.pack });
  if (spec.look.overBraid) { overBraid(p, spec.look.overBraid); p.onbuild = () => overBraid(p, spec.look.overBraid); }
  p.id = id; cache.set(id, p);
  return p;
}
export const built = (id) => cache.has(id);
// a stranger who is already made and not standing anywhere just now
export const spare = () => { for (const [id, p] of cache) if (typeof id === 'number' && !p.group.parent) return id; return null; };
// build a few people while the game is idle, so meeting them never stutters
export function warm(ids) {
  const todo = ids.filter((id) => !cache.has(id));
  const next = () => { const id = todo.shift(); if (id === undefined) return; prepare(specOf(id).look).then(() => { try { if (!cache.has(id)) hiker(id); } catch (e) { console.warn(e); } setTimeout(next, 700); }); };       // their clothes first, then the person
  setTimeout(next, 1500);
}

// strangers walking the other way (and now and then someone faster from behind)
export function makePassers({ D, scene, groundH, guest = () => null }) {
  const live = [], P = {}, A = {}, B = {};
  let nextAt = null, seed = 1, greetT = 0, star = null;                 // star: somebody famous who comes next
  const STRANGERS = 7;
  warm([...Array(STRANGERS)].map((_, i) => i + 1).concat(['moss', 'tinman', 'juniper', 'biscuit']));
  const free = () => { for (let i = 1; i <= STRANGERS; i++) { const id = ((seed + i) % STRANGERS) + 1; if (built(id) && !cache.get(id).group.parent && !live.some((w) => w.p.id === id)) return id; } return null; };
  function place(w) {
    const s = Math.max(0, Math.min(D.TOTAL_M, w.s));
    D.pathPos(s, P); D.pathPos(Math.max(0, s - 2), A); D.pathPos(Math.min(D.TOTAL_M, s + 2), B);
    const len = Math.hypot(B.x - A.x, B.z - A.z) || 1, fx = (B.x - A.x) / len * w.dir, fz = (B.z - A.z) / len * w.dir;
    // keep to the right of the path as you pass
    const side = D.lane(s, w.side), x = P.x - fz * side, z = P.z + fx * side;      // on a boardwalk: on the boards
    w.p.group.position.set(x, groundH(x, z), z);
    const want = Math.atan2(fx, fz);
    w.yaw = w.yaw === undefined ? want : w.yaw + Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * 0.15;
    w.p.group.rotation.y = w.yaw;
    w.grade = D.gradeAt(s) * w.dir;
  }
  return {
    // you: { s, d (your direction), walking, speed, pace, busy }
    tick(dt, you, say) {
      if (nextAt === null) nextAt = you.s + you.d * (120 + Math.random() * 220);
      const crowd = 1;
      if (!you.busy && (nextAt - you.s) * you.d <= 0 && live.length < 2) {
        const known = star && built(star) && !hiker(star).group.parent, id = known ? star : free();
        if (id !== null) {
          seed++;
          if (known) star = null; const behind = !known && Math.random() < 0.25, p = hiker(id), speed = behind ? 1.6 + Math.random() * 0.3 : 1.15 + Math.random() * 0.35;
          const w = { p, s: you.s + you.d * (behind ? -45 : 95), dir: behind ? you.d : -you.d, speed, side: 0.85, greeted: false, star: known ? id : null };
          scene.add(p.group); place(w); live.push(w);
        }
        nextAt = you.s + you.d * (300 + Math.random() * 700) / crowd; if (!star && (star = guest())) warm([star]);
      }
      greetT -= dt;
      for (let i = live.length - 1; i >= 0; i--) {
        const w = live[i]; if (w.hold && !you.busy) w.hold = false; const v = w.hold ? 0 : w.speed * (you.pace || 1);       // hold: stands and talks with you
        w.s += w.dir * v * dt / D.stretchAt(w.s);
        place(w);
        w.p.update(dt, { speed: v, grade: w.grade, load: 0.3 });
        const ahead = (w.s - you.s) * you.d;
        if (!w.greeted && Math.abs(ahead) < (w.star ? 24 : 4)) { w.greeted = true; if (w.star || greetT <= 0) { say(w.dir === you.d, w.star); greetT = 20; } }
        if (ahead < -70 || ahead > 160) { w.p.group.removeFromParent(); live.splice(i, 1); }
      }
    },
    reset() { for (const w of live) w.p.group.removeFromParent(); live.length = 0; nextAt = null; },
    expect(id) { star = id; warm([id]); },
    live, get count() { return live.length; },
    debug() { return live.map((w) => ({ s: w.s, dir: w.dir, pos: w.p.group.position.toArray().map((v) => +v.toFixed(2)), inScene: !!w.p.group.parent, vis: w.p.group.visible })); },
    gap(s) { return live.reduce((m, w) => Math.min(m, Math.abs(w.s - s)), 1e9); }
  };
}
