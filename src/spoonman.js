// Jim "The Spoon Man" Tabor, the Barefoot Carver (a player's wish, AT-37; owner, 2027-01-01). A real trail angel from southern Pennsylvania who carves trail spoons and leaves them on the A.T. for hikers.
// Told only from what has been published (Outside, NPR, The Trek): carves since 2009, left the first spoon in 2011 near his home in Mont Alto, goes barefoot. He is shy and hides his face from cameras,
// so there is no selfie here and his face is not copied. Describe what he does, never invent quotes, and keep his name out of news and ad pictures unless he says yes.
import * as THREE from 'three';
import { NAMED, NAMED_PACKS } from './people/looks.js';

const ID = 'spoonman', FROM = 1066, TO = 1104, GAP = 6 * 1609.344;      // the state line to Pine Grove Furnace
NAMED[ID] = { ...JSON.parse(JSON.stringify(NAMED.tinman)), cm: 176, sex: 'm', age: 58, skin: '#d9a887', size: 0.5, muscle: 0.35, hat: { kind: 'ranger', color: '#6d6650' }, glasses: null, beard: { style: 'none' }, hair: { style: 'short', len: 0.2, color: '#8d8579', grey: 0.6 },
  top: { kind: 'work', color: '#6f7a62', accent: '#59634f' }, bottom: { kind: 'cargos', color: '#6b6152' }, shoes: { kind: 'none' }, sockKind: 'noshow', gloves: false, gaiters: false };
NAMED_PACKS[ID] = { kind: 'none' };
export const isSpoon = (id) => id === ID;
// should he be the next to come along? Until you have his spoon he is met for sure somewhere in these 38 miles; after that only now and then
export function spoonNext(S, mi) {
  if (mi < FROM || mi > TO || S.fest || S.visit) return null; const d = S.jim; if (d && Math.abs(S.hiked - d.at) < GAP) return null; return Math.random() < (S.spoon ? 0.02 : 0.2) ? ID : null;
}
export function meetSpoonman({ G, st, ask, done, note }, w) {
  const again = !!st.jim?.n; st.jim = { n: (st.jim?.n || 0) + 1, at: st.hiked || 0 }; void w; if (!again) note('Met Jim “The Spoon Man” Tabor, the Barefoot Carver.');
  const about = '<p class="note">Our tribute to a real trail angel. He carves trail spoons by hand and has left them along the A.T. in Pennsylvania since 2011, for hikers to find. He did not take part in making this game.</p>', bye = ['🥾 Thank him and walk on', () => done(['You wave goodbye', 'bare feet make hardly any sound on the trail'])];
  if (st.spoon) return ask('🥄 The Spoon Man', `<p>Jim Tabor again, barefoot as ever. You show him that his spoon is still with you, a little darker and a little smoother. That seems to make his day.</p>${about}`, [bye]);
  ask('🥄 The Spoon Man', `<p>It is Jim Tabor, known out here as the Spoon Man and the Barefoot Carver. He is shy, and there is nothing on his feet. He reaches into his bag and holds out a small wooden spoon, carved by hand, just the right size for a hiker.</p>${about}`, [
    ['🥄 Take the spoon', () => { st.spoon = { day: Math.floor(st.day), mi: +(st.s / 1609.344).toFixed(1) }; st.energy = Math.min(100, st.energy + 10); note('The Spoon Man gave me a spoon he carved himself. It goes the rest of the way with me.'); G.hangSpoon?.(); G.save(); done(['🥄 A hand-carved trail spoon', 'it hangs on your pack, and dinner will taste better']); }], bye]);
}
// the spoon on a cord at the side of the pack
export function hangSpoon(pack) {
  if (pack.getObjectByName('spoon')) return; const b = new THREE.Box3(), q = new THREE.Box3(); pack.traverse((o) => { if (o.isMesh && o.geometry && o.parent === pack) { o.geometry.computeBoundingBox(); o.updateMatrix(); b.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrix)); } }); if (b.isEmpty()) return;
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.7, side: THREE.DoubleSide }), cord = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 }); g.name = 'spoon';
  const P = [[0, 0.004], [0.02, 0.0045], [0.05, 0.0042], [0.085, 0.005], [0.1, 0.007]], stem = new THREE.Mesh(new THREE.LatheGeometry(P.map(([y, r]) => new THREE.Vector2(r, -y)), 10), wood); stem.scale.z = 0.7; const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.023, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), wood); bowl.rotation.x = Math.PI / 2; bowl.scale.set(0.86, 0.5, 1.28); bowl.position.y = -0.124;
  const loop = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.05, 5), cord); loop.position.y = 0.024; for (const o of [stem, bowl, loop]) { o.castShadow = true; g.add(o); } g.position.set(b.min.x * 0.55, b.min.y + (b.max.y - b.min.y) * 0.62, b.min.z - 0.014); g.rotation.set(0, Math.PI, 0.1); pack.add(g);
}
