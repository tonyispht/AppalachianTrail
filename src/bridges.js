// The footbridges of the trail: every bridge in the National Park Service / ATC survey (data/features.json), at its surveyed spot and with its
// real length, width, railings and make (hewn logs, lumber on girders, steel truss, suspension). Built about 230 m ahead, removed after you pass.
import * as THREE from 'three';
import FEAT from '../data/features.json';
import ROADX from '../data/roads.json';
import { pads, nearest } from './world.js';
import { Kit, mats } from './build.js';
import { rng } from './util.js';
import { waterK } from './land.js';

const ROAD = /\b(highway|hwy|route|rte|interstate|i-\d+|us[- ]?\d+|sr[- ]?\d+|street|st\.? bridge|avenue|parkway|road bridge)\b/i, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const skip = (m) => (m > 166.2 && m < 168) || (m > 469.9 && m < 471.5);         // Fontana Dam and Damascus are built by hand
export const BRIDGES = []; for (const [m, name, len, wide, make, rails, type, deck, over] of FEAT.bridges) { const l = BRIDGES[BRIDGES.length - 1]; if (skip(m)) continue; const b = { m, name, len, wide, make, rails, type, deck, over, car: ROAD.test(name) && wide > 3 }; if (l && (m - l.m) * 1609 < 5) { if (len > l.len) BRIDGES[BRIDGES.length - 1] = b; continue; } BRIDGES.push(b); }
// boardwalks (Pochuck, the Vernon marshes, bogs further north): the same decks, low over the ground, in pieces of about 36 m
// a road goes through a boardwalk, not under it: the boards end a step from the asphalt on either side (AT-50)
const LAID = FEAT.tread.flatMap(([a, b, k]) => { if (k !== 3) return [[a, b, k]]; const out = []; let from = a; for (const [m, , c, , over] of ROADX) { if (m <= a || m >= b || over || c === 'rail' || c === 'motorway') continue; const g = (c === 'secondary' || c === 'primary' || c === 'trunk' ? 6.5 : c === 'service' || c === 'track' ? 3.6 : 5.2) / 1609.344; if (m - g > from) out.push([from, m - g, k]); from = Math.max(from, m + g); } if (from < b) out.push([from, b, k]); return out; });
for (const [a, b, k] of LAID) if (k === 3 && !skip(a) && (b - a) * 1609.344 > 5) { const L = (b - a) * 1609.344, n = Math.ceil(L / 36); for (let i = 0; i < n; i++) { const m = a + (b - a) * (i + 0.5) / n; if (!BRIDGES.some((q) => !q.walk && Math.abs(q.m - m) * 1609 < q.len / 2 + 3)) BRIDGES.push({ m, name: '', len: L / n + 0.05, wide: L > 100 ? 1.35 : 0.8, make: 3, rails: 0, type: 3, deck: 4, over: 5, walk: true }); } }
// what the tread is made of where it is not earth or rock: 1 asphalt 2 gravel 3 boardwalk (0 = the forest floor)
export function treadAt(mi) { const T = FEAT.tread; let a = 0, b = T.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (T[c][0] <= mi) a = c; else b = c - 1; } for (let i = a; i >= Math.max(0, a - 2); i--) if (T[i] && mi >= T[i][0] && mi <= T[i][1]) return T[i][2]; return 0; }

export function makeBridges({ scene, D, groundH, world, getS, getDir }) {
  const live = new Map(), list = BRIDGES.map((b) => ({ ...b, s: b.m * D.MI }));
  D.addNarrow(list.filter((e) => !e.car).map((e) => { const len = Math.max(2, Math.min(e.len, 900)); return [e.s - len / 2, e.s + len / 2, Math.max(0.24, e.wide / 2)]; }));
  function build(e) {
    const len = Math.max(2, Math.min(e.len, 900)), s0 = Math.max(4, e.s - len / 2), s1 = Math.min(D.TOTAL_M - 4, s0 + len), half = Math.max(0.24, Math.min(e.wide, 3.6) / 2), R = rng(Math.round(e.m * 1000)), n = Math.max(2, Math.ceil(len / 1.2)), P = [];
    for (let i = 0; i <= n; i++) P.push(D.pathPos(s0 + (s1 - s0) * i / n, {}));
    // a bridge is straight from bank to bank and sags or climbs only a little
    const a = P[0], b = P[n], long = len > 60, top = Math.max(a.y, b.y);
    P.forEach((p, i) => { const t = i / n, y = a.y + (b.y - a.y) * t; p.y = (e.walk ? p.y + 0.12 : long ? Math.max(p.y, y - 0.4) : y) + 0.12 + (e.type === 11 ? -Math.sin(t * Math.PI) * len * 0.012 : 0); if (len < 40 && !e.walk) { p.x = p.x * 0.25 + (a.x + (b.x - a.x) * t) * 0.75; p.z = p.z * 0.25 + (a.z + (b.z - a.z) * t) * 0.75; } });
    const at = (x, z) => {                                      // nearest point of the deck: [distance, height, 0..1 along]
      let bd = 1e9, by = 0, bt = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q.x - p.x, dz = q.z - p.z, l2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / l2)), d = (p.x + dx * t - x) ** 2 + (p.z + dz * t - z) ** 2; if (d < bd) { bd = d; by = p.y + (q.y - p.y) * t; bt = (i + t) / n; } } return [Math.sqrt(bd), by, bt]; };
    const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, reach = len / 2 + 7;
    // under the deck the ground is what the lidar measured, not the level of the path
    const bed = (x, z, h, t, d) => { const f = D.demFine(D.latOf(z), D.lonOf(x)) - 1.1 * waterK(D.latOf(z), D.lonOf(x)), g = f === f ? Math.min(h, f) : h, k = Math.min(1, Math.min(t, 1 - t) * len / 1.1) * Math.max(0, Math.min(1, (6 - d) / 2.5)); return h + (Math.min(g, by0(t) - 0.45) - h) * k; };
    const by0 = (t) => { const u = t * n, i = Math.min(n - 1, Math.floor(u)); return P[i].y + (P[i + 1].y - P[i].y) * (u - i); };
    const deck = { s0, s1, P, frame: D.frame.id }; if (!e.car && !e.walk && len < 40) D.decks.push(deck);
    const pad = { x: cx, z: cz, r: 0, reach, bridge: true,
      touch: (x0, z0, w) => P.some((p) => p.x > x0 - 6.5 && p.x < x0 + w + 6.5 && p.z > z0 - 6.5 && p.z < z0 + w + 6.5),      // only the strip along the deck is redrawn
      avoid(x, z, m) { if (Math.hypot(x - cx, z - cz) > reach + m) return false; return at(x, z)[0] < half + 0.4 + m * 0.4; },
      under(x, z, h) { if (Math.hypot(x - cx, z - cz) > reach) return h; const [d, , t] = at(x, z); return d > 6 ? h : bed(x, z, h, t, d); },
      shape(x, z, h) { if (Math.hypot(x - cx, z - cz) > reach) return h; const [d, y, t] = at(x, z); if (d > 6) return h; const inside = t > 0.001 && t < 0.999; return d < half + 0.12 && inside ? y + 0.03 : inside ? bed(x, z, h, t, d) : h; } };
    pads.push(pad); world.refresh([pad]);
    if (e.car) { return { pad, G: null }; }                     // a road bridge: roads.js draws the road
    const K = new Kit(Math.round(e.m * 100)), G = new THREE.Group(), O = V(a.x, a.y, a.z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), One = V(1, 1, 1), X = V(1, 0, 0), logs = e.make === 5 || (e.deck === 6), steel = e.make === 6, wood = 0x8f7a5e, grey = 0x9a9080;
    const L = P.map((p) => V(p.x - O.x, p.y - O.y, p.z - O.z)), span = (i) => { const d = L[Math.min(n, i + 1)].clone().sub(L[Math.max(0, i - 1)]).normalize(), r = V(-d.z, 0, d.x).normalize(); return [d, r]; };
    const beam = (p, q, w, t, col, k = 'board') => { const d = q.clone().sub(p), l = d.length(), m = p.clone().add(q).multiplyScalar(0.5); Q.setFromUnitVectors(X, d.normalize()); M.compose(m, Q, One); if (k === 'log') { M.compose(m, Q.setFromUnitVectors(UP, d), One); K.log(col, l, w, M.clone(), 8); } else K.board(col, l + 0.02, w, t, M.clone()); };
    if (logs && half < 0.75 && len < 16) {                       // one or two hewn logs, flattened on top
      const k = half > 0.42 ? 2 : 1; for (let j = 0; j < k; j++) { const [, r] = span(0), o = r.clone().multiplyScalar((j - (k - 1) / 2) * half); beam(L[0].clone().add(o).add(V(0, -0.17, 0)), L[n].clone().add(o).add(V(0, -0.17, 0)), k > 1 ? half * 0.56 : half * 0.8, 0, 0x7d6b53, 'log'); }
    } else {
      const steps = Math.min(900, Math.round(len / 0.16)), over = 0.04;      // planks across, on two or three girders
      for (let i = 0; i < steps; i++) { const t = (i + 0.5) / steps * n, j = Math.min(n - 1, Math.floor(t)), p = L[j].clone().lerp(L[j + 1], t - j), [d] = span(j), yaw = Math.atan2(d.x, d.z); M.compose(p.add(V(0, -0.02 + (R() - 0.5) * 0.006, 0)), Q.setFromEuler(new THREE.Euler(-Math.asin(d.y), yaw, 0, 'YXZ')), One); K.board(e.deck === 7 ? 0x6f7475 : e.deck === 2 ? 0xa9a69e : i % 9 ? wood : grey, half * 2 + over + R() * 0.04, len > 140 ? len / steps * 0.96 : 0.145, 0.045, M.clone()); }
      const gird = half > 0.9 ? [-1, 0, 1] : [-1, 1]; for (let i = 0; i < n; i++) for (const g of gird) { const [, r] = span(i), o = r.clone().multiplyScalar(g * (half - 0.14)).add(V(0, -0.19, 0)); beam(L[i].clone().add(o), L[i + 1].clone().add(o), 0.11, 0.26, steel ? 0x5a4a3e : 0x6e5f4a); }
    }
    const sides = e.rails >= 2 || (e.over === 4 && len > 15) ? [-1, 1] : e.rails === 1 ? [1] : [], post = Math.max(1, Math.round(1.8 / (len / n)));
    for (const g of sides) { const tops = []; for (let i = 0; i <= n; i += post) { const [, r] = span(i), o = r.clone().multiplyScalar(g * (half + 0.05)), p = L[i].clone().add(o); beam(p.clone().add(V(0, -0.2, 0)), p.clone().add(V(0, 1.05, 0)), logs ? 0.05 : 0.09, 0.09, wood, logs ? 'log' : 'board'); tops.push(p); }
      for (let i = 0; i + 1 < tops.length; i++) for (const h of [1.05, 0.55]) beam(tops[i].clone().add(V(0, h, 0)), tops[i + 1].clone().add(V(0, h, 0)), logs ? 0.045 : 0.09, 0.04, wood, logs ? 'log' : 'board');
      if (e.type === 11) { const [, r] = span(0), o = r.clone().multiplyScalar(g * (half + 0.12)), H = Math.max(2.6, len * 0.075); for (const i of [0, n]) beam(L[i].clone().add(o).add(V(0, -1, 0)), L[i].clone().add(o).add(V(0, H, 0)), 0.24, 0.24, 0x6b6257); let q = null; for (let i = 0; i <= 24; i++) { const t = i / 24, p = L[Math.min(n, Math.round(t * n))].clone().add(o); p.y += 1.15 + (H - 1.15) * (2 * t - 1) ** 2; if (q) beam(q, p, 0.035, 0.035, 0x3c4043); if (i % 2) beam(p, V(p.x, L[Math.min(n, Math.round(t * n))].y, p.z), 0.012, 0.012, 0x3c4043); q = p; } }      // main cables and hangers
      if ((e.type === 4 || e.type === 8) && len > 10) { const bays = Math.max(4, Math.round(len / 3)), H = 1.9; let q = null; for (let i = 0; i <= bays; i++) { const j = Math.round(i / bays * n), [, r] = span(j), p = L[j].clone().add(r.multiplyScalar(g * (half + 0.12))), u = p.clone().add(V(0, H, 0)); beam(p.clone().add(V(0, -0.25, 0)), u, 0.11, 0.11, 0x5e3f30); if (q) { beam(q[1], u, 0.13, 0.13, 0x5e3f30); beam(i % 2 ? q[0] : q[1], i % 2 ? u : p, 0.08, 0.08, 0x5e3f30); } q = [p, u]; } } }      // a truss either side
    // stone or timber footings, and legs under the long ones
    if (!e.walk) for (const [i, g] of [[0, 1], [n, -1]]) { const [d] = span(i), p = L[i]; M.compose(p.clone().addScaledVector(d, g * 0.15).add(V(0, -0.62, 0)), Q.setFromEuler(new THREE.Euler(0, Math.atan2(d.x, d.z), 0)), One); K.addM('stone', new THREE.BoxGeometry(half * 2 + 0.3, 0.9, 0.55), 0x8d897e, M.clone()); }
    if (len > 24 && e.type !== 11) { const legs = Math.floor(len / 12); for (let k = 1; k < legs; k++) { const i = Math.round(k / legs * n), [, r] = span(i), w = P[i], f = D.demFine(D.latOf(w.z), D.lonOf(w.x)), g = f === f ? f : w.y - 3; if (w.y - g > 0.8) for (const s of [-1, 1]) beam(L[i].clone().addScaledVector(r, s * (half - 0.1)).add(V(0, -0.2, 0)), L[i].clone().addScaledVector(r, s * (half + 0.05)).add(V(0, g - w.y - 0.6, 0)), steel ? 0.2 : 0.16, 0.2, steel ? 0x5e5a52 : 0x6e5f4a); } }
    K.build(mats(), G); G.position.copy(O); scene.add(G);
    return { pad, G, deck };
  }
  function drop(o) { if (o.deck) { const i = D.decks.indexOf(o.deck); if (i >= 0) D.decks.splice(i, 1); } if (o.G) { scene.remove(o.G); o.G.traverse((m) => m.geometry?.dispose()); } const i = pads.indexOf(o.pad); if (i >= 0) pads.splice(i, 1); world.refresh([o.pad]); }
  return {
    reset() { D.decks.length = 0; for (const o of live.values()) { if (o.G) { scene.remove(o.G); o.G.traverse((m) => m.geometry?.dispose()); } const i = pads.indexOf(o.pad); if (i >= 0) pads.splice(i, 1); } live.clear(); }, live,
    tick() {
      const s = getS(), d = getDir(); let last = -1;
      for (const e of list) { const ahead = (e.s - s) * d, o = live.get(e), more = e.len / 2; if (!o && ahead < 220 + more && ahead > -60 - more) live.set(e, build(e)); else if (o && (ahead > 330 + more || ahead < -110 - more)) { drop(o); live.delete(e); } }
      // a deck is laid over whatever was dug under it: keep bridges at the end of the list
      if (live.size) { for (let i = 0; i < pads.length; i++) if (!pads[i].bridge) last = i; for (const o of live.values()) { const i = pads.indexOf(o.pad); if (i >= 0 && i < last) { pads.splice(i, 1); pads.push(o.pad); last--; world.refresh([o.pad]); } } }
    }
  };
}
