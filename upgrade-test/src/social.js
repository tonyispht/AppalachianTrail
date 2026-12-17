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
export function makeSocial(scene, shelter, hour, groundH, seed = 1) {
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
