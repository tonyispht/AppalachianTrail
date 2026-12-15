// Ambient wildlife well off the trail: white-tailed deer and wild turkeys that graze, look up and bolt as you come close.
import * as THREE from 'three';
import { atmo } from './sky.js';
import { clamp, lerp } from './util.js';

const cache = new Map();
const mat = (c, r = 0.9) => { const k = c + ':' + r; if (!cache.has(k)) cache.set(k, atmo(new THREE.MeshStandardMaterial({ color: c, roughness: r }), 'wl' + k)); return cache.get(k); };
const ball = new THREE.SphereGeometry(1, 14, 10), cyl = new THREE.CylinderGeometry(1, 1, 1, 8), cone = new THREE.ConeGeometry(1, 1, 8);
function part(g, geo, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m;
}
function leg(g, c, x, z, len, th) {                                           // a leg that swings from the hip
  const p = new THREE.Group(); p.position.set(x, len, z); g.add(p);
  const m = new THREE.Mesh(cyl, mat(c)); m.scale.set(th, len / 2, th); m.position.y = -len / 2; p.add(m); return p;
}

function deer(buck) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hide = 0x8c6a45, belly = 0xd9c9ad;
  part(body, ball, hide, 0, 0.95, 0, 0.2, 0.26, 0.6);
  part(body, ball, belly, 0, 0.8, 0.04, 0.17, 0.12, 0.5);
  part(body, ball, hide, 0, 0.98, -0.52, 0.18, 0.22, 0.26);
  part(body, cone, 0xf3efe6, 0, 1.14, -0.88, 0.08, 0.3, 0.08, -0.45);     // white tail raised
  const neck = new THREE.Group(); neck.position.set(0, 1.12, 0.52); body.add(neck);
  part(neck, cyl, hide, 0, 0.2, 0.12, 0.075, 0.3, 0.075, 0.75);
  const head = new THREE.Group(); head.position.set(0, 0.34, 0.22); neck.add(head);
  part(head, ball, hide, 0, 0, 0.05, 0.09, 0.1, 0.17);
  part(head, ball, 0x2a2018, 0, -0.03, 0.2, 0.035, 0.035, 0.04);
  part(head, cone, hide, 0.07, 0.1, -0.02, 0.035, 0.13, 0.03, 0.2, 0, -0.5); part(head, cone, hide, -0.07, 0.1, -0.02, 0.035, 0.13, 0.03, 0.2, 0, 0.5);
  if (buck) for (const sx of [-1, 1]) { part(head, cyl, 0xcbb690, 0.05 * sx, 0.2, -0.05, 0.012, 0.18, 0.012, -0.2, 0, -0.45 * sx); part(head, cyl, 0xcbb690, 0.09 * sx, 0.32, -0.08, 0.01, 0.12, 0.01, -0.1, 0, 0.1 * sx); }
  const legs = [leg(g, hide, 0.11, 0.4, 0.8, 0.04), leg(g, hide, -0.11, 0.4, 0.8, 0.04), leg(g, hide, 0.11, -0.46, 0.8, 0.045), leg(g, hide, -0.11, -0.46, 0.8, 0.045)];
  g.userData = { kind: 'deer', body, neck, head, legs, speed: 7.5, alert: 26, h: 0.9 };
  return g;
}
function turkey() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const dark = 0x3b2c20, bronze = 0x6b4a2a;
  part(body, ball, dark, 0, 0.42, 0, 0.14, 0.17, 0.26);
  part(body, ball, bronze, 0, 0.46, -0.1, 0.16, 0.17, 0.2);
  const tail = part(body, cone, bronze, 0, 0.6, -0.27, 0.26, 0.34, 0.03, -0.55);
  const neck = new THREE.Group(); neck.position.set(0, 0.52, 0.17); body.add(neck);
  part(neck, cyl, 0x7d8fa6, 0, 0.14, 0.05, 0.03, 0.17, 0.03, 0.5);
  const head = new THREE.Group(); head.position.set(0, 0.26, 0.05); neck.add(head);
  part(head, ball, 0x7d93b0, 0, 0, 0.03, 0.04, 0.045, 0.06);
  part(head, cone, 0xc1342a, 0, -0.06, 0.06, 0.012, 0.07, 0.012, 3.14);
  part(head, cone, 0xd9a33a, 0, -0.005, 0.085, 0.012, 0.035, 0.012, 1.57);
  const legs = [leg(g, 0xb7603f, 0.06, 0.02, 0.3, 0.012), leg(g, 0xb7603f, -0.06, 0.02, 0.3, 0.012)];
  g.userData = { kind: 'turkey', body, neck, head, legs, speed: 4.2, alert: 12, h: 0.3, tail };
  return g;
}

export function makeWildlife({ scene, camera, groundH }) {
  const herd = []; let next = 25, age = 0, fleeing = false;
  function remove() { for (const a of herd) { scene.remove(a.g); } herd.length = 0; fleeing = false; }
  function spawn(heading, rain, bio, forceT) {
    const turkeys = forceT ?? Math.random() < 0.38, n = turkeys ? 3 + (Math.random() * 3 | 0) : 1 + (Math.random() * 2.4 | 0);
    const fwd = 16 + Math.random() * 28, side = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 20);
    const cx = camera.position.x - Math.sin(heading) * fwd + Math.cos(heading) * side, cz = camera.position.z - Math.cos(heading) * fwd - Math.sin(heading) * side;
    for (let i = 0; i < n; i++) {
      const g = turkeys ? turkey() : deer(i === 0 && Math.random() < 0.3), x = cx + (Math.random() - 0.5) * 5, z = cz + (Math.random() - 0.5) * 5;
      g.position.set(x, groundH(x, z), z); g.rotation.y = Math.random() * 6.28; scene.add(g);
      herd.push({ g, ph: Math.random() * 6, state: 'graze', t: 1 + Math.random() * 4, yaw: g.rotation.y, v: 0, head: 0.9, fx: 0, fz: 0 });
    }
    age = 0;
  }
  return {
    clear: remove,
    get count() { return herd.length; },
    debugPlace(dist, side = 0, look = false) { for (const [i, a] of herd.entries()) { const h = camera.rotation.y; a.g.position.set(camera.position.x - Math.sin(h) * dist + Math.cos(h) * (side + i * 1.6), groundH(camera.position.x - Math.sin(h) * dist, camera.position.z - Math.cos(h) * dist), camera.position.z - Math.cos(h) * dist - Math.sin(h) * (side + i * 1.6)); a.g.rotation.y = h + 2.4; a.yaw = a.g.rotation.y; a.state = look ? 'look' : 'graze'; a.t = 99; } },
    force(heading, turkeys) { remove(); spawn(heading, 0, '', turkeys); },
    update(dt, t, c) {
      const { heading, night, rainA, open, season, bio, walking } = c, cam = camera.position;
      next -= dt;
      const dusk = 1 + 0.8 * Math.exp(-((c.hour - 6.8) ** 2) / 3) + 0.8 * Math.exp(-((c.hour - 18.6) ** 2) / 3);
      if (!herd.length && next <= 0) {
        next = (40 + Math.random() * 80) / dusk;
        if (night < 0.5 && rainA < 0.4 && !season.snow && !open && bio !== 'snow') spawn(heading, rainA, bio);
      }
      if (!herd.length) return;
      age += dt;
      for (let i = herd.length - 1; i >= 0; i--) {
        const a = herd[i], d = a.g.userData, dx = a.g.position.x - cam.x, dz = a.g.position.z - cam.z, dist = Math.hypot(dx, dz);
        if (a.state !== 'flee' && dist < d.alert) { a.state = 'alert'; a.t = 1.3 + Math.random() * 0.8; if (dist < d.alert * 0.62 || (walking && dist < d.alert * 0.85)) { a.state = 'flee'; a.fx = dx / dist; a.fz = dz / dist; a.yaw = Math.atan2(a.fx, a.fz); fleeing = true; } }
        a.t -= dt;
        let speed = 0, headT = a.state === 'graze' ? 0.95 : -0.1;
        if (a.state === 'graze') { if (a.t <= 0) { a.state = 'look'; a.t = 1 + Math.random() * 1.5; } if (Math.random() < dt * 0.15) { a.yaw += (Math.random() - 0.5) * 1.5; } speed = 0.12 + (d.kind === 'turkey' ? 0.35 : 0); }
        else if (a.state === 'look') { headT = -0.1; if (a.t <= 0) { a.state = 'graze'; a.t = 3 + Math.random() * 7; } }
        else if (a.state === 'alert') { if (a.t <= 0 && dist >= d.alert) a.state = 'graze'; }
        else if (a.state === 'flee') { speed = d.speed * (0.85 + 0.3 * Math.sin(a.ph * 0.3)); headT = 0.1; a.yaw += Math.atan2(Math.sin(Math.atan2(a.fx, a.fz) - a.yaw), Math.cos(Math.atan2(a.fx, a.fz) - a.yaw)) * Math.min(1, dt * 6); }
        a.v = lerp(a.v, speed, Math.min(1, dt * 4));
        const turn = Math.atan2(Math.sin(a.yaw - a.g.rotation.y), Math.cos(a.yaw - a.g.rotation.y));
        a.g.rotation.y += turn * Math.min(1, dt * (a.state === 'flee' ? 8 : 3));
        a.g.position.x += Math.sin(a.g.rotation.y) * a.v * dt; a.g.position.z += Math.cos(a.g.rotation.y) * a.v * dt;
        const gy = groundH(a.g.position.x, a.g.position.z); a.g.position.y += (gy - a.g.position.y) * Math.min(1, dt * 10);
        a.ph += dt * (4 + a.v * (d.kind === 'deer' ? 2.4 : 3.2));
        const swing = clamp(a.v / d.speed, 0, 1) * (d.kind === 'deer' ? 0.9 : 0.7) + (a.v > 0.05 ? 0.1 : 0);
        d.legs.forEach((l, k) => { l.rotation.x = Math.sin(a.ph + (k % 2 ? Math.PI : 0) + (k > 1 && d.kind === 'deer' ? 0.5 : 0)) * swing; });
        a.head = lerp(a.head, headT, Math.min(1, dt * 3)); d.neck.rotation.x = a.head * 0.9; d.head.rotation.x = a.head * 0.3;
        d.body.position.y = a.state === 'flee' ? Math.abs(Math.sin(a.ph)) * (d.kind === 'deer' ? 0.22 : 0.05) : 0;
        if (dist > 85 || age > 140) { scene.remove(a.g); herd.splice(i, 1); }
      }
      if (!herd.length) { fleeing = false; next = 30 + Math.random() * 60; }
    }
  };
}
