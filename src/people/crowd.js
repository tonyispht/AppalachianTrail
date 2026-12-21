// Other hikers: the friends you keep meeting, and strangers who pass you on the trail.
import { Person } from './person.js';
import { NAMED, NAMED_PACKS, randomHiker } from './looks.js';

const cache = new Map();
const NPC = { res: 256, skinRes: 512 };
// a hiker by name ('moss') or by number (a stranger); built once and reused
export function hiker(id) {
  if (cache.has(id)) { const p = cache.get(id); p.group.removeFromParent(); return p; }
  const spec = typeof id === 'string' ? { look: NAMED[id], pack: NAMED_PACKS[id] } : randomHiker(id);
  const p = new Person(spec.look, { ...NPC, pack: spec.pack });
  p.id = id; cache.set(id, p);
  return p;
}
export const built = (id) => cache.has(id);
// build a few people while the game is idle, so meeting them never stutters
export function warm(ids) {
  const todo = ids.filter((id) => !cache.has(id));
  const next = () => { const id = todo.shift(); if (id === undefined) return; try { hiker(id); } catch (e) { console.warn(e); } setTimeout(next, 700); };
  setTimeout(next, 1500);
}

// strangers walking the other way (and now and then someone faster from behind)
export function makePassers({ D, scene, groundH }) {
  const live = [], P = {}, A = {}, B = {};
  let nextAt = null, seed = 1, greetT = 0;
  const STRANGERS = 7;
  warm([...Array(STRANGERS)].map((_, i) => i + 1).concat(['moss', 'tinman', 'juniper', 'biscuit']));
  const free = () => { for (let i = 1; i <= STRANGERS; i++) { const id = ((seed + i) % STRANGERS) + 1; if (built(id) && !live.some((w) => w.p.id === id)) return id; } return null; };
  function place(w) {
    const s = Math.max(0, Math.min(D.TOTAL_M, w.s));
    D.pathPos(s, P); D.pathPos(Math.max(0, s - 2), A); D.pathPos(Math.min(D.TOTAL_M, s + 2), B);
    const len = Math.hypot(B.x - A.x, B.z - A.z) || 1, fx = (B.x - A.x) / len * w.dir, fz = (B.z - A.z) / len * w.dir;
    // keep to the right of the path as you pass
    const x = P.x - fz * w.side, z = P.z + fx * w.side;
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
        const id = free();
        if (id !== null) {
          seed++;
          const behind = Math.random() < 0.25, p = hiker(id), speed = behind ? 1.6 + Math.random() * 0.3 : 1.15 + Math.random() * 0.35;
          const w = { p, s: you.s + you.d * (behind ? -45 : 95), dir: behind ? you.d : -you.d, speed, side: 0.85, greeted: false };
          scene.add(p.group); place(w); live.push(w);
        }
        nextAt = you.s + you.d * (300 + Math.random() * 700) / crowd;
      }
      greetT -= dt;
      for (let i = live.length - 1; i >= 0; i--) {
        const w = live[i], v = w.speed * (you.pace || 1);
        w.s += w.dir * v * dt;
        place(w);
        w.p.update(dt, { speed: v, grade: w.grade, load: 0.3 });
        const ahead = (w.s - you.s) * you.d;
        if (!w.greeted && Math.abs(ahead) < 4) { w.greeted = true; if (greetT <= 0) { say(); greetT = 20; } }
        if (ahead < -70 || ahead > 160) { w.p.group.removeFromParent(); live.splice(i, 1); }
      }
    },
    reset() { for (const w of live) w.p.group.removeFromParent(); live.length = 0; nextAt = null; },
    get count() { return live.length; },
    debug() { return live.map((w) => ({ s: w.s, dir: w.dir, pos: w.p.group.position.toArray().map((v) => +v.toFixed(2)), inScene: !!w.p.group.parent, vis: w.p.group.visible })); },
    gap(s) { return live.reduce((m, w) => Math.min(m, Math.abs(w.s - s)), 1e9); }
  };
}
// a few hikers have heard about Hypno
export const HYPNO_LINES = ['“Hey, you\'re Hypno! I saw you hypnotize a guy on the trail to forget his own name. So cool.”', '“Wait, Hypno? I watched you make a hiker forget his own name. Unreal.”', '“Hypno! Best thing I\'ve seen out here: you making someone forget their name.”', '“Is that Hypno? That trick where he forgot his own name had me cracking up all day.”'];
export const GREETINGS = ['“Morning!”', '“Happy trails!”', '“Nice day for it.”', '“Water\'s flowing at the next spring.”', '“Long climb ahead. Worth it.”', '“Hey there!”', '“Enjoy the view up top.”', '“Watch the rocks, they\'re slick.”'];
