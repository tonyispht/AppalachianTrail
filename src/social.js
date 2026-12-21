// Life at a shelter: hikers standing round the fire and tents pitched around the clearing.
// Evenings are busy (shelters fill up), midday is quiet. Everyone is built lazily, one person per frame.
import * as THREE from 'three';
import { hiker } from './people/crowd.js';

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

function tent(color, R) {
  const g = new THREE.Group(), w = 1.05 + R() * 0.25, l = 2.0 + R() * 0.4;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffb050, emissiveIntensity: 0 }));
  body.scale.set(w, 0.95, l / 2); body.castShadow = true; g.add(body);
  const fly = new THREE.Mesh(new THREE.BoxGeometry(w * 1.6, 0.03, l * 0.55), new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 }));
  fly.position.set(0, 0.01, l * 0.65); g.add(fly);
  g.userData.mat = body.material;
  return g;
}

// shelter: the object buildShelter returned; hour: time of day; groundH: terrain height; seed: for variety
export function makeSocial(scene, shelter, hour, groundH, seed = 1, friends = []) {
  const R = rng(Math.round(shelter.data.m * 10) + seed * 17), eve = isEvening(hour), G = shelter.G;
  const group = new THREE.Group(); scene.add(group);
  const world = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z));
  G.updateMatrixWorld(true);
  const fireL = shelter.fire.position, yawG = G.rotation.y, dm = shelter.dims || { W2: 6, Dp: 4, off: 10, r: 12 };
  const nPeople = eve ? 5 + Math.floor(R() * 5) : Math.floor(R() * 3), nTents = eve ? 7 + Math.floor(R() * 6) : Math.floor(R() * 3);
  // tents all round the shelter: sides and back, plus the open ground between the yard and the trail, never on the trail itself
  const hw = dm.W2 / 2, hd = dm.Dp / 2, R0 = dm.r + 2;
  const keep = [[0.3, hd + 2.6, 3.4], [-hw - 1.7, 2.4, 2.6], [hw + 1.6, -2.6, 2.4]];          // fire, table, privy
  const inShelter = (x, z) => Math.abs(x) < hw + 1.8 && z > -hd - 2.2 && z < hd + 1.2;
  const tents = [], placed = [];
  for (let k = 0, tries = 0; k < nTents && tries < 400; tries++) {
    const lx = (R() * 2 - 1) * R0, lz = -R0 + R() * (R0 + dm.off - 5.5);
    if (Math.hypot(lx, lz) > R0 || lz > dm.off - 5.5 || inShelter(lx, lz)) continue;
    if (keep.some(([x, z, r]) => Math.hypot(x - lx, z - lz) < r)) continue;
    if (placed.some(([x, z]) => Math.hypot(x - lx, z - lz) < 3.5)) continue;
    const w = world(lx, 0, lz), gy = groundH(w.x, w.z);
    if (Math.abs(gy - G.position.y) > 0.9) continue;                      // not on a slope
    placed.push([lx, lz]);
    const tt = tent(TENT_COLORS[Math.floor(R() * TENT_COLORS.length)], R);
    tt.position.set(w.x, gy, w.z); tt.rotation.y = yawG + Math.atan2(-lx, -lz) + (R() - 0.5) * 1.4; group.add(tt);
    tt.userData.door = world(lx + Math.sin(tt.rotation.y - yawG) * 1.6, 0, lz + Math.cos(tt.rotation.y - yawG) * 1.6);
    tents.push(tt); k++;
  }
  // people, in a ring round the fire facing it; each has a bedtime, goes to their own tent and is gone until morning
  const queue = [];
  for (let i = 0; i < nPeople; i++) {
    const a = (i / nPeople) * Math.PI * 2 + R() * 0.5, r = 1.5 + R() * 0.5, lx = fireL.x + Math.cos(a) * r, lz = fireL.z + Math.sin(a) * r;
    queue.push({ id: 20 + Math.floor(R() * 40), lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 19.6 + R() * 4.4, wake: 30.2 + R() * 1.3, tent: i < tents.length ? tents[i] : null });
  }
  friends.forEach((id, i) => { const a = 0.7 + i * 1.3, lx = fireL.x + Math.cos(a) * 2.15, lz = fireL.z + Math.sin(a) * 2.15; queue.unshift({ id, lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 21.5, wake: 30.2, tent: tents[tents.length - 1 - i] || null }); });     // your tramily
  const people = [];
  const evOf = (h) => (h >= 12 ? h : h + 24);                               // hours since noon, so midnight is 24
  return {
    group, tents, people, count: nPeople, eve,
    tick(dt, t, night, hour = 20) {
      if (queue.length) {                                                // one new person per frame
        const q = queue.shift();
        try {
          const p = hiker(q.id); if (people.some((x) => x.p === p)) return;
          const w = world(q.lx, 0, q.lz); p.group.position.set(w.x, groundH(w.x, w.z), w.z); p.group.rotation.y = yawG + q.face; group.add(p.group);
          const o = { p, ...q, home: { x: w.x, z: w.z }, state: 'fire' };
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
            const st = Math.min(d, v * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; g.position.y = groundH(g.position.x, g.position.z);
          }
        }
        o.p.update(dt, { speed: v, load: v ? 0.3 : 0, talk: !v && Math.sin(t * 0.7 + o.phase) > 0.4 });
      }
      for (const tt of tents) tt.userData.mat.emissiveIntensity = night * 0.9;
    },
    dispose() {
      for (const o of people) o.p.group.removeFromParent();              // the people are cached for reuse
      group.traverse((o) => { if (o.isMesh && o.geometry && !o.parent?.isSkinnedMesh) { try { if (o.geometry.type === 'SphereGeometry' || o.geometry.type === 'BoxGeometry') o.geometry.dispose(); } catch (e) {} } });
      scene.remove(group);
    }
  };
}
