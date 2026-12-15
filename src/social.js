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
  const fireL = shelter.fire.position, yawG = G.rotation.y;
  const nPeople = eve ? 4 + Math.floor(R() * 5) : Math.floor(R() * 3), nTents = eve ? 4 + Math.floor(R() * 4) : Math.floor(R() * 2);
  // tents: round the back and sides, never in the middle of the trail side
  const tents = [], placed = [];
  for (let k = 0, tries = 0; k < nTents && tries < 40; tries++) {
    const a = Math.PI * (0.15 + R() * 1.7) + Math.PI / 2, r = 5 + R() * 6, lx = Math.cos(a) * r, lz = -2 - Math.abs(Math.sin(a)) * r * 0.9 + 1;
    if (placed.some(([x, z]) => Math.hypot(x - lx, z - lz) < 3.2)) continue;
    placed.push([lx, lz]);
    const w = world(lx, 0, lz), t = tent(TENT_COLORS[Math.floor(R() * TENT_COLORS.length)], R);
    t.position.set(w.x, groundH(w.x, w.z), w.z); t.rotation.y = yawG + R() * 6.28; group.add(t); tents.push(t); k++;
  }
  // people, in a ring round the fire facing it
  const queue = [];
  for (let i = 0; i < nPeople; i++) {
    const a = (i / nPeople) * Math.PI * 2 + R() * 0.5, r = 1.5 + R() * 0.5, lx = fireL.x + Math.cos(a) * r, lz = fireL.z + Math.sin(a) * r;
    queue.push({ id: 20 + Math.floor(R() * 40), lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28 });
  }
  const people = [];
  return {
    group, tents, people, count: nPeople, eve,
    tick(dt, t, night) {
      if (queue.length) {                                                // one new person per frame
        const q = queue.shift();
        try {
          const p = hiker(q.id); if (people.some((x) => x.p === p)) return;
          const w = world(q.lx, 0, q.lz); p.group.position.set(w.x, groundH(w.x, w.z), w.z); p.group.rotation.y = yawG + q.face; group.add(p.group);
          people.push({ p, ...q });
        } catch (e) { console.warn('shelter hiker', e); }
      }
      for (const o of people) o.p.update(dt, { speed: 0, talk: Math.sin(t * 0.7 + o.phase) > 0.4 });
      for (const tt of tents) tt.userData.mat.emissiveIntensity = night * 0.9;
    },
    dispose() {
      for (const o of people) o.p.group.removeFromParent();              // the people are cached for reuse
      group.traverse((o) => { if (o.isMesh && o.geometry && !o.parent?.isSkinnedMesh) { try { if (o.geometry.type === 'SphereGeometry' || o.geometry.type === 'BoxGeometry') o.geometry.dispose(); } catch (e) {} } });
      scene.remove(group);
    }
  };
}
