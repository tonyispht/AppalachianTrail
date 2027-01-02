// Real people on the trail: draws the nearest followed hikers and players with their names, and answers taps on them.
import * as THREE from 'three';
import { Person } from './people/person.js';
import { randomHiker, modernise } from './people/looks.js';
import { ready, prepare } from './people/wardrobe.js';
import { Kit, tentAt, mats } from './build.js';
import { readyBeast, Critter, KINDS, POSES } from './menagerie.js';
import { wingsOf } from './flight.js';
import { spiritBody } from './spirit.js';
import { SPIRITS } from './spirits.js';
import { makeAura } from './spiritfx.js';
import { sewPatch } from './donor.js';

const SEE = 130, DROP = 190, MAX = 5, V = new THREE.Vector3(), hash = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const lookFor = (name) => randomHiker(100 + hash(name) % 9000).look;
export function makeOthers({ scene, D, groundH, drawnH = groundH, camera }) {
  // a player who walks as their spirit animal: it stands in for the person, so names, waving and hiking together stay as they are
  function animal(kind) { const c = new Critter(kind), a = makeAura(scene, 60), G = c.group; return { group: G, height: (c.h + 0.32) * 1.75 / 2.02, gait: {}, critter: c, update(dt, o) { const p = G.position, y = G.rotation.y; spiritBody(c, dt, { x: p.x, z: p.z, yaw: y, speed: o.speed || 0, ground: drawnH, pose: o.speed ? 'stand' : 'sit', camD: camera.position.distanceTo(p) }); if (o.cheer && !c.a.call) c.act('call'); a.tick(dt, p.x, p.y, p.z, c.h, G.visible, SPIRITS[kind].c); }, dispose() { a.dispose(); c.dispose(); } }; }
  const live = new Map(), P = {}, A = {}, B = {}; let build = 0;
  function label(o) {
    const c = o.cv || (o.cv = document.createElement('canvas')), g = (c.width = 512, c.height = 128, c.getContext('2d')); g.textAlign = 'center'; g.font = '700 50px system-ui, sans-serif'; let n = (o.src.donor ? '💛 ' : '') + o.src.name; while (g.measureText(n).width > 400) n = n.slice(0, -2) + '…'; const w = Math.max(g.measureText(n).width, (g.font = '500 30px system-ui, sans-serif', g.measureText(o.src.sub || '').width)) + 60;
    g.fillStyle = o.src.kind === 'real' ? 'rgba(20,52,72,.82)' : 'rgba(16,30,20,.78)'; g.beginPath(); g.roundRect(256 - w / 2, 4, w, o.src.sub ? 112 : 74, 26); g.fill(); g.strokeStyle = o.src.kind === 'real' ? '#7fd0ff' : o.src.mate || o.src.donor ? '#ffd27a' : 'rgba(240,232,200,.5)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fffbe9'; g.font = '700 50px system-ui, sans-serif'; g.fillText(n, 256, 56); if (o.src.sub) { g.fillStyle = 'rgba(255,251,233,.82)'; g.font = '500 30px system-ui, sans-serif'; g.fillText(o.src.sub, 256, 98); }
    if (!o.tag) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; o.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); o.tag.renderOrder = 20; scene.add(o.tag); } else o.tag.material.map.needsUpdate = true; o.text = o.src.name + '|' + o.src.sub + '|' + !!o.src.donor;
  }
  function bubble(o, e) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,253,244,.95)'; g.beginPath(); g.arc(64, 58, 52, 0, 7); g.fill(); g.beginPath(); g.moveTo(48, 100); g.lineTo(64, 126); g.lineTo(82, 100); g.fill(); g.font = '64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 62); o.pop?.removeFromParent(); o.pop = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); o.pop.scale.setScalar(0.55); o.popT = 4.5; o.pop.renderOrder = 21; scene.add(o.pop); }
  function free(id) { const o = live.get(id); if (!o) return; live.delete(id); o.c?.dispose(); o.p?.group.removeFromParent(); try { o.p?.dispose(); } catch { /* shared parts */ } for (const k of ['tag', 'pop']) if (o[k]) { o[k].removeFromParent(); o[k].material.map.dispose(); o[k].material.dispose(); } if (o.camp) { o.camp.removeFromParent(); o.camp.traverse((m) => m.geometry?.dispose()); } }
  // side: metres to the right of the way they face; at camp they are pitched well off the path
  function spot(o, side) { const s = Math.max(0, Math.min(D.TOTAL_M, o.s)), d = o.src.d; if (side > 0 && side < 1) side = D.lane(s, side); D.pathPos(s, P); D.pathPos(Math.max(0, s - 2), A); D.pathPos(Math.min(D.TOTAL_M, s + 2), B); const l = Math.hypot(B.x - A.x, B.z - A.z) || 1, fx = (B.x - A.x) / l * d, fz = (B.z - A.z) / l * d, x = P.x - fz * side, z = P.z + fx * side; return { x, z, y: groundH(x, z), yaw: Math.atan2(fx, fz) }; }
  return {
    spots: () => [...live.values()].filter((o) => o.p?.group.parent && o.p.group.visible).map((o) => o.p.group),
    // list: [{ id, kind 'real'|'player', name, sub, s, d, v, look, pack, camp, mate }]; you: { s, x, z, hidden }
    tick(dt, list, you, night) {
      const beasts = list.filter((q) => q.kind === 'beast' && Math.abs(q.o) < 299.5 && Math.abs(q.s - you.s) < (live.has(q.id) ? DROP : SEE)).sort((a, b) => Math.abs(a.s - you.s) - Math.abs(b.s - you.s)).slice(0, 8), near = list.filter((q) => q.kind !== 'beast' && Math.abs(q.s - you.s) < (live.has(q.id) ? DROP : SEE)).sort((a, b) => Math.abs(a.s - you.s) - Math.abs(b.s - you.s)).slice(0, MAX), ids = new Set([...near, ...beasts].map((q) => q.id)); for (const id of [...live.keys()]) if (!ids.has(id) || you.hidden) free(id); if (you.hidden) return;
      build -= dt;
      for (const q of beasts) {                                        // the owner's animals have no name and no label; a donor's bird has
        let o = live.get(q.id); const at = (o || { s: 0, src: q }); at.s = q.s; at.src = { d: 1 }; const T = spot(at, q.o);
        if (!o && !readyBeast(q.beast)) continue;
        if (!o) { o = { id: q.id, src: q, c: new Critter(q.beast), x: T.x, z: T.z, yaw: T.yaw + q.y, v: 0 }; scene.add(o.c.group); live.set(q.id, o); }
        o.src = q; const dx = T.x - o.x, dz = T.z - o.z, gap = Math.hypot(dx, dz); if (gap > 40) { o.x = T.x; o.z = T.z; } else { const k = Math.min(1, dt * 2.6); o.x += dx * k; o.z += dz * k; }
        const now = gap > 40 || dt <= 0 ? 0 : gap * Math.min(1, dt * 2.6) / dt; o.v += ((now < 0.25 ? 0 : now) - o.v) * Math.min(1, dt * 5); const want = o.v > 0.5 && gap > 0.4 ? Math.atan2(dx, dz) : T.yaw + q.y; o.yaw += Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw)) * Math.min(1, dt * 5);
        o.dist = Math.hypot(you.x - o.x, you.z - o.z); o.c.pose = POSES[q.pose] || 'stand';
        // a bird sends its height above the ground in place of its speed (a tenth of it, see airborne() in main.js)
        let v = o.v; if (KINDS[o.c.kind].g === 'bird') { o.alt = o.alt === undefined ? q.v * 10 : o.alt + (q.v * 10 - o.alt) * Math.min(1, dt * 2.6); const sits = o.c.pose === 'perch', rate = dt > 0 && o.yaw0 !== undefined ? Math.atan2(Math.sin(o.yaw - o.yaw0), Math.cos(o.yaw - o.yaw0)) / dt : 0; o.yaw0 = o.yaw; o.roll = (o.roll || 0) + (Math.max(-0.75, Math.min(0.75, -rate * 0.8)) - (o.roll || 0)) * Math.min(1, dt * 3); o.wt = (o.wt || 0) + dt; o.dist = Math.hypot(o.dist, o.alt);
          if (o.alt > 0.25 || o.c.pose === 'fly' || o.c.pose === 'soar') { const f = o.c.pose === 'soar' ? 0 : wingsOf(o.c.kind, o.wt, { work: o.v < 4 }); o.c.fly = { y: groundH(o.x, o.z) + o.alt, air: { perch: sits ? 1 : 0, flap: sits ? 0 : f, soar: f || sits ? 0 : 1, dive: 0, brake: 0, launch: 0, roll: sits ? 0 : o.roll, pitch: 0 } }; v = 0; } else o.c.fly = null; }
        o.c.put(o.x, o.z, o.yaw, drawnH); const cd = camera.position.distanceTo(o.c.group.position); o.c.update(dt, v, cd);
        if (q.name) { if (o.text !== q.name + '|' + q.sub + '|' + !!q.donor) label(o); const G = o.c.group.position, k = Math.min(2.4, Math.max(0.4, cd * 0.075)); o.tag.position.set(G.x, G.y + KINDS[o.c.kind].h + 0.14 + k * 0.24, G.z); o.tag.scale.set(k * 2.5, k * 0.625, 1); o.tag.material.opacity = cd < 0.8 ? 0 : Math.min(1, (DROP - cd) / 40); }
      }
      for (const q of near) {
        const sp = SPIRITS[q.spirit] && KINDS[q.spirit] ? q.spirit : ''; let o = live.get(q.id); if (o && o.spirit !== sp && (!sp || readyBeast(sp))) { free(q.id); o = null; }
        if (!o && sp) { if (build > 0 || !readyBeast(sp)) continue; build = 0.5; o = { id: q.id, s: q.s, src: q, spirit: sp, p: animal(sp), yaw: null, ph: hash(q.id) % 7 }; scene.add(o.p.group); live.set(q.id, o); label(o); }
        if (!o) { if (build > 0 || !q.look) continue; if (!ready(modernise(q.look))) { prepare(q.look); continue; } build = 0.5; o = { id: q.id, s: q.s, src: q, spirit: '', p: new Person(q.look, { res: 256, skinRes: 512, pack: { ...(q.pack || randomHiker(100 + hash(q.name) % 9000).pack), ...(q.look.pack?.poles === 'none' ? { poles: null } : {}) } }), yaw: null, ph: hash(q.id) % 7 }; o.key = JSON.stringify(q.look); scene.add(o.p.group); live.set(q.id, o); label(o); o.patch = !!q.donor; if (o.patch) sewPatch(o.p, true); { const was = o.p.onbuild, it = o; o.p.onbuild = () => { was?.(); if (it.patch) sewPatch(it.p, true); }; } }
        o.src = q; if (o.text !== q.name + '|' + q.sub + '|' + !!q.donor) { if (!!q.donor !== !!o.patch && !o.spirit) sewPatch(o.p, (o.patch = !!q.donor)); label(o); }
        const gap = q.s - o.s; if (Math.abs(gap) > 60) o.s = q.s; const v = q.v > 0.05 ? q.v : 0, step = v * q.d * dt / D.stretchAt(o.s); o.s += step + (gap - step) * Math.min(1, dt * 0.5); const moving = Math.max(v, Math.min(2.2, Math.abs(gap) * 0.5) > 0.25 ? Math.min(2.2, Math.abs(gap) * 0.5) : 0);
        const at = spot(o, q.camp ? 3.4 : 0.95), G = o.p.group, dx = you.x - at.x, dz = you.z - at.z, dist = you.ghost ? 99 : Math.hypot(dx, dz), face = !moving && dist < 9 ? Math.atan2(dx, dz) : at.yaw + (q.camp ? 0.8 : 0); G.position.set(at.x, at.y, at.z); o.yaw = o.yaw === null ? face : o.yaw + Math.atan2(Math.sin(face - o.yaw), Math.cos(face - o.yaw)) * Math.min(1, dt * 4); G.rotation.y = o.yaw;
        const jig = !moving && !q.camp && q.p?.st >= 3 && q.kind === 'player', bt = performance.now() / 1000 * 1.867 * Math.PI; if (jig) { G.position.y += Math.abs(Math.sin(bt)) * 0.05; G.rotation.y += Math.sin(bt / 2) * 0.4; }      // they dance (dance.js): a simple version of it
        o.p.update(dt, { speed: moving, grade: moving ? D.gradeAt(o.s) * q.d : 0, load: 0.3, cheer: jig ? 0.5 + 0.45 * Math.sin(bt + o.ph) : o.popT > 2.6 ? 0.7 : 0, talk: !moving && dist < 6 && Math.sin(performance.now() / 900 + o.ph) > 0.3 });
        if (q.camp && !o.camp) { o.camp = new THREE.Group(); const K = new Kit(hash(q.id)); K.frame.identity(); tentAt(K, [0xb8703a, 0x3f6f96, 0x4d6b3a][hash(q.id) % 3], hash(q.id) % 2); K.build(mats(), o.camp); const t = spot(o, 5.4); o.camp.position.set(t.x, t.y, t.z); o.camp.rotation.y = t.yaw - Math.PI / 2; scene.add(o.camp); } else if (!q.camp && o.camp) { o.camp.removeFromParent(); o.camp.traverse((m) => m.geometry?.dispose()); o.camp = null; }
        const h = 2.02 * (o.p.height || 1.75) / 1.75, cd = camera.position.distanceTo(G.position), k = Math.min(2.4, Math.max(0.55, cd * 0.085)); o.tag.position.set(at.x, at.y + h + 0.12 + k * 0.24, at.z); o.tag.scale.set(k * 2.5, k * 0.625, 1); o.tag.material.opacity = cd < 1.2 ? 0 : Math.min(1, (DROP - cd) / 40); o.dist = dist;
        if (o.popT > 0) { o.popT -= dt; o.pop.position.set(at.x, at.y + h + 0.55 + k * 0.55 + (4.5 - o.popT) * 0.05, at.z); o.pop.scale.setScalar(Math.max(0.5, cd * 0.07)); o.pop.material.opacity = Math.min(1, o.popT); if (o.popT <= 0) { o.pop.removeFromParent(); o.pop = null; } }
      }
    },
    pop(id, e) { const o = live.get(id); if (o) bubble(o, e); return !!o; },
    head(id, v) { const o = live.get(id); if (!o?.p) return null; v.copy(o.p.group.position); v.y += 2.05 * (o.p.height || 1.75) / 1.75; const k = Math.min(2.4, Math.max(0.55, camera.position.distanceTo(o.p.group.position) * 0.085)); v.y += 0.12 + k * 0.5; return v; },      // just above the name
    talker(max) { let b = null; for (const o of live.values()) if (o.p && o.src.kind === 'player' && o.dist < max && (!b || o.dist < b.dist)) b = o; return b; },
    critter: (id) => live.get(id)?.c || null, at: (id) => live.get(id) || null,
    nearest(max = 26) { let b = null; for (const o of live.values()) if (!o.c && o.dist < max && (!b || o.dist < b.dist)) b = o; return b; },
    tap(ray) { let b = null, bd = 0.9; for (const o of live.values()) { V.copy((o.c || o.p).group.position); V.y += 1.1; const d = ray.ray.distanceToPoint(V); if (d < bd) { bd = d; b = o; } } return b?.src || null; },
    clear() { for (const id of [...live.keys()]) free(id); }, get count() { return live.size; }, live
  };
}
