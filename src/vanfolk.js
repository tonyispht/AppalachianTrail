// Who sits in Miss Janet's van: she herself at the open window, and her dog Dexter beside her with his head out, waiting to be petted (the owner's wish, 31 December 2026, from a photo of the two).
// Both are real. She is drawn kindly and simply; describe what they do and never invent quotes.
import * as THREE from 'three';
import { pet } from './beast.js';
import { hiker, warm, built } from './people/crowd.js';
import { NAMED, NAMED_PACKS } from './people/looks.js';

const ID = 'miss-janet';
NAMED[ID] = { ...JSON.parse(JSON.stringify(NAMED['dixie-hot'])), cm: 165, age: 64, size: 0.8, muscle: 0.3, face: 1, skin: '#efbfa4', freckles: 0.2, eyes: '#6f8c96', browColor: '#8a6a4a', lips: '#c9787a', blush: 0.3, fx: { smile: 1, mouthCorner: 0.6, cheeks: 0.5, headFat: 0.6, chinH: -0.2 }, overBraid: null,
  hair: { style: 'lowbun', len: 0.4, color: '#b98d5c', grey: 0.2 }, top: { kind: 'tee', color: '#2f4a7c', accent: '#263c66' }, bottom: { kind: 'jeans', color: '#33507a' }, hat: { kind: 'none' }, glasses: null, gloves: false };
NAMED_PACKS[ID] = { kind: 'none' };

// dark chocolate coat, white blaze, chest and paws, freckles on the white, and ears that hear a snack wrapper three states away
const DEXTER = { body: 0x3a2420, chest: 0xf1e9e2, legs: 0x3a2420, head: 0x3d2622, muzzle: 0x46302b, ears: 0x34201d, tail: 0x34201d, nose: 0x3b2826, collar: 0x15181c, ear: 'bat', earLen: 1.75, size: 0.98, snout: 0.8, fluff: 0.05,
  tint(q, { y, z, ax, ny, k, g, headZone, C, mix, sm, n3, x }) {
    const white = C(0xf1e9e2);
    if (k === 1) return z > g.ear[2] + 0.006 ? C(0xb07a72) : q;                                                                      // pink inside
    if (headZone) { const w = z > g.muzzle[0][2] + 0.01 ? 0.017 : 0.008; q = ax < 0.03 && y < g.jaw[0][1] ? mix(C(0x46302b), white, 0.25) : z > g.muzzle[0][2] ? C(0x46302b) : C(0x3d2622); return mix(q, white, (1 - sm(w * 0.7, w * 1.4, ax)) * sm(g.head[2] + 0.02, g.head[2] + 0.05, z) * sm(0.02, 0.35, ny)).clone(); }
    if (y < 0.1) return white;                                                                                                          // socks
    const front = sm(0.12, 0.2, z) * sm(0.55, 0.15, ny) * (1 - sm(0.075, 0.115, ax)); return mix(q, n3(x * 14, y * 14, z * 14) > 0.8 && y < 0.6 ? C(0xb9a49c) : white, front).clone();
  } };

let dex = null, dexIn = null;      // one Dexter: he goes from van to van
export function dexter() {      // also called while the game loads: making him takes a moment
  if (dex) return dex; dex = pet('dexter', DEXTER); if (dex.tongue) dex.tongue.visible = false;
  const lime = new THREE.MeshStandardMaterial({ color: 0xb9cc33, roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.6 }), steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.3, metalness: 0.6 }), put = (geo, m, p, s, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (s) o.scale.set(...s); if (r) o.rotation.set(...r); o.castShadow = true; dex.b.chest.add(o); };
  put(new THREE.SphereGeometry(1, 20, 14), lime, [0, -0.035, 0.115], [0.112, 0.118, 0.085], [-0.35, 0, 0]);      // the harness: a plate on the chest and a strap behind the front legs
  put(new THREE.TorusGeometry(0.142, 0.011, 8, 30), lime, [0, -0.03, -0.075], [0.92, 1.08, 2.4]); put(new THREE.TorusGeometry(0.02, 0.004, 6, 16), steel, [0, -0.02, 0.203], null, [-0.3, 0, 0]); put(new THREE.BoxGeometry(0.05, 0.03, 0.012), dark, [0, 0.055, 0.183], null, [-0.75, 0, 0]);
  return dex;
}
const clampA = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = new THREE.Vector3();

// van: the group of janetVan(side); you(): where the hiker is, so that both can look at them
export function vanFolk(van, side) {
  let p = null, t = Math.random() * 9, happy = 0, wave = 0, gone = false;
  const D = dexter(); van.add(D.group); dexIn = van; D.group.position.set(side * 0.70, 0.93, 1.27); D.group.rotation.set(0, side * (Math.PI / 2 - 0.12), 0);
  if (!built(ID)) warm([ID]);
  const sit = () => { if (p || !built(ID)) return; const q = hiker(ID); p = q; p.stow?.(true); van.add(p.group); p.group.position.set(side * 0.46, 0.60, 0.74); p.group.rotation.set(0, side * 0.85, 0); };
  const toward = (o, base) => { const c = van.userData.you; if (!c) return 0; V.set(c.x, c.y, c.z); van.worldToLocal(V); return clampA(Math.atan2(V.x - o.position.x, V.z - o.position.z) - base); };
  const f = {
    pet() { happy = 4; }, get janet() { return p; }, get dexter() { return D; },
    tick(dt) {
      if (gone) return; const c = van.userData.you, far = !c || Math.hypot(c.x - van.position.x, c.z - van.position.z) > 70; if (dexIn === van) D.group.visible = !far; sit(); if (p) p.group.visible = !far; if (far) return;
      t += dt; happy = Math.max(0, happy - dt); const h = happy > 0 ? 1 : 0;
      if (dexIn === van) D.update(dt, { pose: 'stand', speed: 0, wag: h ? 1 : 0.45, happy: h, lookY: Math.max(-0.9, Math.min(0.9, toward(D.group, D.group.rotation.y))) * 0.8 + Math.sin(t * 0.5) * 0.15, tilt: h ? Math.sin(t * 3) * 0.7 : Math.sin(t * 0.29) > 0.8 ? 0.8 : 0, alert: 0.6 }, 2);
      if (p) p.update(dt, { speed: 0, sit: 1, gaze: [Math.max(-1.1, Math.min(1.1, toward(p.group, p.group.rotation.y))), 0.02 + Math.sin(t * 0.7) * 0.03] });
    },
    dispose() { gone = true; if (p) { p.group.removeFromParent(); p = null; } if (dexIn === van) { D.group.removeFromParent(); dexIn = null; } }
  };
  return f;
}
