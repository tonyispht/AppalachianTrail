// The cat hole (owner's wish, 2026-12-31; the same file in all four trail games): the hiker really digs, with a trowel or with a stick; a blur over the right parts while squatting;
// and a slow film of the view from there for whoever would rather look at that.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (u) => u * u * (3 - 2 * u), A = V(0, 0, 0), B = V(0, 0, 0), Q = new THREE.Quaternion(), UP = V(0, 1, 0);
// the tip of the tool over one stroke: [when, right, up, ahead of the hole's middle]. Trowel: in, lever back, lift, tip it out on the pile. Stick: stab and scrape, and now and then the dirt is pushed aside
const STROKE = { trowel: [[0, 0.02, 0.16, 0.02], [0.3, 0, -0.07, 0.05], [0.48, 0, -0.05, -0.05], [0.68, 0.14, 0.13, -0.02], [0.82, 0.27, 0.12, 0.02], [1, 0.02, 0.16, 0.02]], stick: [[0, 0.01, 0.07, 0.08], [0.22, 0, -0.04, 0.08], [0.5, 0, -0.03, -0.09], [0.62, 0.05, 0.03, -0.08], [0.78, 0.16, 0.02, 0], [1, 0.01, 0.07, 0.08]] };
const LEN = { trowel: 0.29, stick: 0.44 };

function trowel() {
  const g = new THREE.Group(), O = new THREE.MeshStandardMaterial({ color: 0xe2621b, roughness: 0.5 }), M = new THREE.MeshStandardMaterial({ color: 0xb9bdc0, roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide });
  const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.09, 4, 12), O); g.add(h); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), M); n.position.y = -0.082; g.add(n);
  const s = new THREE.PlaneGeometry(0.066, 0.19, 6, 8), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), v = (P.getY(i) + 0.095) / 0.19, w = v < 0.4 ? Math.sqrt(v / 0.4) : 1; P.setXYZ(i, x * w, P.getY(i), -0.016 + (x * x) * 14); } s.computeVertexNormals();
  const b = new THREE.Mesh(s, M); b.position.y = -0.195; g.add(b); return g;
}
function stick() {
  const g = new THREE.Group(), M = new THREE.MeshStandardMaterial({ color: 0x6b5138, roughness: 1 }), a = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, 0.52, 7, 5), M), P = a.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + Math.sin(P.getY(i) * 9) * 0.008); a.geometry.computeVertexNormals(); a.position.y = -0.2; g.add(a); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.09, 5), M); t.position.set(0.025, -0.06, 0.01); t.rotation.z = -0.8; g.add(t); return g;
}
/** the hole itself: k 0..1 how deep, fill() closes it */
export function makeHole(scene, x, z, yaw, groundH) {
  const g = new THREE.Group(), dirt = new THREE.MeshStandardMaterial({ color: 0x33241a, roughness: 1 }), R = (i) => { const v = Math.sin(i * 127.1 + x * 3.7) * 43758.5; return v - Math.floor(v); };
  const pit = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), new THREE.MeshBasicMaterial({ color: 0x120b06 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.022; g.add(pit);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 6, 22), dirt); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.012; { const P = rim.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * (0.6 + R(i) * 0.9)); rim.geometry.computeVertexNormals(); } g.add(rim);
  const pg = new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), PP = pg.attributes.position; for (let i = 0; i < PP.count; i++) { const f = 0.86 + R(i + 60) * 0.26; PP.setXYZ(i, PP.getX(i) * f, PP.getY(i) * f, PP.getZ(i) * f); } pg.computeVertexNormals();
  const pile = new THREE.Mesh(pg, dirt); pile.position.set(-0.33, 0, 0.02); pile.castShadow = true; g.add(pile);      // the hiker's right: the group looks the way the hiker does
  g.position.set(x, groundH(x, z), z); g.rotation.y = yaw; scene.add(g);
  const api = { group: g, dirt, k: 0, set(k) { api.k = k; const s = Math.max(0.001, 0.25 + 0.75 * Math.sqrt(k)) * (k > 0 ? 1 : 0.001); pit.scale.set(s, s, 1); rim.scale.set(s, s, Math.max(0.001, k)); pile.scale.set(0.35 + 0.65 * Math.sqrt(k), Math.max(0.001, 0.5 * k), 0.35 + 0.65 * Math.sqrt(k)); }, fill(k) { pile.position.x = -0.33 * (1 - k); pile.scale.set(1 + 0.15 * k, 0.5 - 0.22 * k, 1 + 0.15 * k); pit.visible = rim.visible = k < 0.6; } };
  api.set(0); return api;
}
/** digging: aim() before the hiker moves (gives the hand its place), show() after. hole: makeHole; dur: seconds until it is deep enough; fill: shovel it back in instead */
export function makeDig(scene, hole, yaw, kind, dur, sound, fill = false) {
  const tool = kind === 'stick' ? stick() : trowel(), S = STROKE[kind] || STROKE.trowel, T = kind === 'stick' ? 0.95 : 1.25, tip = V(0, 0, 0), reach = V(0, 0, 0), f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(-Math.cos(yaw), 0, Math.sin(yaw)), H = hole.group.position; let t = 0, last = 0, tossed = -1; scene.add(tool); tool.visible = false;
  const bits = []; const bg = new THREE.DodecahedronGeometry(0.012, 0); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(bg, hole.dirt); m.visible = false; scene.add(m); bits.push({ m, v: V(0, 0, 0), t: 9 }); } let bi = 0;
  const api = {
    reach,
    aim(dt) {
      t += dt; const p = (t / T) % 1, n = Math.floor(t / T); let i = 0; while (i < S.length - 2 && p > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], u = ease(clamp((p - a[0]) / (b[0] - a[0]), 0, 1)), wob = Math.sin(n * 2.4) * 0.025, q = (k) => lerp(a[k], b[k], u);
      const flip = fill ? 0.3 - q(1) : q(1); tip.copy(H).addScaledVector(r, flip).addScaledVector(f, q(3) + wob); tip.y += q(2);
      reach.copy(tip).addScaledVector(f, -LEN[kind] * 0.52).addScaledVector(r, LEN[kind] * 0.1); reach.y += LEN[kind] * 0.85;
      if (n !== last) { last = n; } if (p > 0.24 && api.hit !== n) { api.hit = n; sound?.(); } if (p > 0.72 && tossed !== n) { tossed = n; for (let k = 0; k < 6; k++) { const o = bits[bi++ % bits.length]; o.t = 0; o.m.visible = true; o.m.position.copy(tip); o.m.scale.setScalar(0.5 + Math.random()); o.v.copy(r).multiplyScalar((fill ? -1 : 1) * (0.35 + Math.random() * 0.4)).addScaledVector(f, (Math.random() - 0.5) * 0.4); o.v.y = 0.5 + Math.random() * 0.6; } }
      for (const o of bits) if (o.t < 1.2) { o.t += dt; o.v.y -= 9.8 * dt; o.m.position.addScaledVector(o.v, dt); if (o.m.position.y < H.y + 0.012) { o.m.position.y = H.y + 0.012; o.v.set(0, 0, 0); } if (o.t >= 1.2) o.m.visible = false; }
      const k = clamp(t / dur, 0, 1); fill ? hole.fill(k) : hole.set(k);
    },
    show(p, on) {
      tool.visible = !!on; if (!on) return; const hand = p.bones['hand.R'], g = p.gait.arm.R.grip; p.group.updateMatrixWorld(true); hand.getWorldPosition(A); if (g) A.add(B.copy(g).applyQuaternion(hand.getWorldQuaternion(Q)));
      B.copy(tip).sub(A).normalize(); tool.position.copy(A); tool.quaternion.setFromUnitVectors(V(0, -1, 0), B); tool.updateMatrixWorld(true);
    },
    dispose() { for (const o of [tool, ...bits.map((b) => b.m)]) { o.removeFromParent(); o.geometry?.dispose(); o.traverse((q) => q.geometry?.dispose()); } }
  };
  return api;
}
/* ---------- the censor ---------- */
let pane = null;
/** at: { x, y, z } the ground under the hiker, tall: metres, or null to take it away. Always a soft patch over the hips, whatever the camera does */
export function censor(at, tall, camera, canvas) {
  if (!at) { if (pane) pane.style.opacity = 0; return; }
  if (!pane) { pane = document.createElement('div'); pane.id = 'censor'; pane.setAttribute('aria-hidden', 'true'); pane.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;opacity:0;transition:opacity .25s;-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px);background:rgba(150,140,125,.12);-webkit-mask-image:radial-gradient(closest-side,#000 72%,transparent);mask-image:radial-gradient(closest-side,#000 72%,transparent)'; canvas.after(pane); }
  const R = { left: 0, top: 0, width: innerWidth, height: innerHeight }; camera.updateMatrixWorld(); A.set(at.x, at.y + tall * 0.235, at.z); const d = A.distanceTo(camera.position), c = B.copy(A).project(camera), px = R.height / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(0.3, d)), w = tall * 0.46 * px, h = tall * 0.44 * px;
  if (c.z > 1) { pane.style.opacity = 0; return; } const blur = clamp(tall * 0.045 * px, 5, 22).toFixed(1); pane.style.width = w + 'px'; pane.style.height = h + 'px'; pane.style.transform = `translate(${(R.left + (c.x + 1) / 2 * R.width - w / 2).toFixed(1)}px,${(R.top + (1 - c.y) / 2 * R.height - h / 2).toFixed(1)}px)`; pane.style.backdropFilter = pane.style.webkitBackdropFilter = `blur(${blur}px)`; pane.style.opacity = 1;
}
/* ---------- the view ---------- */
/** a film from where you are: at: { x, y, z }, yaw: where you face, height(x, z): the lie of the land far out (NaN where unknown), groundH. Two shots: through the trees at your own height, then up over them */
export function makeView(at, yaw, height, groundH, dur = 17) {
  let best = -1e9, dir = yaw + Math.PI; const y0 = at.y;
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, X = -Math.sin(a), Z = -Math.cos(a); let s = 0, n = 0, hi = -1e9; for (const d of [180, 350, 600, 1000, 1600, 2500, 4000]) { const h = height(at.x + X * d, at.z + Z * d); if (h !== h) continue; s += clamp((y0 + 30 - h) / (60 + d * 0.12), -2, 1.6); hi = Math.max(hi, (h - y0 - 30) / d); n++; } if (!n) continue; let up = 0; for (const d of [12, 30, 70]) { const h = height(at.x + X * d, at.z + Z * d); if (h === h) up = Math.max(up, (h - height(at.x, at.z)) / d); } s -= n * 6 * Math.max(0, up - 0.02);      // no slope right in front of the eyes
    const v = s / n + (hi > -0.06 && hi < 0.12 ? 0.35 : 0); if (v > best) { best = v; dir = a; } }
  let t = 0; const P = V(0, 0, 0), L = V(0, 0, 0), cut = dur * 0.3;
  return { dir, dur, get t() { return t; }, done: () => t >= dur,
    step(dt, camera, fade) {
      t += dt; const one = t < cut, u = one ? t / cut : (t - cut) / (dur - cut), k = ease(clamp(u, 0, 1)), a = dir + (one ? lerp(-0.1, 0.07, k) : lerp(0.3, -0.3, k)), fx = -Math.sin(a), fz = -Math.cos(a), sx = -Math.sin(dir), sz = -Math.cos(dir);
      if (one) { P.set(at.x + sx * (0.55 + k * 0.5), at.y + 0.95 + k * 0.12, at.z + sz * (0.55 + k * 0.5)); L.set(P.x + fx, P.y + lerp(0.02, 0.16, k), P.z + fz); }
      else { const h = lerp(26, 40, k), b = lerp(10, -6, k); P.set(at.x - sx * b, 0, at.z - sz * b); P.y = Math.max(at.y, groundH(P.x, P.z)) + h; L.set(P.x + fx, P.y - lerp(0.17, 0.09, k), P.z + fz); }
      camera.position.copy(P); camera.lookAt(L); const e = Math.min(Math.abs(t - cut), t, Math.max(0, dur - t)); fade(clamp(1 - e / 0.55, 0, 1));
    } };
}
