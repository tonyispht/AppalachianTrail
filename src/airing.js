// A wet tent hung up to dry beside the trail (the same file in all four trail games): a cord between two trekking poles, the fly thrown over it.
import * as THREE from 'three';
import { groundH, waterAt } from './world.js';

// at: where the hiker sits { x, z, yaw }, looking along yaw. It hangs beside them along the edge of the path, where there is sun and no brush
export function airing(scene, at, standing) {
  const T = standing?.(at.x, at.z, 9) || []; let best = null;
  for (const a of [1.5, -1.5, 1.25, -1.25, 1.75, -1.75]) for (const r of [2.1, 2.5, 3]) {
    const x = at.x + Math.sin(at.yaw + a) * r, z = at.z + Math.cos(at.yaw + a) * r, yaw = at.yaw + Math.sign(a) * -0.35, ux = Math.cos(yaw), uz = -Math.sin(yaw), e = [-1, 1].map((s) => [x + ux * s, z + uz * s]), h = [groundH(x, z), ...e.map(([p, q]) => groundH(p, q))];
    if (waterAt(x, z).depth > 0.02) continue; const near = Math.min(2, ...T.flatMap((t) => [[x, z], ...e].map(([p, q]) => Math.hypot(t.x - p, t.z - q) - t.r))), q = Math.max(...h) - Math.min(...h) + Math.max(0, 0.7 - near) * 3 + r * 0.1; if (!best || q < best.q) best = { q, x, z, yaw, h };
  }
  const b = best || { x: at.x - Math.sin(at.yaw) * 2, z: at.z - Math.cos(at.yaw) * 2, yaw: at.yaw, h: [0, 0, 0].map(() => groundH(at.x, at.z)) }, g = new THREE.Group(), base = b.h[0]; g.position.set(b.x, base, b.z); g.rotation.y = b.yaw;
  const top = 1.2 + Math.max(b.h[1], b.h[2]) - base, W = 1.0, N = 26, M = 20, P = [], I = [], sag = (u) => top - 0.07 * (1 - u * u);
  // one sheet over the cord: v from one hem over the top to the other
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / M * 2 - 1, d = Math.abs(v), len = (v < 0 ? 0.82 : 0.66) + 0.07 * Math.sin(u * 5 + v * 2), fold = Math.sin(u * 13 + (v < 0 ? 1 : 0)) * 0.028 * d + Math.sin(u * 5.3) * 0.03 * d; P.push(u * (W - 0.1) * (1 - 0.06 * d), sag(u) - len * d + 0.006, Math.sign(v) * (0.012 + 0.07 * d) + fold); if (i < N && j < M) { const a = j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const fly = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6f8f7c, roughness: 0.42, side: THREE.DoubleSide })); fly.castShadow = fly.receiveShadow = true; g.add(fly);
  const metal = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.4, metalness: 0.5 }), cord = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.8 }), rod = (a, c, r, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(c), 7), m); o.position.copy(a).add(c).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); o.castShadow = true; g.add(o); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  [-1, 1].forEach((s, i) => { const y = b.h[i + 1] - base; rod(V(s * W, y - 0.04, 0), V(s * W, top + 0.07, 0), 0.008, metal); rod(V(s * W, top, 0), V(s * (W + 0.62), y, 0.1 * s), 0.0025, cord); }); for (let i = 0; i < 8; i++) { const u = i / 4 - 1, w = (i + 1) / 4 - 1; rod(V(u * W, sag(u), 0), V(w * W, sag(w), 0), 0.0028, cord); }
  scene.add(g); return { group: g, dispose() { scene.remove(g); g.traverse((o) => { o.geometry?.dispose(); }); for (const m of [fly.material, metal, cord]) m.dispose(); } };
}
