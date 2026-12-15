// Real roads at trail crossings: a paved road with gravel shoulders and painted lines that runs across the trail,
// a sign beside the trail, and the odd car going by. Built when you are about 250 m away, removed after you cross.
import * as THREE from 'three';
import { atmo } from './sky.js';
import { pads } from './world.js';

let roadTex, signCache = new Map();
function roadTexture() {
  if (roadTex) return roadTex;
  const W = 128, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#8b8174'; g.fillRect(0, 0, W, H);                                  // gravel shoulders
  g.fillStyle = '#3c3d40'; g.fillRect(W * 0.14, 0, W * 0.72, H);                    // asphalt
  for (let i = 0; i < 900; i++) { const v = 50 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  g.fillStyle = '#e8e6df'; g.fillRect(W * 0.175, 0, 3, H); g.fillRect(W * 0.825 - 3, 0, 3, H);   // edge lines
  g.fillStyle = '#d9b32a'; g.fillRect(W * 0.5 - 3, 0, 2, H * 0.55); g.fillRect(W * 0.5 + 1, 0, 2, H * 0.55);   // centre line, dashed
  roadTex = new THREE.CanvasTexture(c); roadTex.colorSpace = THREE.SRGBColorSpace;
  roadTex.wrapS = THREE.ClampToEdgeWrapping; roadTex.wrapT = THREE.RepeatWrapping; roadTex.anisotropy = 4;
  return roadTex;
}
function signMat(text) {
  if (signCache.has(text)) return signCache.get(text);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#1f5a3a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f2efe6'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.font = 'bold 40px sans-serif'; g.fillText('ROAD CROSSING', 256, 80);
  g.font = 'bold 34px sans-serif';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).length > 22) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  lines.push(cur);
  lines.slice(0, 3).forEach((l, i) => g.fillText(l, 256, 140 + i * 42));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  signCache.set(text, m); return m;
}
const CAR = [0x9a2b2b, 0x2d4f8a, 0xd8d8d2, 0x222428, 0x6d7b6a, 0xb59a3c];
function car(color) {
  const g = new THREE.Group(), body = atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3 })), dark = atmo(new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }));
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 4.3), body); b.position.y = 0.6; g.add(b);
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.2), dark); t.position.set(0, 1.1, -0.2); g.add(t);
  for (const [x, z] of [[-0.9, 1.4], [0.9, 1.4], [-0.9, -1.4], [0.9, -1.4]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.6), dark); w.position.set(x, 0.3, z); g.add(w); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makeRoads({ scene, D, groundH, world, getS, getDir, crossText }) {
  const live = new Map(), LEN = 72, W = 9;
  function build(e) {
    const a = D.pathPos(Math.max(0, e.s - 3), {}), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 3), {}), p = D.pathPos(e.s, {});
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / L, tz = (b.z - a.z) / L, rx = -tz, rz = tx;
    const added = [];
    for (let u = -LEN / 2; u <= LEN / 2; u += 5) { const q = { x: p.x + rx * u, z: p.z + rz * u, y: p.y, r: 5 }; pads.push(q); added.push(q); }
    world.reset();
    const P = D.pathPos(getS(), {}); world.update(P.x, P.z, getS(), 1); world.update(P.x, P.z, getS(), 25); world.compose(P.x, P.z);
    const N = Math.round(LEN / 3), pos = [], uv = [], nor = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = -LEN / 2 + (LEN * i) / N, cx = p.x + rx * u, cz = p.z + rz * u;
      for (const side of [-1, 1]) { const x = cx + tx * side * W / 2, z = cz + tz * side * W / 2; pos.push(x, groundH(x, z) + 0.05, z); uv.push(side < 0 ? 0 : 1, u / 9); nor.push(0, 1, 0); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const mat = atmo(new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; scene.add(mesh);
    // sign beside the trail, facing whoever walks up to it
    const d = getDir(), sx = p.x - tx * d * 14 + (-tz * d) * 2.2, sz = p.z - tz * d * 14 + (tx * d) * 2.2;
    const post = new THREE.Group(); post.position.set(sx, groundH(sx, sz), sz); post.rotation.y = Math.atan2(-tx * d, -tz * d);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), atmo(new THREE.MeshStandardMaterial({ color: 0x6b6f73, roughness: 0.6 }))); pole.position.y = 0.95; post.add(pole);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), signMat(crossText(e))); face.position.set(0, 1.75, 0.05); post.add(face);
    scene.add(post);
    return { mesh, post, added, cars: [], next: 3 + Math.random() * 6, p, tx, tz, rx, rz };
  }
  function drop(o) {
    scene.remove(o.mesh, o.post); o.mesh.geometry.dispose();
    for (const c of o.cars) scene.remove(c.g);
    for (const q of o.added) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
  }
  return {
    tick(dt, points) {
      const s = getS(), d = getDir();
      for (const e of points) {
        const ahead = (e.s - s) * d, o = live.get(e);
        if (!o && ahead < 250 && ahead > -40) live.set(e, build(e));
        else if (o && (ahead > 330 || ahead < -80)) { drop(o); live.delete(e); }
      }
      for (const [e, o] of live) {
        const near = Math.abs((e.s - s) * d) < 14;
        o.next -= dt;
        if (o.next <= 0 && !near && o.cars.length < 3) {
          const dirn = Math.random() < 0.5 ? 1 : -1, c = car(CAR[Math.floor(Math.random() * CAR.length)]), lane = -1.6 * dirn;
          const u = -LEN / 2 * dirn, x = o.p.x + o.rx * u + o.tx * lane, z = o.p.z + o.rz * u + o.tz * lane;
          c.rotation.y = Math.atan2(o.rx * dirn, o.rz * dirn); scene.add(c);
          o.cars.push({ g: c, u, dirn, lane, v: 11 + Math.random() * 6 });
          o.next = 7 + Math.random() * 14;
        }
        for (let i = o.cars.length - 1; i >= 0; i--) {
          const c = o.cars[i]; c.u += c.dirn * c.v * dt;
          const x = o.p.x + o.rx * c.u + o.tx * c.lane, z = o.p.z + o.rz * c.u + o.tz * c.lane;
          c.g.position.set(x, groundH(x, z) + 0.05, z);
          if (Math.abs(c.u) > LEN / 2 + 4) { scene.remove(c.g); o.cars.splice(i, 1); }
        }
      }
    }
  };
}
