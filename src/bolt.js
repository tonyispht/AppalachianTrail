// Lightning you can see (owner, 2026-12-31): a real branching stroke from the cloud to the ground, somewhere between 500 m and 3 km away. The thunder comes as late as it does outside, 343 m of distance to the second.
import * as THREE from 'three';
export function makeBolt({ scene, camera, groundH }) {
  const mat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false, ...o });
  const core = new THREE.Mesh(new THREE.BufferGeometry(), mat({ color: 0xffffff })), glow = new THREE.Mesh(new THREE.BufferGeometry(), mat({ color: 0x7f9cff, vertexColors: true })); for (const m of [core, glow]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 8; m.castShadow = false; scene.add(m); }
  const V = THREE.Vector3, dir = new V(), side = new V(), p = new V(); let far = 1000;
  // a crooked way from a to b: halved again and again, each time a little off
  function way(a, b, off, n) { let L = [a, b]; for (let k = 0; k < n; k++) { const q = [L[0]]; for (let i = 1; i < L.length; i++) { q.push(L[i - 1].clone().lerp(L[i], 0.4 + Math.random() * 0.2).addScaledVector(side, (Math.random() - 0.5) * off).add(p.set(0, (Math.random() - 0.5) * off * 0.35, 0)), L[i]); } L = q; off *= 0.54; } return L; }
  function ribbon(paths, w, tint) {
    const P = [], C = [], I = []; for (const [L, k] of paths) for (let i = 0; i < L.length; i++) { const u = i / (L.length - 1), a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b.clone().sub(a).normalize(), n = dx.cross(dir).normalize(), h = w * k * (k < 1 ? 1 - u * 0.8 : 1), o = P.length / 3;
      if (tint) { P.push(L[i].x - n.x * h, L[i].y - n.y * h, L[i].z - n.z * h, L[i].x, L[i].y, L[i].z, L[i].x + n.x * h, L[i].y + n.y * h, L[i].z + n.z * h); const c = 0.5 * k; C.push(0, 0, 0, c, c, c, 0, 0, 0); if (i) I.push(o - 3, o - 2, o, o - 2, o + 1, o, o - 2, o - 1, o + 1, o - 1, o + 2, o + 1); }
      else { P.push(L[i].x - n.x * h, L[i].y - n.y * h, L[i].z - n.z * h, L[i].x + n.x * h, L[i].y + n.y * h, L[i].z + n.z * h); if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  }
  return {
    /** a new stroke; returns how far away it is, in metres. at: how far to the side of the view, or somewhere, more often ahead */
    strike(at, dist) {
      camera.getWorldDirection(dir); const yaw = at !== undefined ? Math.atan2(dir.x, dir.z) + at : Math.atan2(dir.x, dir.z) + (Math.random() < 0.65 ? (Math.random() - 0.5) * 1.1 : (Math.random() - 0.5) * 6.28); far = dist ?? 500 + Math.random() ** 1.6 * 2500; dir.set(Math.sin(yaw), 0, Math.cos(yaw)); side.set(dir.z, 0, -dir.x);
      const x = camera.position.x + dir.x * far, z = camera.position.z + dir.z * far; let g = groundH(x, z); if (!(g > camera.position.y - 900)) g = camera.position.y - 60; const top = Math.max(camera.position.y, g) + 380 + far * 0.32, a = new V(x, top, z).addScaledVector(side, (Math.random() - 0.5) * far * 0.35), b = new V(x, g, z), h = top - g, L = way(a, b, h * 0.3, 6), paths = [[L, 1]];
      for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) { const s = L[Math.floor((0.12 + Math.random() * 0.6) * L.length)], e = s.clone().addScaledVector(side, (Math.random() < 0.5 ? -1 : 1) * h * (0.12 + Math.random() * 0.22)); e.y = Math.max(g, s.y - h * (0.12 + Math.random() * 0.25)); paths.push([way(s, e, h * 0.1, 4), 0.45]); }
      core.geometry.dispose(); glow.geometry.dispose(); core.geometry = ribbon(paths, Math.max(0.5, far * 0.0017)); glow.geometry = ribbon(paths, far * 0.022, true); return far;
    },
    show(k) { const on = k > 0.02; core.visible = glow.visible = on; if (on) { core.material.opacity = Math.min(1, k * 1.3); glow.material.opacity = Math.min(1, k * 0.75); } }, get dist() { return far; }
  };
}
