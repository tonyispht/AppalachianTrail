// Sitting down at camp (same file in all four games): a log to sit on, the pack taken off, a mug in the hand.
import * as THREE from 'three';
import { Kit, mats } from './build.js';

// a short log lying across, so that its top is where a sitter's hips are. It stays where it was put; the sitter faces `yaw`.
export function seatLog(scene, at, h = 1.75, len = 0.78) {
  const g = new THREE.Group(), K = new Kit(Math.round(Math.abs(at.x * 13 + at.z * 7)) + 2), r = 0.2; K.frame.identity();
  K.log(0x6f5a42, len, r, new THREE.Matrix4().compose(new THREE.Vector3(0, h * 0.245 - r, -0.07), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Vector3(1, 1, 1)), 14);
  K.build(mats(), g); g.position.set(at.x, at.y, at.z); g.rotation.y = at.yaw; scene.add(g);
  return { group: g, dispose() { scene.remove(g); g.traverse((o) => o.geometry?.dispose()); } };
}

function mug() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xe9e4d4, roughness: 0.4 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.1, 14, 1, true), m); g.add(cup);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), m); bottom.rotation.x = Math.PI / 2; bottom.position.y = -0.05; g.add(bottom);
  const cof = new THREE.Mesh(new THREE.CircleGeometry(0.039, 14), new THREE.MeshStandardMaterial({ color: 0x2a160b, roughness: 0.2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.035; g.add(cof);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), m); handle.rotation.z = -Math.PI / 2; handle.position.x = 0.042; g.add(handle);
  return g;
}
function wrap() {          // a rolled tortilla, foil round the lower half
  const g = new THREE.Group(), T = new THREE.MeshStandardMaterial({ color: 0xdcbf8a, roughness: 0.9 }), F = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.35, metalness: 0.7, flatShading: true });
  const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.11, 5, 14), T); roll.position.y = 0.02; g.add(roll); const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.026, 0.085, 11, 3), F); foil.position.y = -0.035; g.add(foil); return g;
}
function bowl() {          // a cook pot with a spoon standing in it
  const g = new THREE.Group(), M = new THREE.MeshStandardMaterial({ color: 0x9a9ea2, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }), pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.056, 0.075, 18, 1, true), M); g.add(pot);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.056, 18), M); base.rotation.x = -Math.PI / 2; base.position.y = -0.037; g.add(base); const food = new THREE.Mesh(new THREE.CircleGeometry(0.058, 18), new THREE.MeshStandardMaterial({ color: 0xc99a5a, roughness: 1 })); food.rotation.x = -Math.PI / 2; food.position.y = 0.018; g.add(food);
  const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 0.15, 6), M); spoon.position.set(0.025, 0.07, 0); spoon.rotation.z = -0.45; g.add(spoon); return g;
}
// the mug rides in the right hand but always stays upright, tilting a little on each sip (called after person.update)
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion();
export const sipOf = (t) => Math.max(0, Math.sin(t * 0.6) - 0.85) / 0.15;
// what: 'mug', 'wrap' (lunch or a bar) or 'bowl'
export const biteOf = (t) => Math.max(0, Math.sin(t * 1.3) - 0.55) / 0.45;
export function holdMug(p, on, t, what = 'mug') {
  if (!on) { if (p.mug) p.mug.visible = false; return; }
  if (p.mug && (p.mug.userData.what || 'mug') !== what) { p.mug.removeFromParent(); p.mug.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); p.mug = null; }
  if (!p.mug) { p.mug = what === 'wrap' ? wrap() : what === 'bowl' ? bowl() : mug(); p.mug.userData.what = what; } if (p.mug.parent !== p.group) p.group.add(p.mug); p.mug.visible = true;
  const hand = p.bones['hand.R'], g = p.gait.arm.R.grip; p.group.updateMatrixWorld(true);
  hand.getWorldPosition(A); B.copy(g).applyQuaternion(hand.getWorldQuaternion(Q)); A.add(B); A.y += 0.015;
  p.mug.position.copy(p.group.worldToLocal(A)); if (what === 'mug') p.mug.rotation.set(-sipOf(t) * 0.5, 0.9, 0); else p.mug.rotation.set(what === 'wrap' ? -0.75 - biteOf(t) * 0.35 : -biteOf(t) * 0.25, 0.4, 0); p.mug.updateMatrixWorld(true);
}
