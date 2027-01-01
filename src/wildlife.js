// Ambient wildlife well off the trail: white-tailed deer and wild turkeys that graze, look up and bolt as you come close.
import * as THREE from 'three';
import { deer, turkey } from './beast.js';
import { clamp, lerp } from './util.js';

export function makeWildlife({ scene, camera, groundH }) {
  const herd = []; let next = 25, age = 0, fleeing = false;
  function remove() { for (const a of herd) a.an.dispose(); herd.length = 0; fleeing = false; }
  function spawn(heading, rain, bio, forceT, c0 = {}) {
    const turkeys = forceT ?? Math.random() < 0.38, buck = Math.random() < 0.35, n = turkeys ? 3 + (Math.random() * 3 | 0) : buck ? 1 : 1 + (Math.random() * 2.4 | 0);
    const fwd = 16 + Math.random() * 28, side = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 20);
    const cx = camera.position.x - Math.sin(heading) * fwd + Math.cos(heading) * side, cz = camera.position.z - Math.cos(heading) * fwd - Math.sin(heading) * side;
    for (let i = 0; i < n; i++) {
      const an = turkeys ? turkey() : deer(buck, i > 0 && c0.fawns && Math.random() < 0.6), g = an.group, x = cx + (Math.random() - 0.5) * 5, z = cz + (Math.random() - 0.5) * 5;
      g.position.set(x, groundH(x, z), z); g.rotation.y = Math.random() * 6.28; scene.add(g);
      herd.push({ bird: turkeys, g, an, ph: Math.random() * 6, state: 'graze', t: 1 + Math.random() * 4, yaw: g.rotation.y, v: 0, head: 0.9, fx: 0, fz: 0 });
    }
    age = 0;
  }
  return {
    clear: remove,
    get count() { return herd.length; },
    near: (r) => herd.filter((a) => Math.hypot(a.g.position.x - camera.position.x, a.g.position.z - camera.position.z) < r),
    debugPlace(dist, side = 0, look = false) { for (const [i, a] of herd.entries()) { const h = camera.rotation.y; a.g.position.set(camera.position.x - Math.sin(h) * dist + Math.cos(h) * (side + i * 1.6), groundH(camera.position.x - Math.sin(h) * dist, camera.position.z - Math.cos(h) * dist), camera.position.z - Math.cos(h) * dist - Math.sin(h) * (side + i * 1.6)); a.g.rotation.y = h + 2.4; a.yaw = a.g.rotation.y; a.state = look ? 'look' : 'graze'; a.t = 99; } },
    force(heading, turkeys) { remove(); spawn(heading, 0, '', turkeys); },
    update(dt, t, c) {
      const { heading, night, rainA, open, season, bio, walking } = c, cam = camera.position;
      next -= dt;
      const dusk = 1 + 0.8 * Math.exp(-((c.hour - 6.8) ** 2) / 3) + 0.8 * Math.exp(-((c.hour - 18.6) ** 2) / 3);
      if (!herd.length && next <= 0) {
        next = (40 + Math.random() * 80) / dusk;
        if (night < 0.5 && rainA < 0.4 && !season.snow && !open && bio !== 'snow') spawn(heading, rainA, bio, undefined, { fawns: season.autumn < 0.3 && !season.snow });
      }
      if (!herd.length) return;
      age += dt;
      for (let i = herd.length - 1; i >= 0; i--) {
        const a = herd[i], d = a.an.info, dx = a.g.position.x - cam.x, dz = a.g.position.z - cam.z, dist = Math.hypot(dx, dz);
        if (a.state !== 'flee' && dist < d.alert) { a.state = 'alert'; a.t = 1.3 + Math.random() * 0.8; if (dist < d.alert * 0.62 || (walking && dist < d.alert * 0.85)) { a.state = 'flee'; a.fx = dx / dist; a.fz = dz / dist; a.yaw = Math.atan2(a.fx, a.fz); fleeing = true; } }
        a.t -= dt;
        let speed = 0, headT = a.state === 'graze' ? 0.95 : -0.1;
        if (a.state === 'graze') { if (a.t <= 0) { a.state = 'look'; a.t = 1 + Math.random() * 1.5; } if (Math.random() < dt * 0.15) { a.yaw += (Math.random() - 0.5) * 1.5; } speed = Math.sin(t * 0.5 + a.ph) > 0.1 ? 0 : 0.3 + (d.kind === 'turkey' ? 0.15 : 0); }
        else if (a.state === 'look') { headT = -0.1; if (a.t <= 0) { a.state = 'graze'; a.t = 3 + Math.random() * 7; } }
        else if (a.state === 'alert') { if (a.t <= 0 && dist >= d.alert) a.state = 'graze'; }
        else if (a.state === 'flee') { speed = d.speed * (0.85 + 0.3 * Math.sin(a.ph * 0.3)); headT = 0.1; a.yaw += Math.atan2(Math.sin(Math.atan2(a.fx, a.fz) - a.yaw), Math.cos(Math.atan2(a.fx, a.fz) - a.yaw)) * Math.min(1, dt * 6); }
        a.v = lerp(a.v, speed, Math.min(1, dt * 4));
        const turn = Math.atan2(Math.sin(a.yaw - a.g.rotation.y), Math.cos(a.yaw - a.g.rotation.y));
        a.g.rotation.y += turn * Math.min(1, dt * (a.state === 'flee' ? 8 : 3));
        a.g.position.x += Math.sin(a.g.rotation.y) * a.v * dt; a.g.position.z += Math.cos(a.g.rotation.y) * a.v * dt;
        const gy = groundH(a.g.position.x, a.g.position.z); a.g.position.y += (gy - a.g.position.y) * Math.min(1, dt * 10);
        const cy = Math.atan2(-dx, -dz) - a.g.rotation.y;
        a.an.update(dt, { speed: a.v / a.g.scale.x, graze: a.state === 'graze' && a.v < 0.6 ? (d.kind === 'turkey' ? 0.9 : 1) : 0, alert: a.state === 'alert' || a.state === 'look' ? 1 : 0, lookY: a.state === 'alert' ? Math.atan2(Math.sin(cy), Math.cos(cy)) : a.state === 'look' ? Math.sin(t * 0.8 + a.ph) * 0.9 : 0, tailUp: a.state === 'flee' && d.kind === 'deer' ? 2.3 : d.kind === 'deer' ? 0 : 0.1, wag: a.state === 'alert' && d.kind === 'deer' ? 0.5 : 0 }, dist);
        if (dist > 85 || age > 140) { a.an.dispose(); herd.splice(i, 1); }
      }
      if (!herd.length) { fleeing = false; next = 30 + Math.random() * 60; }
    }
  };
}
