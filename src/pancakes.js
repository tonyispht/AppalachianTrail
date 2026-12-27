// Wrong Way's pancake stand at Trail Days (2026-12-27, owner's wish: he is legendary for it). The hiker is the ready-made "Wrong Way" from presets.js.
// The canopy, tables and signs are built into the festival by damascus.js (griddleStand); this file is what moves: the cook, his spatula, the pancake in the air, the steam.
import * as THREE from 'three';
import { Person } from './people/person.js';
import { presetById } from './presets.js';

export const GRID = { x: 0.1, y: 0.98, z: 0.72 };             // the middle of the griddle, seen from the stand
const FLIP = 3.4, UP = 1.05;                                  // seconds between flips, seconds in the air
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const cake = (r = 0.105) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, 0.017, 22), mat(0xe9c88c)); const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.019, 22), mat(0xb5712f)); g.add(a, top); return g; };

export function makePancakes(parent, at) {
  const g = new THREE.Group(); g.position.set(at.x, at.y, at.z); g.rotation.y = at.yaw; parent.add(g);
  const man = new Person(JSON.parse(JSON.stringify(presetById('wrongway').look)), { pack: { kind: 'none' }, res: 512, skinRes: 512 }); man.group.position.set(GRID.x + 0.16, 0, GRID.z - 0.66); g.add(man.group);
  const spat = new THREE.Group(), blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.12), mat(0xc9ccd0, { metalness: 0.7, roughness: 0.35 })), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), mat(0xc9ccd0, { metalness: 0.7, roughness: 0.35 })), grip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.13, 10), mat(0x2a1a12));
  grip.rotation.x = stem.rotation.x = Math.PI / 2; stem.position.z = 0.17; blade.position.z = 0.34; blade.position.y = -0.004; spat.add(grip, stem, blade); g.add(spat);
  const air = cake(), flat = [[-0.34, 0.1], [-0.36, -0.12], [-0.1, 0.12], [0.36, 0.11]].map(([x, z]) => { const c = cake(0.1); c.position.set(GRID.x + x, GRID.y + 0.012, GRID.z + z); g.add(c); return c; }); g.add(air);
  const puff = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return c; })());
  const steam = Array.from({ length: 6 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); s.userData.p = i / 6; g.add(s); return s; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), R = Math.PI / 180;
  let t = 0, high = 0, gone = false;
  const bend = (bone, a, up, el) => { bone[0].quaternion.copy(a.hang).premultiply(q0.setFromAxisAngle(X, -up * R)); bone[1].quaternion.copy(q0.setFromAxisAngle(a.elbowAxis, -el * R)).multiply(a.foreFix); };
  return {
    group: g, man,
    big() { high = 1; t = FLIP - 0.3; },                      // the show-off flip
    update(dt, open) {
      g.visible = open; if (!open || gone) return; t += dt; if (t > FLIP + UP) { t -= FLIP + UP; high = 0; }
      const k = t > FLIP ? (t - FLIP) / UP : -1, wind = Math.max(0, 1 - Math.abs(t - (FLIP + 0.05)) / 0.28), nudge = k < 0 ? Math.sin(t * 2.1) * 3 : 0, H = high ? 1.05 : 0.5;
      man.update(dt, { speed: 0, gaze: [0, k >= 0 ? 0.25 - Math.sin(k * Math.PI) * (high ? 0.9 : 0.55) : 0.4] });
      const A = man.gait.arm, B = man.bones; bend([B['upperarm.R'], B['forearm.R']], A.R, 24 + wind * 14, 70 + nudge + wind * 26); bend([B['upperarm.L'], B['forearm.L']], A.L, 6, 78);
      man.group.updateMatrixWorld(true); const hand = B['hand.R']; hand.getWorldPosition(v); w.copy(A.R.grip).applyQuaternion(hand.getWorldQuaternion(q1)); g.worldToLocal(v.add(w));
      const tx = GRID.x + 0.12, tz = GRID.z + 0.02, ty = GRID.y + 0.02 + wind * 0.16; spat.position.copy(v); w.set(tx, ty, tz); spat.lookAt(g.localToWorld(w)); const len = Math.hypot(tx - v.x, ty - v.y, tz - v.z); spat.scale.z = Math.min(1.7, Math.max(0.8, len / 0.34));
      if (k >= 0) { air.position.set(tx, ty + 0.01 + 4 * H * k * (1 - k), tz + 0.02); air.rotation.x = k * Math.PI * (high ? 4 : 2) + 0.0001; } else { air.position.set(tx + 0.0, GRID.y + 0.014, tz); air.rotation.x = 0; }
      for (const s of steam) { const p = s.userData.p = (s.userData.p + dt * 0.28) % 1; s.position.set(GRID.x + Math.sin(s.userData.p * 5 + s.id) * 0.12 + ((s.id % 5) - 2) * 0.13, GRID.y + 0.05 + p * 0.95, GRID.z); s.scale.setScalar(0.14 + p * 0.42); s.material.opacity = Math.sin(p * Math.PI) * 0.15; }
    },
    dispose() { gone = true; man.dispose(); g.removeFromParent(); g.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.geometry?.dispose(); }); puff.dispose(); }
  };
}
