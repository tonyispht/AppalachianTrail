// Camp anywhere: finds a level spot for a tent, tarp, bivy or sleeping bag, or two good trees for a hammock near where you stand, and builds the camp there.
// The same file in all four trail games. The camp looks to main.js like a shelter (`active`), marked with wild: true.
import { seatLog } from './sitting.js';
import * as THREE from 'three';
import { Kit, backpack, makeFire } from './build.js';
import { drawBed, drawHammock, rope, bedMats, wideOf } from './bed.js';
import * as D from './data.js';
import { groundH, waterAt, nearest, pads, clears } from './world.js';

export const TENT = { tilt: 0.17, bump: 0.17, path: 2.8 }, HAMMOCK = { min: 2.9, max: 8.5, best: 4.6, path: 1.6 };
const taken = (x, z, m) => pads.some((p) => (p.avoid ? p.avoid(x, z, m) : p.r > 0 && Math.hypot(x - p.x, z - p.z) < p.r + m));          // roads, buildings, privies
const SURFACE = 'surfaceAt', lane = (s) => (D[SURFACE] ? { 1: 4.5, 2: 12.5, 3: 4.5, 4: 4.5, 5: 4.5 }[D[SURFACE](s / D.MI)[1]] || 0 : 0);          // Florida walks some roads and levees: keep off them
const segD = (px, pz, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t); };

// the plane through the ground under a bed (hw, hl: half its width and length): how far it leans (radians) and the worst bump over it (metres)
function lie(x, z, yaw, H, hw = 0.9, hl = 1.35) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = []; for (const v of [-hl, 0, hl]) for (const u of [-hw, 0, hw]) P.push([u, v, H(x + u * c + v * s, z - u * s + v * c)]);
  const m = P.reduce((a, p) => a + p[2], 0) / 9, a = P.reduce((q, p) => q + p[0] * p[2], 0) / (6 * hw * hw), b = P.reduce((q, p) => q + p[1] * p[2], 0) / (6 * hl * hl); let bump = 0; for (const p of P) bump = Math.max(bump, Math.abs(p[2] - m - a * p[0] - b * p[1]));
  return { tilt: Math.atan(Math.hypot(a, b)), bump, y: m, a, b };
}

// the best spot on the ground within `reach` metres, or { why } it cannot be done. small: a bivy or a sleeping bag; wide: extra room at the sides
export function tentSpot(world, x, z, reach, kind = 'tent', wide = 0) {
  const small = kind === 'bivy' || kind === 'cowboy', hw = small ? 0.4 : 0.9 + wide * 0.5, hl = small ? 1.05 : 1.35, gap = small ? 0.5 : 1.05 + wide, name = { tent: 'a tent', tarp: 'a tarp' }[kind] || 'a bed';
  const T = world.standing(x, z, reach + 3), miss = { slope: 0, wet: 0, trees: 0, near: 0 }; let best = null;
  for (let r = 0; r <= reach; r += 0.8) for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) {
    const a = i / n * 6.283 + r, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (best && r * 0.12 > best.score) return best;
    const g = Math.hypot(groundH(px + 1.2, pz) - groundH(px - 1.2, pz), groundH(px, pz + 1.2) - groundH(px, pz - 1.2)) / 2.4; if (g > 0.24) { miss.slope++; continue; }
    if (taken(px, pz, small ? 1.4 : 1.9)) { miss.near++; continue; } const n0 = nearest(px, pz, 260); if (!n0 || n0.d < Math.max(TENT.path, lane(n0.s))) { miss.near++; continue; }
    let bad = false; for (const [u, v] of (small ? [[0, 0], [0.7, 0], [-0.7, 0], [0, 1.1], [0, -1.1]] : [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.6], [0, -1.6]])) if (waterAt(px + u, pz + v).depth > 0) { bad = true; break; } if (bad) { miss.wet++; continue; }
    let any = false;
    for (let k = 0; k < 6; k++) {
      const yaw = k * Math.PI / 6, A = { x: px - Math.sin(yaw) * 1.1, z: pz - Math.cos(yaw) * 1.1 }, B = { x: px + Math.sin(yaw) * 1.1, z: pz + Math.cos(yaw) * 1.1 }; if (T.some((t) => segD(t.x, t.z, A, B) < gap + t.r)) continue; any = true;
      const l = lie(px, pz, yaw, groundH, hw, hl); if (l.tilt > TENT.tilt || l.bump > TENT.bump) continue;
      const score = l.tilt * 9 + l.bump * 7 + r * 0.12; if (!best || score < best.score) best = { kind, x: px, z: pz, yaw, score, d: r, s: n0.s };
    }
    if (!any) miss.trees++; else miss.slope++;
  }
  if (best) return best; const top = Object.entries(miss).sort((a, b) => b[1] - a[1])[0][0];
  return { why: { slope: `Too sloped or bumpy for ${name} here`, wet: `Too wet for ${name} here`, trees: `No room for ${name} between the trees`, near: 'Too close to the trail or a building' }[top] };
}

// the best pair of trees for a hammock within `reach` metres, or { why }
export function hammockSpot(world, x, z, reach) {
  const T = world.standing(x, z, reach + 3).filter((t) => t.r > 0.06 && t.r < 0.9); let best = null, pairs = 0;
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j], l = Math.hypot(a.x - b.x, a.z - b.z); if (l < HAMMOCK.min || l > HAMMOCK.max) continue; const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, d = Math.hypot(mx - x, mz - z); if (d > reach) continue;
    const score = d * 0.12 + Math.abs(l - HAMMOCK.best) * 0.35; if (best && score >= best.score) continue; pairs++;
    if (T.some((t) => t !== a && t !== b && segD(t.x, t.z, a, b) < 0.6 + t.r)) continue;
    const ga = groundH(a.x, a.z), gb = groundH(b.x, b.z); if (Math.abs(ga - gb) > 1.4) continue;
    const y = (ga + gb) / 2 + 1.8, w = waterAt(mx, mz), gm = Math.max(groundH(mx, mz), w.depth > 0 ? w.y : -1e9), gap = y - 1.2 - gm; if (w.depth > 0.9 || gap < 0.3 || gap > 1.35) continue;      // over shallow water is fine: that is what they are for
    let ok = true; for (const q of [0.15, 0.5, 0.85]) { const qx = a.x + (b.x - a.x) * q, qz = a.z + (b.z - a.z) * q, n = nearest(qx, qz, 260); if (!n || n.d < Math.max(HAMMOCK.path, lane(n.s)) || taken(qx, qz, 1)) { ok = false; break; } } if (!ok) continue;
    best = { kind: 'hammock', x: mx, z: mz, a, b, l, y, score, d, s: nearest(mx, mz, 260).s };
  }
  return best || { why: T.length < 2 ? 'No two trees near enough for a hammock' : pairs ? 'These trees stand on too steep a slope, or in the way' : 'No two trees the right distance apart' };
}

/* ---------- building it ---------- */
// o: { mile, ele (ft), fire (allowed here), bed (what you sleep in, bed.js), from: { x, z } (where you are coming from) }
export function buildWild(scene, world, site, o) {
  const G = new THREE.Group(), seed = Math.round(Math.abs(site.x * 7 + site.z * 13)) + 3, ground = site.kind !== 'hammock', small = site.kind === 'bivy' || site.kind === 'cowboy', wide = wideOf(o.bed, site.kind), H = (x, z) => world.drawnH(x, z), T = world.standing(site.x, site.z, 11), own = []; let ax, az;
  const from = new THREE.Vector2(o.from.x - site.x, o.from.z - site.z);
  if (ground) { ax = Math.sin(site.yaw); az = Math.cos(site.yaw); if (from.x * ax + from.y * az < 0) { ax = -ax; az = -az; } for (const q of [-1, 0, 1]) own.push({ x: site.x + ax * q, z: site.z + az * q, r: small ? 0.85 : 1.35 + wide }); }          // the door faces you
  else { const l = site.l, ux = (site.b.x - site.a.x) / l, uz = (site.b.z - site.a.z) / l; ax = -uz; az = ux; if (from.x * ax + from.y * az < 0) { ax = -ax; az = -az; } for (const q of [-1.5, -0.5, 0.5, 1.5]) own.push({ x: site.x + ux * q, z: site.z + uz * q, r: 1.0 }); }
  const sx = az, sz = -ax, at = (f, s) => ({ x: site.x + ax * f + sx * s, z: site.z + az * f + sz * s }), room = (p, m) => !T.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r + m) && !(waterAt(p.x, p.z).depth > 0.02) && !taken(p.x, p.z, m) && (nearest(p.x, p.z, 260)?.d ?? 0) > m + 0.6;
  // where you stand, and a small fire if there is a dry and open place for one
  const pick = (L, m) => L.map(([f, s]) => at(f, s)).find((p) => room(p, m)), tent = ground;
  const stand = pick(tent ? [[2.7, 1.1], [2.7, -1.1], [3.2, 0], [0, 2.2], [0, -2.2]] : [[1.6, 0.5], [1.6, -0.5], [1.9, 0], [-1.6, 0]], 0.35) || at(tent ? 2.6 : 1.5, 0.6);
  let spot = o.fire ? pick(tent ? [[3.9, -1.0], [3.9, 1.0], [4.4, 0], [4.8, -1.8], [4.8, 1.8]] : [[3.2, -1.2], [3.2, 1.2], [3.6, 0], [4.2, 1.5], [4.2, -1.5]], 1.0) : null; if (spot && Math.hypot(spot.x - stand.x, spot.z - stand.z) < 1.1) spot = null;
  // a log to sit on, on the far side of the fire so your face is to the light and to whoever is looking; without a fire, by the door
  const seat = (() => {
    const c = spot || stand, r = spot ? 1.42 : 0, back = Math.atan2(site.x - c.x, site.z - c.z); let b = null, bq = 1e9;
    for (let i = 0; i < (spot ? 24 : 1); i++) { const a = back + i * Math.PI / 12, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; let q = Math.abs(Math.abs(Math.atan2(Math.sin(a - back), Math.cos(a - back))) - 0.95) + Math.abs(H(x, z) - H(c.x, c.z)) * 3; if (spot && !room({ x, z }, 0.42)) q += 9; const near = own.reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.z - z) - o.r), 9); if (near < 0.3) q += (0.3 - near) * 5; if (q < bq) { bq = q; b = { x, z, yaw: spot ? Math.atan2(c.x - x, c.z - z) : Math.atan2(ax, az) + 0.3 }; } }
    b.y = H(b.x, b.z); return b;
  })(); own.push({ x: seat.x, z: seat.z, r: 0.6 });
  if (spot) own.push({ x: spot.x, z: spot.z, r: 1.2 }); own.push({ x: stand.x, z: stand.z, r: 0.5 });
  // the camera stands where no trunk is in the way
  const aim = new THREE.Vector3(site.x, (tent ? groundH(site.x, site.z) + (small ? 0.2 : 0.55) : site.y - 0.55), site.z); let eye = null, bs = 1e9;
  for (const r of [4.6, 3.8, 5.4]) for (let i = -5; i <= 5; i++) { const a = Math.atan2(ax, az) + i * 0.24, x = site.x + Math.sin(a) * r, z = site.z + Math.cos(a) * r, g = Math.max(groundH(x, z), waterAt(x, z).depth > 0 ? waterAt(x, z).y : -1e9); let q = Math.abs(Math.abs(i) - 2.4) * 0.12 + Math.abs(r - 4.6) * 0.2 + Math.abs(g - aim.y) * 0.25; for (const t of T) { if (t.x === site.a?.x || t.x === site.b?.x) continue; const d = segD(t.x, t.z, { x, z }, site) - t.r; if (d < 0.5) q += (0.5 - d) * 8; } if (spot && Math.hypot(spot.x - x, spot.z - z) < 2.8) q += 2; if (q < bs) { bs = q; eye = new THREE.Vector3(x, g + 1.55, z); } }
  for (const q of [0.35, 0.7, 1]) own.push({ x: site.x + (eye.x - site.x) * q, z: site.z + (eye.z - site.z) * q, r: q < 1 ? 0.2 : 0.7 });          // nothing leafy in front of the camera
  clears.push(...own); world.refresh(own.map((c) => ({ ...c, reach: c.r + 14 })));          // the ferns and brush make way; the ground and the trees stay as they are

  // the bed itself: drawn again whenever another kind or colour is picked
  let bag = null;          // where the sleeping bag lies inside it, head at -z
  const paint = (bed) => {
    for (const c of [...G.children]) { G.remove(c); c.geometry?.dispose(); } const K = new Kit(seed);
    if (ground) {
      const yaw = Math.atan2(ax, az), l = lie(site.x, site.z, yaw, groundH, small ? 0.4 : 0.9, small ? 1.05 : 1.35), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), n = new THREE.Vector3(-l.a, 1, -l.b).normalize().applyQuaternion(q);
      drawBed(K, bed, site.kind); G.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(q); G.position.set(site.x, l.y + 0.012 + l.bump * 0.35, site.z);
    } else {
      G.position.set(site.x, site.y, site.z); G.rotation.y = Math.atan2(-(site.b.z - site.a.z), site.b.x - site.a.x); G.updateMatrixWorld(true); const q = drawHammock(K, bed, site.l, site.a.r, site.b.r);
      for (const [p, [x, z]] of q.ties) { const w = G.localToWorld(new THREE.Vector3(x, 0, z)), g = groundH(w.x, w.z) - site.y; if (g < p[1]) rope(K, 'cloth', 0xd8d2b8, 0.004, p, [x, g, z], 3); }
      const bl = G.worldToLocal(new THREE.Vector3(stand.x, 0, stand.z)), side = Math.sign(bl.z) || 1, bx = -site.l / 2 + 0.1, bz = side * (site.a.r + 0.2), bw = G.localToWorld(new THREE.Vector3(bx, 0, bz)); if (!(waterAt(bw.x, bw.z).depth > 0)) backpack(K, 0x35506a, bx, groundH(bw.x, bw.z) - site.y + 0.02, bz, side > 0 ? 0 : Math.PI, -0.12);
    }
    bag = K.bagAt || null; K.build(bedMats(), G);
  }; paint(o.bed);
  scene.add(G);
  const F = makeFire(null, !!spot), fire = F.group, fp = spot || at(tent ? 1.9 : 0.9, tent ? -0.6 : -0.3), fw = waterAt(fp.x, fp.z); fire.position.set(fp.x, Math.max(H(fp.x, fp.z), fw.depth > 0 ? fw.y : -1e9) + 0.02, fp.z); let lamp = null;
  if (!spot) { for (const c of fire.children) if (!c.isLight) c.visible = false; F.light.color.set(0xffe2b8); lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff0d0 })); lamp.position.y = tent ? 0.12 : site.y + 0.3 - fire.position.y; if (!tent) { fire.position.x = site.x; fire.position.z = site.z; F.light.position.y = lamp.position.y; } lamp.visible = false; fire.add(lamp); }      // no fire: a lamp by the door, or hung under the tarp
  scene.add(fire); const log = seatLog(scene, seat, 1.75, 1.0);

  const view = { eye, at: aim }, M = bedMats();
  return {
    wild: true, kind: site.kind, site, seat, log, restyle: paint,
    // in bed: on your back in the bag, feet to the door. Puts the hiker's group there (h: how tall)
    tuck(g, h) {
      const ham = !ground, m = new THREE.Matrix4(); G.updateMatrixWorld(true);
      if (ham) m.makeRotationY(-Math.PI / 2).setPosition(0, -0.95, 0); else if (bag) m.copy(bag); else m.makeTranslation(-0.05, 0.03, 0);
      m.premultiply(G.matrixWorld).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, ham ? 0 : 0.13, ham ? h * 0.53 : h - 0.96)); m.decompose(g.position, g.quaternion, new THREE.Vector3());
    }, stand: { ...stand, yaw: Math.atan2(-(site.x - stand.x), -(site.z - stand.z)) + ((stand.x - site.x) * sx + (stand.z - site.z) * sz > 0 ? -0.5 : 0.5) }, fireOk: !!spot, s: site.s, G, fire, flames: F.flames, light: F.light, mine: G, privy: null, social: null, lit: false,
    data: { n: `camp in the woods, mile ${o.mile.toFixed(1)}`, m: o.mile, e: o.ele, k: 'own', off: 0 },
    views: { arrive: { at: aim }, sleep: view, eat: view },
    // the whole camp from outside: what to look at (between the bed and the fire), how much of it to each side, and the clearest way to look from
    orbit: (() => { const f = spot ? 1.3 : 0.5, c = at(f, 0), hw = ground ? 2.7 + wide * 2 : site.l / 2 + 0.9, near = world.standing(site.x, site.z, 13); c.y = Math.max(groundH(c.x, c.z), waterAt(c.x, c.z).depth > 0 ? waterAt(c.x, c.z).y : -1e9) + (ground ? 0.5 : 0.8); let b = 0, bq = 1e9;
      for (let i = -9; i <= 9; i++) { const a = Math.atan2(ax, az) + i * 0.16, x = c.x + Math.sin(a) * 8, z = c.z + Math.cos(a) * 8; let q = Math.abs(Math.abs(i) - 3) * 0.12 + Math.max(0, groundH(x, z) - c.y - 1) * 0.8; for (const t of near) { if (t.x === site.a?.x || t.x === site.b?.x) continue; const n = segD(t.x, t.z, { x, z }, c) - t.r; if (n < 1) q += (1 - n) * 2.2; } if (q < bq) { bq = q; b = a; } }
      return { c, hw, yaw: b }; })(),
    tick(t, night) { if (spot) F.tick(t, this.lit); else { F.flames.visible = false; lamp.visible = !!this.lit; F.light.intensity = this.lit ? 2.4 : 0; } M.tent.emissiveIntensity = this.lit && site.kind === 'tent' ? 0.22 * (night || 0) : 0; },
    dispose() { log.dispose(); scene.remove(G, fire); for (const r of [G, fire]) r.traverse((q) => q.geometry?.dispose()); M.tent.emissiveIntensity = 0; for (const c of own) { const i = clears.indexOf(c); if (i >= 0) clears.splice(i, 1); } world.refresh(own.map((c) => ({ ...c, reach: c.r + 14 }))); }
  };
}

// what the card says once you have crawled in
const IN = { tent: 'Zipped in, boots by the door.', hammock: 'In your hammock, swaying a little.', tarp: 'Under the tarp, snug in your bag.', bivy: 'Zipped up to your nose.', cowboy: 'In your bag, looking straight up at the sky.' };
export const inBed = (kind, fire) => `${IN[kind] || IN.tent} ${fire ? (kind === 'tent' || kind === 'bivy' ? 'The fire crackles outside.' : 'The fire crackles.') : 'Not a sound but the woods.'}`;
