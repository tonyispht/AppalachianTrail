// Life at a shelter: hikers standing round the fire and tents pitched around the clearing.
// Evenings are busy (shelters fill up), midday is quiet. Everyone is built lazily, one person per frame.
import { onRoad } from './world.js';
import * as THREE from 'three';
import { hiker, built, spare } from './people/crowd.js';
import { Kit, tentAt, mats } from './build.js';
import { seatLog } from './sitting.js';
import { holdUke } from './ukulele.js';

const rng = (seed) => { let s = (seed * 9301 + 49297) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const TENT_COLORS = [0x3d6b4f, 0xc8742a, 0x3b5f8a, 0x8a3b3b, 0x6b6b3b, 0x7a4f8a, 0xd9b53a, 0x4a4a52];
export const isEvening = (h) => h >= 16.5 || h < 8;
export const CHAT = [
  '“Is that your first hundred miles? Don\'t worry, your feet toughen up.”',
  '“Anyone know if the spring up the trail is running?”',
  '“I did thirty today. Never again. Okay, tomorrow again.”',
  '“Great place for a fire. Pass the peanut butter.”',
  '“There\'s a hostel in the next town with pancakes. Real ones.”',
  '“Heard a bear got a bag two shelters back. Hang yours.”',
  '“My trail name is Soggy. Don\'t ask.”',
  '“Look at that sky. This is why we do it.”',
  '“I\'m going to sleep by eight. Every night I say that.”',
  '“How many miles to the next shelter? I stopped believing the guidebook.”',
  '“Tell me about your pack. Is it as heavy as it looks?”',
  '“A thru-hiker ahead of us is running the whole trail in under six weeks. Unreal.”'
];

// back-and-forth campfire conversations: A, B and C are filled with trail names
const NAMES = ['Soggy', 'Two Socks', 'Pebbles', 'Sunrise', 'Ranger Rick', 'Mac & Cheese', 'Tumbleweed', 'Biscuit', 'Half Pint', 'Duct Tape', 'Moonpie', 'Sherpa', 'Lil Bear', 'Granola', 'Wrongway', 'Switchback'];
export const TALK = [
  [['A', 'What are you cooking? That smells unreal.'], ['B', 'Ramen with a whole bag of tortilla chips crushed in. Don\'t knock it.'], ['A', 'No judgment. I put peanut butter in my oatmeal and cry happy tears.'], ['B', 'Trade you a spoonful of chips for a spoonful of peanut butter?'], ['A', 'Deal.']],
  [['A', 'Did you see the bear back near the last water source?'], ['B', 'Saw the back end of one. Never ran faster uphill in my life.'], ['A', 'Mine just stood there and ate blackberries. Looked at me like I was in his way.'], ['B', 'Rude. Also, hang your food tonight.']],
  [['A', 'You know B? Carried a stranger\'s pack two miles when she twisted her ankle.'], ['B', 'Anyone would have.'], ['A', 'Nope. I walked right past her at first and felt terrible. You didn\'t.'], ['B', 'Pay it forward, that\'s the whole trail.']],
  [['A', 'Heard an owl last night. Sounded like it was asking who cooks for you.'], ['B', 'Barred owl! I lay awake grinning at it.'], ['A', 'Then a whippoorwill started up and I gave up on sleep.']],
  [['A', 'Best trail meal you\'ve had so far?'], ['B', 'A hiker box cheeseburger at the last hostel. Then a second one.'], ['A', 'Mine was a gas station burrito at mile zero. I think about it daily.'], ['B', 'The bar is very low and I love it.']],
  [['A', 'Saw a rattlesnake sunning on a rock today.'], ['B', 'How close?'], ['A', 'Close enough to apologize to it. It was very polite about it.'], ['B', 'Snakes never read the guidebook. They just live there.']],
  [['A', 'C is the reason I made it over that big climb today.'], ['B', 'The one with the endless jokes?'], ['A', 'Same one. Told me the worst puns for six miles. I forgot I was tired.'], ['B', 'Good people out here.']],
  [['A', 'My feet hurt less today. Is that a lie the trail tells?'], ['B', 'No, that\'s real. Week two, your body gives up arguing.'], ['A', 'Then I\'m getting a second dinner as a reward.']],
  [['A', 'A fox stole half my tortilla while I was filtering water.'], ['B', 'Ha! A deer licked my trekking pole for the salt.'], ['A', 'This place is a zoo with better views.']],
  [['A', 'Anyone have a spare lighter? Mine died.'], ['B', 'Take mine, I have three. Don\'t ask.'], ['A', 'You\'re a legend. What\'s your name again?'], ['B', 'Right now? Lighter Guy.']],
  [['A', 'Okay, hot take: the best part of the day is taking off your shoes.'], ['B', 'Second best. First is the first sip of cold spring water.'], ['A', 'I will not be taking questions.']],
  [['A', 'Salamander on the trail this morning. Orange, tiny, absolutely unbothered.'], ['B', 'Red efts! They come out after rain. I stood there for ten minutes.'], ['A', 'Best ten minutes of my week.']],
  [['A', 'Do you ever think about how many people have sat at this very fire?'], ['B', 'All the time. Somebody wrote a poem in the logbook here. It was terrible and perfect.'], ['A', 'Maybe we write a worse one tonight.']],
  [['A', 'Trail magic at the road crossing today. Ice cold sodas!'], ['B', 'I got there as the cooler was empty. Heartbreak.'], ['A', 'Here, I saved you one. I\'m not a monster.'], ['B', 'You\'re my favorite hiker.']]
];
const pickN = (n) => { const a = [...NAMES].sort(() => Math.random() - 0.5); return a.slice(0, n); };
// returns [[speaker, line], ...] for one conversation
export function fireTalk() {
  const [a, b, c] = pickN(3), t = TALK[Math.floor(Math.random() * TALK.length)];
  const nm = { A: a, B: b, C: c };
  return t.map(([w, line]) => [nm[w], line.replace(/\bB\b/g, b).replace(/\bC\b/g, c)]);
}

let lit = null;                                             // tents with somebody awake inside glow after dark
function tent(color, R) {
  const g = new THREE.Group(), K = new Kit(Math.floor(R() * 1e6)); K.frame.identity(); tentAt(K, color, R() < 0.35 ? 1 : 0); lit ||= mats().tent.clone(); lit.onBeforeCompile = mats().tent.onBeforeCompile; lit.customProgramCacheKey = mats().tent.customProgramCacheKey;
  K.build(R() < 0.45 ? { ...mats(), tent: lit } : mats(), g); return g;
}

// shelter: the object buildShelter returned; hour: time of day; groundH: terrain height; seed: for variety
export function makeSocial(scene, shelter, hour, groundH, seed = 1, friends = [], tune = null) {
  const R = rng(Math.round(shelter.data.m * 10) + seed * 17), eve = isEvening(hour), G = shelter.G;
  const group = new THREE.Group(); scene.add(group);
  const world = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z));
  G.updateMatrixWorld(true);
  const fireL = shelter.fire.position, yawG = G.rotation.y, dm = shelter.dims || { W2: 6, Dp: 4, off: 10, r: 12 };
  const nPeople = eve ? 5 + Math.floor(R() * 5) : Math.floor(R() * 3), nTents = eve ? 7 + Math.floor(R() * 6) : Math.floor(R() * 3);
  // tents all round the shelter: sides and back, plus the open ground between the yard and the trail, never on the trail itself
  const hw = dm.W2 / 2, hd = dm.Dp / 2, R0 = dm.r + 2;
  const keep = [[0.3, hd + 2.6, 3.4], [-hw - 1.7, 2.4, 2.6], [hw + 1.6, -2.6, 2.4], [-hw - 1.9, -1.7, 2.2]];          // fire, table, privy, bear box
  const inShelter = (x, z) => Math.abs(x) < hw + 1.8 && z > -hd - 2.2 && z < hd + 1.2;
  const tents = [], placed = [];
  for (let k = 0, tries = 0; k < nTents && tries < 400; tries++) {
    const lx = (R() * 2 - 1) * R0, lz = -R0 + R() * (R0 + dm.off - 5.5);
    if (Math.hypot(lx, lz) > R0 || lz > dm.off - 5.5 || inShelter(lx, lz)) continue;
    if (keep.some(([x, z, r]) => Math.hypot(x - lx, z - lz) < r)) continue;
    if (placed.some(([x, z]) => Math.hypot(x - lx, z - lz) < 3.5)) continue;
    const w = world(lx, 0, lz), gy = groundH(w.x, w.z);
    if (Math.abs(gy - G.position.y) > 0.9 || onRoad(w.x, w.z, 2)) continue;                      // not on a slope, nor on a road (AT-54)
    placed.push([lx, lz]);
    const tt = tent(TENT_COLORS[Math.floor(R() * TENT_COLORS.length)], R);
    tt.position.set(w.x, gy, w.z); tt.rotation.y = yawG + Math.atan2(-lx, -lz) + (R() - 0.5) * 1.4; group.add(tt);
    tt.userData.door = world(lx + Math.sin(tt.rotation.y - yawG) * 1.6, 0, lz + Math.cos(tt.rotation.y - yawG) * 1.6);
    tents.push(tt); k++;
  }
  // people, in a ring round the fire facing it; each has a bedtime, goes to their own tent and is gone until morning
  const queue = []; let cool = 0;
  for (let i = 0; i < nPeople; i++) {
    const a = (i / nPeople) * Math.PI * 2 + R() * 0.5, r = 1.5 + R() * 0.5, lx = fireL.x + Math.cos(a) * r, lz = fireL.z + Math.sin(a) * r;
    queue.push({ id: 20 + Math.floor(R() * 40), lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 19.6 + R() * 4.4, wake: 30.2 + R() * 1.3, tent: i < tents.length ? tents[i] : null });
  }
  friends.forEach((id, i) => { const a = 0.7 + i * 1.3, lx = fireL.x + Math.cos(a) * 2.15, lz = fireL.z + Math.sin(a) * 2.15; queue.unshift({ id, mate: 1, lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 21.5, wake: 30.2, tent: tents[tents.length - 1 - i] || null }); });     // your tramily
  // some evenings somebody has carried a ukulele all this way (Biscuit always has)
  const lute = eve ? queue.find((q) => q.id === 'biscuit') || (queue.length > 2 && R() < 0.45 ? queue[Math.floor(R() * queue.length)] : null) : null; if (lute) { lute.uke = true; lute.next = 4 + R() * 8; lute.bed = Math.max(lute.bed, 21.6); }
  const people = [];
  // everybody has a place of their own, an arm's length from the next: campers turn up one by one, and one used to land on the seat you had taken (owner's report, 2026-12-29)
  const ROOM = 0.95; let yours = null; const spot = (q) => { const w = world(q.lx, 0, q.lz); return { x: w.x, z: w.z }; };
  function settle(q, others) {
    const free = (p) => (!yours || Math.hypot(p.x - yours.x, p.z - yours.z) >= ROOM) && others.every((o) => { const s = o.home || spot(o); return Math.hypot(p.x - s.x, p.z - s.z) >= ROOM; }); if (free(spot(q))) return false;
    const a0 = Math.atan2(q.lz - fireL.z, q.lx - fireL.x), was = [q.lx, q.lz]; for (const r of [1.8, 2.15, 2.75]) for (let k = 0; k < 25; k++) { const a = a0 + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.25; q.lx = fireL.x + Math.cos(a) * r; q.lz = fireL.z + Math.sin(a) * r; if (free(spot(q))) { q.face = Math.atan2(fireL.x - q.lx, fireL.z - q.lz); return true; } }
    [q.lx, q.lz] = was; return false;
  }
  queue.forEach((q, i) => settle(q, queue.slice(0, i)));
  // walkers go round the fire, the people sitting there and you
  function round(g, me) { const f = world(fireL.x, 0, fireL.z); for (const [x, z, r] of [[f.x, f.z, 1.05], ...(yours ? [[yours.x, yours.z, 0.75]] : []), ...people.filter((o) => o !== me && o.state === 'fire').map((o) => [o.p.group.position.x, o.p.group.position.z, 0.7])]) { const dx = g.position.x - x, dz = g.position.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { const side = 0.6 * (r - d), k = r / d; g.position.x = x + dx * k - dz / d * side; g.position.z = z + dz * k + dx / d * side; } } }
  const evOf = (h) => (h >= 12 ? h : h + 24);                               // hours since noon, so midnight is 24
  return {
    group, tents, people, count: nPeople, eve,
    places: () => [...queue.map(spot), ...people.map((o) => o.home)],
    /** you sit here: whoever has, or was going to have, this place takes another */
    clearOf(at) { yours = at; for (const q of queue) settle(q, [...people, ...queue.filter((o) => o !== q)]); for (const o of people) { if (!settle(o, [...people.filter((x) => x !== o), ...queue])) continue; o.home = spot(o); if (o.state === 'fire') { const g = o.p.group; g.position.set(o.home.x, groundH(o.home.x, o.home.z), o.home.z); g.rotation.y = yawG + o.face; } if (o.log) { o.log.dispose(); o.log = seatLog(group, { x: o.home.x, y: groundH(o.home.x, o.home.z), z: o.home.z, yaw: yawG + o.face }, o.p.height); } } },
    uke: () => people.some((o) => o.uke && o.state === 'fire'), encore() { for (const o of people) if (o.uke) o.next = 0; },
    /** here: you have arrived. Until then your hiking partners walk with you (moments.js), and there is only one body of each: seated here as well, they floated along the trail sitting, without a pack (AT-20) */
    tick(dt, t, night, hour = 20, here = true) {
      if (!here) for (let i = people.length - 1; i >= 0; i--) { const o = people[i]; if (!o.mate) continue; people.splice(i, 1); o.p.stow(false); o.p.gait.sit = 0; holdUke(o.p, false); o.log?.dispose(); o.p.group.removeFromParent(); o.p.group.visible = true; const { p, home, state, sits, log, ...q } = o; queue.push(q); }
      const turn = here ? 0 : queue.findIndex((q) => !q.mate);
      if (queue.length && turn >= 0 && (cool -= dt) <= 0) {                           // somebody already made is free to place; making a new one takes a moment, so those are spaced out
        const q = queue.splice(turn, 1)[0];
        try {
          if (!built(q.id)) { const f = typeof q.id === 'number' ? spare() : null; if (f !== null) q.id = f; else cool = 1.6; }
          const p = hiker(q.id); if (people.some((x) => x.p === p)) return;
          const w = world(q.lx, 0, q.lz); p.group.position.set(w.x, groundH(w.x, w.z), w.z); p.group.rotation.y = yawG + q.face; group.add(p.group);
          const o = { p, ...q, home: { x: w.x, z: w.z }, state: 'fire' }; o.sits = o.uke || Math.sin(o.phase * 7.3) > -0.88;          // most sit on a log, a few stand
          if (o.sits) { o.log = seatLog(group, { x: w.x, y: groundH(w.x, w.z), z: w.z, yaw: yawG + o.face }, p.height); p.gait.sit = 1; }
          if (eve && evOf(hour) >= o.bed && evOf(hour) < o.wake) { o.state = 'bed'; p.group.visible = false; }
          people.push(o);
        } catch (e) { console.warn('shelter hiker', e); }
      }
      const ev = evOf(hour);
      for (const o of people) {
        const want = eve && ev >= o.bed && ev < o.wake ? 'bed' : 'fire', g = o.p.group;
        const bedAt = o.tent ? o.tent.userData.door : world(0, 0, 0);
        if (want === 'bed' && (o.state === 'fire' || o.state === 'toFire')) o.state = 'toBed';
        if (want === 'fire' && (o.state === 'bed' || o.state === 'toBed')) {
          if (o.state === 'bed') { g.position.set(bedAt.x, groundH(bedAt.x, bedAt.z), bedAt.z); g.visible = true; }
          o.state = 'toFire';
        }
        if (o.state === 'bed') continue;
        let v = 0;
        if (o.state === 'toBed' || o.state === 'toFire') {
          const tx = o.state === 'toBed' ? bedAt.x : o.home.x, tz = o.state === 'toBed' ? bedAt.z : o.home.z;
          const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
          if (d < 0.35) {
            if (o.state === 'toBed') { o.state = 'bed'; g.visible = false; continue; }
            o.state = 'fire'; g.rotation.y = yawG + o.face;
          } else {
            v = 1.35; g.rotation.y = Math.atan2(dx, dz);
            const st = Math.min(d, v * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; if (d > 0.9) round(g, o); g.position.y = groundH(g.position.x, g.position.z);
          }
        }
        const plays = !!o.uke && !v && o.state === 'fire'; if (plays && tune && (o.next -= dt) <= 0) { const sec = tune(g.position); o.next = sec ? sec + 6 + Math.random() * 16 : 3; }
        o.p.stow(true); o.p.update(dt, { play: plays ? 1 : 0, sit: o.sits && !v && o.state === 'fire' ? 1 : 0, speed: v, load: v ? 0.3 : 0, talk: !v && Math.sin(t * 0.7 + o.phase) > 0.4 }); if (o.uke) holdUke(o.p, plays);
      }
      if (lit) lit.emissiveIntensity = night * (hour > 22.6 || hour < 5 ? 0.03 : 0.55);
    },
    dispose() {
      for (const o of people) { o.p.stow(false); o.p.gait.sit = 0; holdUke(o.p, false); o.log?.dispose(); o.p.group.removeFromParent(); }              // the people are cached for reuse
      for (const tt of tents) tt.traverse((o) => o.geometry?.dispose());
      scene.remove(group);
    }
  };
}
