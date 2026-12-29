// What you sleep in: tents, hammocks, tarps, bivy sacks and cowboy camping, in the kinds and colours you pick.
// The same file in all four trail games; the choice is kept in this browser, so every trail uses the same setup.
import * as THREE from 'three';
import { Kit, mats, sleepingBag, backpack } from './build.js';
import { PICKS, kindOf } from './gear.js';

export const BEDS = { tent: ['⛺', 'Tent'], hammock: ['🌲', 'Hammock'], tarp: ['🔺', 'Tarp'], bivy: ['🛌', 'Bivy sack'], cowboy: ['🌌', 'Cowboy camp'] };
// the choices for each kind: [field, label, [[value, name], ...]]
export const TYPES = {
  tent: [['tent', 'Tent', [['dome', 'Dome'], ['palace', 'Two-person dome'], ['ridge', 'Trekking pole'], ['mid', 'Pyramid'], ['tunnel', 'Tunnel']]], ['fly', 'Rain fly', [['on', 'On'], ['off', 'Off, mesh only']]]],
  hammock: [['ham', 'Hammock', [['classic', 'Classic'], ['net', 'With bug net'], ['bridge', 'Flat bridge']]], ['over', 'Tarp above', [['diamond', 'Diamond'], ['hex', 'Hex'], ['doors', 'Storm doors'], ['none', 'None']]]],
  tarp: [['tarp', 'Pitch', [['aframe', 'A-frame'], ['lean', 'Lean-to'], ['diamond', 'Flying diamond'], ['cfly', 'C-fly']]]],
  bivy: [['bivy', 'Bivy', [['hoop', 'Hooped'], ['sack', 'Simple sack']]]],
  cowboy: [['cow', 'Ground', [['sheet', 'On a groundsheet'], ['bare', 'Just the bag']]]]
};
const PARTS = { tent: [['tent', 'Tent'], ['trim', 'Trim']], hammock: [['ham', 'Hammock'], ['tarpC', 'Tarp'], ['bag', 'Quilt']], tarp: [['tarpC', 'Tarp'], ['bag', 'Sleeping bag'], ['trim', 'Groundsheet']], bivy: [['bivyC', 'Bivy'], ['bag', 'Sleeping bag']], cowboy: [['bag', 'Sleeping bag'], ['trim', 'Groundsheet']] };
const SWATCH = ['#c8742a', '#b5322e', '#d9a520', '#5f7a35', '#2f5a3c', '#2f7f8f', '#2f5f9f', '#6a4a8f', '#c45a8a', '#8a7558', '#c9c4b4', '#3a3f45'];
const FRESH = { kind: 'tent', tent: 'dome', fly: 'on', ham: 'classic', over: 'hex', tarp: 'aframe', bivy: 'hoop', cow: 'sheet', col: { tent: '#c8742a', trim: '#3a3f45', ham: '#2f7f8f', tarpC: '#5f7a35', bivyC: '#2f5a3c', bag: '#2f5f9f' } };
const KEY = 'trail-camp-style', hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c) ? c : d);
function clean(b) {
  const o = { kind: BEDS[b?.kind] ? b.kind : FRESH.kind, col: {} }; for (const L of Object.values(TYPES)) for (const [f, , V] of L) o[f] = V.some((v) => v[0] === b?.[f]) ? b[f] : FRESH[f];
  for (const k in FRESH.col) o.col[k] = hex(b?.col?.[k], FRESH.col[k]); return o;
}
const known = new WeakSet();
export function bedOf(S) { if (!S.bed) { let b = null; try { b = JSON.parse(localStorage.getItem(KEY)); } catch { /* none kept */ } S.bed = clean(b); } else if (!known.has(S.bed)) S.bed = clean(S.bed); known.add(S.bed); return S.bed; }
export function keepBed(S) { S.bed = clean(S.bed); known.add(S.bed); try { localStorage.setItem(KEY, JSON.stringify(S.bed)); } catch { /* only in this hike, then */ } }
// a shelter with a name (gear.js PICKS) sets the camp to its shape; the player can still change shape and colours afterwards
export function bedLike(S, v) { const b = bedOf(S); b.kind = kindOf(v); Object.assign(b, PICKS[v]?.style); keepBed(S); }
export const bedName = (b, kind = b.kind) => { const [f, , V] = TYPES[kind][0], n = V.find((v) => v[0] === b[f])[1]; return kind === 'tent' ? n.toLowerCase() + ' tent' : BEDS[kind][1].toLowerCase(); };
export const roofless = (b, kind = b.kind) => kind === 'cowboy' || (kind === 'tent' && b.fly === 'off') || (kind === 'hammock' && b.over === 'none');

/* ---------- drawing: x across, z along the sleeper, the door or the feet at +z, y = 0 on the ground ---------- */
const V3 = (a) => new THREE.Vector3(...a), CORD = 0xd8d2b8;
export function rope(K, k, col, r, a, b, seg = 4) { const A = V3(a), B = V3(b), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1)); K.addM(k, new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), col, m.premultiply(K.frame)); }
const guy = (K, a, x, z) => { rope(K, 'cloth', CORD, 0.004, a, [x, 0.02, z], 3); K.box('metal', 0xc23a2a, 0.012, 0.09, 0.02, x, 0.03, z, 0, 0.3); };
const pole = (K, x, z, h, lean = 0) => { K.cyl('metal', 0x4a4d52, 0.009, 0.009, h, x, h / 2, z, 6, lean); K.cyl('cloth', 0x1c1d1f, 0.015, 0.013, 0.12, x, h - 0.12, z, 6, lean); };
const shade = (c, q) => new THREE.Color(c).multiplyScalar(q);
// a triangle of cloth from a ridge line (a to b) down to one point, with a little sag
const wing = (K, col, a, b, p, sag = 0.06, k = 'tent') => K.loft(k, col, 14, 10, (u, v) => [0, 1, 2].map((i) => { const r = a[i] + (b[i] - a[i]) * u; return r + (p[i] - r) * v - (i === 1 ? sag * Math.sin(v * Math.PI) * (0.35 + 0.65 * Math.sin(u * Math.PI)) : 0); }), null, false);
// a flat panel between four corners (a-b is one edge, d-c the other)
const panel = (K, col, a, b, c, d, sag = 0.06, k = 'tent') => K.loft(k, col, 14, 10, (u, v) => [0, 1, 2].map((i) => { const p = a[i] + (b[i] - a[i]) * u, q = d[i] + (c[i] - d[i]) * u; return p + (q - p) * v - (i === 1 ? sag * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) : 0); }), null, false);

function dome(K, b, size) {
  const f0 = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeScale(size, size, size)); const net = b.fly === 'off', c = b.col.tent, t = b.col.trim, A = 0.78, B = 1.18, H = 1.02;
  const surf = (a, q, out = 0) => { const c1 = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(1e-6, Math.abs(c1) ** 3 + Math.abs(s) ** 3) ** (1 / 3), po = Math.abs(Math.sin(2 * a)), sag = 1 - 0.13 * (1 - po) * Math.sin(Math.min(1, q) * Math.PI), r = Math.sin(q * Math.PI / 2) * sag, y = Math.cos(q * Math.PI / 2) ** 0.82; return [(A + out) * k * c1 * r, (H + out) * y * (0.97 + 0.03 * po) + 0.05 * q * (1 - po), (B + out) * k * s * r]; };
  K.loft(net ? 'net' : 'tent', net ? 0xe8e6dc : c, 14, 40, (u, v) => surf(v * Math.PI * 2, 0.012 + u * 0.985));
  K.loft('tent', net ? c : t, 3, 40, (u, v) => surf(v * Math.PI * 2, (net ? 0.72 : 0.8) + u * (net ? 0.27 : 0.19), 0.012));
  for (const a of [Math.PI / 4, 3 * Math.PI / 4]) K.loft('metal', 0x8a8f96, 30, 5, (u, v) => { const q = Math.abs(u * 2 - 1), w = v * Math.PI * 2, p = surf(u < 0.5 ? a : a + Math.PI, Math.max(0.012, q), 0.012); return [p[0] + Math.cos(w) * 0.009, p[1] + Math.sin(w) * 0.009, p[2] + Math.cos(w) * 0.004]; });
  K.loft('cloth', 0x1a1c1e, 26, 3, (u, v) => { const s = u * Math.PI, p = surf(Math.PI / 2 + Math.cos(s) * 0.42, 0.97 - Math.sin(s) * 0.55, 0.008 + 0.006 * Math.sin(v * 6.28)); return [p[0] + Math.cos(v * 6.28) * 0.007, p[1], p[2]]; });
  if (!net) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) guy(K, [x * 0.52, 0.62, z * 0.78], x * 1.2, z * 1.5);
  K.box('cloth', shade(t, 0.8), A * 1.9, 0.015, 0.7, 0, 0.012, B + 0.25); if (net) { const f = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeScale(1 / size, 1 / size, 1 / size)); sleepingBag(K, b.col.bag, -0.05, 0.03, 0); K.frame.copy(f); } K.frame.copy(f0);
}
function ridge(K, b) {
  const L = 1.25, H = 1.2, W = 0.85, net = b.fly === 'off', k = net ? 'net' : 'tent', c = net ? 0xe8e6dc : b.col.tent, rg = (z) => H * (0.74 + 0.26 * (z + L) / (2 * L)) - 0.1 * (1 - ((z + L) / L - 1) ** 2), hf = (z) => W * (0.74 + 0.26 * (z + L) / (2 * L));
  for (const s of [-1, 1]) { K.loft(k, s > 0 ? c : shade(c, 0.93), 14, 9, (u, v) => { const z = -L + u * 2 * L, sag = 0.07 * Math.sin(v * Math.PI) * (0.4 + 0.6 * Math.sin(u * Math.PI)); return [s * (hf(z) * v - sag * 0.6), rg(z) * (1 - v) - sag + 0.04 * v, z]; }, null, false); if (net) K.loft('tent', b.col.tent, 14, 2, (u, v) => { const z = -L + u * 2 * L, q = 0.8 + v * 0.2; return [s * (hf(z) * q + 0.012), rg(z) * (1 - q) + 0.03, z]; }, null, false); }
  for (const e of [-1, 1]) { const z = e * L, o = z + e * 0.45, y = rg(z), w = hf(z); for (const s of [-1, 1]) if (!(e > 0 && s > 0)) wing(K, net ? c : b.col.trim, [0, y, z], [s * w, 0.05, z], [0, 0.04, o], 0.01, k); else wing(K, net ? c : shade(b.col.trim, 0.85), [0, y, z], [w, 0.05, z], [w * 0.95, 0.25, z + 0.12], 0.02, k); guy(K, [0, y, z], 0, z + e * 1.2); }          // one door flap tied back
  pole(K, 0.02, L - 0.02, H); K.box('cloth', shade(b.col.trim, 0.8), 1.3, 0.015, 2.4, 0, 0.012, 0); sleepingBag(K, b.col.bag, -0.05, 0.03, 0);
}
function mid(K, b) {
  const H = 1.55, W = 1.2, net = b.fly === 'off', k = net ? 'net' : 'tent'; const side = (a, c, open) => { const n = [Math.sin(a), Math.cos(a)], e = [n[1], -n[0]]; K.loft(k, c, 14, 12, (u, v) => { const q = open ? v * 0.5 : v, s = (q * 2 - 1) * W * u, sag = 0.1 * Math.sin(u * Math.PI) * (1 - Math.abs(q * 2 - 1)), r = W * u - sag; return [n[0] * r + e[0] * s, H * (1 - u) + 0.05 * u + 0.03 * Math.sin(q * 6.28) ** 2 * u, n[1] * r + e[1] * s]; }, null, false); };
  const c = net ? 0xe8e6dc : b.col.tent; side(0, net ? c : b.col.trim, true); side(Math.PI / 2, shade(c, 0.94)); side(-Math.PI / 2, shade(c, 0.97)); side(Math.PI, c); if (net) for (let i = 0; i < 4; i++) K.box('tent', b.col.tent, i % 2 ? 0.02 : W * 2, 0.24, i % 2 ? W * 2 : 0.02, i % 2 ? (i - 2) * W : 0, 0.12, i % 2 ? 0 : (i - 1) * W);
  pole(K, 0, 0, H - 0.02); K.box('tent', shade(b.col.trim, 1), 0.16, 0.05, 0.16, 0, H, 0, Math.PI / 4); K.box('cloth', shade(b.col.trim, 0.8), 1.9, 0.015, 2.1, 0, 0.012, 0); sleepingBag(K, b.col.bag, -0.55, 0.03, 0);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) guy(K, [x * W, 0.05, z * W], x * (W + 0.28), z * (W + 0.28));
}
function tunnel(K, b) {
  const net = b.fly === 'off', c = b.col.tent, t = b.col.trim, h = (z) => 0.82 + 0.16 * z / 1.4 - 0.05 * Math.sin(((z + 1.4) / 2.8) * Math.PI * 3) ** 2, w = (z) => 0.74 + 0.08 * z / 1.4, at = (z, q, a) => [Math.cos(a) * w(z) * q, Math.sin(a) * h(z) * q + 0.02, z];
  K.loft(net ? 'net' : 'tent', net ? 0xe8e6dc : c, 24, 20, (u, v) => at(-0.95 + u * 1.9, 1, v * Math.PI), null, false);
  for (const e of [-1, 1]) K.loft(net ? 'net' : 'tent', net ? 0xe8e6dc : t, 9, 20, (u, v) => { const q = Math.cos(u * Math.PI / 2) ** 0.75; return at(e * (0.95 + 0.62 * Math.sin(u * Math.PI / 2)), Math.max(0.01, q), v * Math.PI); }, null, false);
  if (net) for (const s of [-1, 1]) K.loft('tent', c, 24, 3, (u, v) => { const z = -0.95 + u * 1.9, p = at(z, 1.01, v * 0.3); return [p[0] * s, p[1], z]; }, null, false);
  for (const z of [-0.95, 0, 0.95]) { K.loft('metal', 0x8a8f96, 24, 5, (u, v) => { const p = at(z, 1.012, u * Math.PI), a = v * 6.283; return [p[0] + Math.cos(a) * 0.009, p[1], p[2] + Math.sin(a) * 0.009]; }); }
  K.loft('cloth', 0x1a1c1e, 20, 3, (u, v) => { const s = u * Math.PI, z = 1.18, p = [Math.cos(s) * 0.4, 0.08 + Math.sin(s) * 0.55]; return [p[0] + Math.cos(v * 6.28) * 0.007, p[1], z + 0.2 - p[1] * 0.12]; });
  for (const e of [-1, 1]) for (const s of [-1, 1]) guy(K, [s * 0.5, 0.62, e * 0.95], s * 1.15, e * 1.65); K.box('cloth', shade(t, 0.8), 1.4, 0.015, 2.6, 0, 0.012, 0); if (net) sleepingBag(K, b.col.bag, -0.05, 0.03, 0);
}
const sideways = (K, f) => { const s = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); f(); K.frame.copy(s); };
function tarp(K, b) {
  const c = b.col.tarpC, d = shade(c, 0.92), sheet = shade(b.col.trim, 0.9);
  if (b.tarp === 'aframe') {
    const H = 1.12, L = 1.4, W = 1.12; for (const s of [-1, 1]) { panel(K, s > 0 ? c : d, [0, H, -L], [0, H, L], [s * W, 0.14, L], [s * W, 0.14, -L], 0.09); for (const z of [-L, 0, L]) guy(K, [s * W, 0.14, z], s * (W + 0.3), z * 1.05); }
    for (const e of [-1, 1]) { pole(K, 0, e * L, H); guy(K, [0, H, e * L], 0, e * (L + 1)); } K.box('cloth', sheet, 0.95, 0.012, 2.1, 0, 0.01, 0); sleepingBag(K, b.col.bag, 0, 0.02, 0);
  } else if (b.tarp === 'diamond') {
    const F = [0, 1.35, 1.25], B = [0, 0.04, -1.6]; for (const s of [-1, 1]) { wing(K, s > 0 ? c : d, F, B, [s * 1.35, 0.05, -0.05], 0.1); guy(K, [s * 1.35, 0.05, -0.05], s * 1.55, -0.02); } pole(K, 0, 1.25, 1.35); guy(K, F, 0, 2.3); K.box('cloth', sheet, 0.95, 0.012, 2.1, 0, 0.01, -0.15); sleepingBag(K, b.col.bag, 0, 0.02, -0.15);
  } else {
    const cf = b.tarp === 'cfly', P = cf ? [[0.55, 0.03], [-0.55, 0.03], [-0.85, 0.28], [0.7, 1.22]] : [[-0.95, 0.05], [0.8, 1.25]], X = 1.35;
    P.slice(1).forEach((q, i) => panel(K, i === 2 || !cf ? c : d, [-X, P[i][1], P[i][0]], [X, P[i][1], P[i][0]], [X, q[1], q[0]], [-X, q[1], q[0]], i === 0 && cf ? 0 : 0.08)); const [z, h] = P[P.length - 1];
    for (const s of [-1, 1]) { pole(K, s * X, z, h); guy(K, [s * X, h, z], s * (X + 0.5), z + 0.9); const q = cf ? P[2] : P[0]; guy(K, [s * X, q[1], q[0]], s * (X + 0.15), q[0] - 0.35); }
    if (!cf) K.box('cloth', sheet, 2.1, 0.012, 1.0, 0, 0.01, -0.12); sideways(K, () => sleepingBag(K, b.col.bag, cf ? 0 : 0.12, cf ? 0.05 : 0.02, 0));
  }
}
function bivy(K, b) {
  const c = b.col.bivyC, hoop = b.bivy === 'hoop', wd = (u) => 0.31 + 0.11 * Math.min(1, u * 2.2), ht = (u) => 0.31 + 0.06 * Math.sin(Math.min(1, u * 1.2) * Math.PI) + (hoop ? 0.26 * Math.max(0, 1 - ((u - 0.8) / 0.26) ** 2) : 0), z = (u) => 1.1 - 2.2 * u;          // u: feet to head
  const ring = (u, a, o = 0) => { const e = Math.min(1, u / 0.05) ** 0.5 * (hoop ? Math.min(1, (1 - u) / 0.09 + 0.02) ** 0.5 : 1); return [Math.cos(a) * (wd(u) + o) * (0.4 + 0.6 * e), 0.02 + Math.max(0, Math.sin(a)) * (ht(u) + o) * e, z(u)]; }, top = hoop ? 0.66 : 0.74;
  K.loft('tent', c, 30, 18, (u, v) => { const q = u * top, w = 1 + 0.035 * Math.sin(q * 60); const p = ring(q, v * Math.PI); return [p[0], p[1] * w, p[2]]; }, null, false);
  if (hoop) {
    K.loft('net', 0x23262a, 8, 14, (u, v) => ring(0.66 + u * 0.24, 0.55 + v * 2.04), null, false); K.loft('tent', c, 7, 18, (u, v) => ring(0.88 + u * 0.12, v * Math.PI), null, false); for (const s of [0, 1]) K.loft('tent', shade(c, 0.9), 10, 5, (u, v) => ring(0.65 + u * 0.24, s ? Math.PI - v * 0.6 : v * 0.6), null, false);
    K.loft('metal', 0x8a8f96, 24, 5, (u, v) => { const p = ring(0.8, u * Math.PI, 0.01), a = v * 6.283; return [p[0] + Math.cos(a) * 0.008, p[1], p[2] + Math.sin(a) * 0.008]; }); guy(K, [0, 0.6, z(0.8)], 0, z(1) - 0.45);
  }
  sleepingBag(K, b.col.bag, 0, 0.0, hoop ? -0.02 : -0.08); K.box('cloth', shade(c, 0.6), 0.84, 0.012, 2.2, 0, 0.008, 0);
}
export const wideOf = (b, kind) => (kind === 'bivy' || kind === 'cowboy' ? 0 : kind === 'tent' && (b.tent === 'mid' || b.tent === 'palace') ? 0.25 : kind === 'tarp' ? 0.3 : 0);
// draws anything that stands on the ground (tent, tarp, bivy, cowboy camp)
export function drawBed(K, b, kind = b.kind) {
  if (kind === 'tent') ({ dome: () => dome(K, b, 1), palace: () => dome(K, b, 1.24), ridge: () => ridge(K, b), mid: () => mid(K, b), tunnel: () => tunnel(K, b) })[b.tent](); else if (kind === 'tarp') tarp(K, b); else if (kind === 'bivy') bivy(K, b);
  else { if (b.cow === 'sheet') K.loft('cloth', shade(b.col.trim, 1), 10, 8, (u, v) => { const x = -0.62 + v * 1.24, z = -1.15 + u * 2.3; return [x, 0.012 + 0.012 * Math.abs(Math.sin(x * 9 + z * 5)) + (Math.abs(v - 0.5) > 0.49 ? 0.01 : 0), z]; }, null, false); sleepingBag(K, b.col.bag, 0.05, 0.02, 0); }
  const wide = { mid: 1.5, palace: 1.35 }[kind === 'tent' ? b.tent : ''] || (kind === 'tent' ? 1.12 : kind === 'tarp' ? 1.0 : 0.72), front = kind === 'tent' ? 1.3 : kind === 'tarp' ? 0.95 : -0.75; backpack(K, 0x35506a, -wide - 0.12, 0.06, kind === 'tent' || kind === 'tarp' ? 0.35 : -0.6, 2.2, 0.12); K.prop('boots', wide * (kind === 'tent' ? 0.45 : 0.86), 0.02, front + 0.32, 2.4, 0.8, 1, 0, 0, 0xc9a77c);
}

// a hammock: local x runs from tree a (-L/2) to tree b; y = 0 is where the straps hold, trunks have radius ra, rb
export function drawHammock(K, b, L, ra, rb) {
  const br = b.ham === 'bridge', h = Math.min(br ? 1.05 : 1.45, L / 2 - Math.max(ra, rb) - (br ? 0.65 : 0.28)), end = -0.42, sag = br ? 0.42 : 0.72, Y = (x) => end - sag * (1 - (x / h) ** 2), c = b.col.ham, W = (u) => (br ? 0.4 : 0.03 + 0.56 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.62), lift = br ? 0.16 : 0.42;
  const edge = (u, q) => { const x = -h + 2 * h * u, w = W(u), e = br ? 1 : w / 0.59; return [x, Y(x) + lift * e * q * q, q * w]; };
  for (const [s, r] of [[-1, ra], [1, rb]]) { K.cyl('cloth', 0x24262a, r + 0.012, r + 0.012, 0.05, s * L / 2, 0, 0, 14); if (br) { for (const q of [-1, 1]) rope(K, 'cloth', 0x24262a, 0.007, [s * (L / 2 - r), 0, 0], [s * h, end + lift, q * 0.4]); rope(K, 'metal', 0x8a8f96, 0.012, [s * h, end + lift, -0.44], [s * h, end + lift, 0.44], 6); } else rope(K, 'cloth', 0x24262a, 0.012, [s * (L / 2 - r), 0, 0], [s * h, end, 0]); }
  K.loft('tent', c, 26, 10, (u, v) => { const p = edge(u, v * 2 - 1); return [p[0], p[1] + (br ? 0 : 0.012 * Math.sin(u * 40 + v * 6)), p[2]]; }, null, false);
  K.loft('cloth', shade(b.col.bag, 0.85), 18, 8, (u, v) => { const x = -h * 0.72 + h * 1.4 * u, e = Math.sin(Math.PI * (0.08 + 0.84 * u)) ** 0.5, q = v * 2 - 1; return [x, Y(x) + 0.08 + 0.15 * (1 - q * q) * e + (br ? 0.1 : 0.2) * q * q, q * (br ? 0.33 : 0.36) * e]; }, null, false);
  if (b.ham === 'net') for (const s of [-1, 1]) K.loft('net', 0x23262a, 24, 6, (u, v) => { const p = edge(u, s), t = [p[0], -0.06, 0]; return [p[0], p[1] + (t[1] - p[1]) * v, p[2] * (1 - v) + s * 0.07 * Math.sin(v * Math.PI)]; }, null, false);
  const ty = 0.42, R = L / 2; rope(K, 'cloth', CORD, 0.004, [-R, ty, 0], [R, ty, 0], 3); if (b.over === 'none') return { ties: [] };
  const T = Math.min(b.over === 'doors' ? 1.7 : 1.8, R - 0.22), t = b.col.tarpC, d = shade(t, 0.93), ties = [];
  if (b.over === 'diamond') for (const s of [-1, 1]) { wing(K, s > 0 ? t : d, [-T, ty, 0], [T, ty, 0], [s * 0.35, ty - 0.72, s * 1.3], 0.07); ties.push([[s * 0.35, ty - 0.72, s * 1.3], [s * 0.45, s * 2.0]]); }
  else {
    const dr = b.over === 'doors', w0 = 1.3, dy = dr ? 0.95 : 0.8, wz = dr ? 0.98 : 1.13, wid = (u) => (dr ? 1 : 0.62 + 0.38 * Math.sin(Math.PI * u) ** 0.8);
    for (const s of [-1, 1]) { K.loft('tent', s > 0 ? t : d, 14, 8, (u, v) => { const k = wid(u) * v; return [-T + 2 * T * u, ty - 0.004 - dy * k - 0.07 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u), s * wz * k]; }, null, false); for (const e of [-1, 1]) { const x = e * T, k = wid(0); ties.push([[x, ty - dy * k, s * wz * k], [x * 1.05, s * (w0 + 0.75)]]); if (dr) wing(K, d, [x, ty, 0], [x, ty - dy, s * wz], [x + e * 0.1, ty - dy, s * 0.22], 0.02); } }
  }
  return { ties };
}

/* ---------- cloth of its own, so a lamp lights only your tent ---------- */
let own = null;
export function bedMats() {
  const M = mats(); if (own) return own; const t = M.tent.clone(); t.onBeforeCompile = M.tent.onBeforeCompile; t.customProgramCacheKey = M.tent.customProgramCacheKey; t.emissiveIntensity = 0;
  const n = M.cloth.clone(); n.onBeforeCompile = M.cloth.onBeforeCompile; n.customProgramCacheKey = M.cloth.customProgramCacheKey; n.transparent = true; n.opacity = 0.3; n.depthWrite = false; return (own = { ...M, tent: t, net: n });
}

/* ---------- the night: what the roof you chose does for you ---------- */
export function bedNight(S, b, kind, { rain, lowF }) {
  const real = S.mode !== 'peaceful', open = roofless(b, kind), hit = (e, w) => { if (real) { S.energy = Math.max(10, S.energy - e); if (w) S.wet = Math.max(S.wet || 0, w); } };
  if (rain) { if (open) { hit(28, 0.9); return kind === 'cowboy' ? 'The rain found you at two in the morning, and there was nothing between you and it.' : 'Rain came straight through. You spent half the night wringing things out.'; } if (kind === 'bivy') { hit(8, 0.2); return 'Rain drummed an inch from your nose all night. A little damp, but dry enough.'; } if (kind === 'tarp') { hit(4, 0.1); return 'Rain ran off the tarp all night. A little splash at the edges.'; } return 'Rain on the roof all night, and you dry under it.'; }
  if (kind === 'hammock' && lowF < 40) { hit(8, 0); return 'Cold air crept in under the hammock.'; }
  if (open) { if (real) S.energy = Math.min(100, S.energy + 3); return kind === 'cowboy' ? 'Nothing over you but stars. A little dew on the bag.' : 'You fell asleep counting stars.'; } return '';
}

/* ---------- the picker ---------- */
let R3 = null, PV = null; export const useRenderer = (r) => { R3 = r; };
function preview(cv, b, kind, yaw) {          // drawn by the game's own renderer into a small picture
  const w = 480, h = 270; if (!R3 || !cv) return;
  if (!PV) { const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xdfe9f5, 0x55503c, 1.7)); const l = new THREE.DirectionalLight(0xfff2dc, 2.6); l.position.set(3, 5, 4); s.add(l); PV = { s, cam: new THREE.PerspectiveCamera(30, w / h, 0.1, 40), rt: new THREE.WebGLRenderTarget(w, h, { samples: 4 }), M: new Map(), g: null, key: '', px: new Uint8Array(w * h * 4), lut: Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255) ** (1 / 2.2))) }; }
  const key = JSON.stringify(b) + kind, P = (k) => { let m = PV.M.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: k === 'metal' ? 0.4 : 0.8, map: mats()[k]?.map || null, transparent: k === 'net', opacity: k === 'net' ? 0.32 : 1, depthWrite: k !== 'net' }); PV.M.set(k, m); } return m; };
  if (PV.key !== key) {
    PV.key = key; if (PV.g) { PV.s.remove(PV.g); PV.g.traverse((q) => q.geometry?.dispose()); } const g = (PV.g = new THREE.Group()), K = new Kit(5);
    K.cyl('cloth', 0x59663a, 3.1, 3.1, 0.02, 0, -0.012, 0, 48); if (kind === 'hammock') { const L = 4.2, y = 1.75; for (const s of [-1, 1]) K.cyl('cloth', 0x5a4636, 0.13, 0.16, 3.1, s * L / 2, 1.55, 0, 14); K.frame.makeTranslation(0, y, 0); const q = drawHammock(K, b, L, 0.14, 0.14); for (const [a, [x, z]] of q.ties) rope(K, 'cloth', CORD, 0.004, a, [x, -y, z], 3); } else drawBed(K, b, kind);
    K.build(new Proxy({}, { get: (_, k) => P(k) }), g, false); PV.s.add(g);
  }
  const ham = kind === 'hammock'; PV.g.rotation.y = yaw; PV.cam.position.set(0, ham ? 2.3 : 2.2, ham ? 7.6 : kind === 'bivy' || kind === 'cowboy' ? 5 : 6.2); PV.cam.lookAt(0, ham ? 1.25 : kind === 'bivy' || kind === 'cowboy' ? 0.15 : 0.45, 0);
  const rt = R3.getRenderTarget(), cc = R3.getClearColor(new THREE.Color()), ca = R3.getClearAlpha(), ac = R3.autoClear, sh = R3.shadowMap.autoUpdate; R3.shadowMap.autoUpdate = false; R3.autoClear = true; R3.setClearColor(0x0c1210, 1); R3.setRenderTarget(PV.rt); R3.render(PV.s, PV.cam); R3.readRenderTargetPixels(PV.rt, 0, 0, w, h, PV.px); R3.setRenderTarget(rt); R3.setClearColor(cc, ca); R3.autoClear = ac; R3.shadowMap.autoUpdate = sh;
  cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), d = im.data, p = PV.px, T = PV.lut; for (let r = 0; r < h; r++) { let i = (h - 1 - r) * w * 4, o = r * w * 4; for (let q = 0; q < w; q++, i += 4, o += 4) { d[o] = T[p[i]]; d[o + 1] = T[p[i + 1]]; d[o + 2] = T[p[i + 2]]; d[o + 3] = 255; } } x.putImageData(im, 0, 0);
}
const CSS = '.bed3{display:block;width:100%;border-radius:8px;touch-action:pan-y;cursor:grab;margin:4px 0}.bedrow{display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center;margin:5px 0}.bedrow>span{flex-basis:100%;font-size:11.5px;opacity:.8;text-align:center}.bedrow button{width:auto!important;margin:0!important;padding:6px 10px!important;font-size:12.5px!important;min-height:34px}.bedrow button.sel{outline:2px solid #ffd27a;background:rgba(255,210,122,.24)}.bedrow button.dot{width:28px!important;height:28px!important;min-height:0!important;padding:0!important;border-radius:50%;border:1px solid rgba(255,255,255,.4)}.bedrow input[type=color]{width:34px;height:30px;padding:0;border:0;background:none}';
// el: where it goes. kinds: which may be picked. pic: draw a preview (there is none to need when the camp itself stands in view).
export function bedEditor(el, S, { kinds = Object.keys(BEDS), pic = true, onChange, part = 0, yaw = 0.5 } = {}) {
  if (!document.getElementById('bedCss')) { const s = document.createElement('style'); s.id = 'bedCss'; s.textContent = CSS; document.head.append(s); }
  let b = bedOf(S); if (!kinds.includes(b.kind)) b.kind = kinds[0];
  const draw = () => {
    const P = partsOf(b); part = Math.min(part, P.length - 1); const [pk] = P[part];
    el.innerHTML = `${pic ? '<canvas class="bed3" aria-label="Preview, drag to turn"></canvas>' : ''}${kinds.length > 1 ? `<div class="bedrow">${kinds.map((k) => `<button data-bk="${k}"${k === b.kind ? ' class="sel"' : ''}>${BEDS[k][0]} ${BEDS[k][1]}</button>`).join('')}</div>` : ''}
      ${TYPES[b.kind].map(([f, n, V]) => `<div class="bedrow"><span>${n}</span>${V.map(([v, t]) => `<button data-bf="${f}" data-bv="${v}"${b[f] === v ? ' class="sel"' : ''}>${t}</button>`).join('')}</div>`).join('')}
      <div class="bedrow"><span>Colors</span>${P.map(([k, n], i) => `<button data-bp="${i}"${i === part ? ' class="sel"' : ''}>${n}</button>`).join('')}</div>
      <div class="bedrow">${SWATCH.map((c) => `<button class="dot${b.col[pk] === c ? ' sel' : ''}" data-bc="${c}" style="background:${c}!important" aria-label="Color ${c}"></button>`).join('')}<input type="color" value="${b.col[pk]}" aria-label="Any color"></div>`;
    const cv = el.querySelector('canvas'), show = () => preview(cv, b, b.kind, yaw); show(); if (cv) { let x0 = null; cv.onpointerdown = (e) => { x0 = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (x0 === null) return; yaw += (e.clientX - x0) * 0.012; x0 = e.clientX; show(); }; cv.onpointerup = cv.onpointercancel = () => { x0 = null; }; }
    const set = (c) => { b.col[pk] = c; keepBed(S); onChange?.(S.bed, 'color'); }; el.querySelector('input').onchange = (e) => { e.stopPropagation(); set(e.target.value); refresh(); };
  };
  const refresh = () => bedEditor(el, S, { kinds, pic, onChange, part, yaw });
  el.onclick = (e) => {
    const q = e.target.closest('button'), d = q?.dataset; if (!d) return; if (d.bk) { b.kind = d.bk; part = 0; } else if (d.bf) b[d.bf] = d.bv; else if (d.bp) part = +d.bp; else if (d.bc) b.col[partsOf(b)[part][0]] = d.bc; else return;
    e.stopPropagation(); keepBed(S); onChange?.(S.bed, d.bk ? 'kind' : 'style'); refresh();
  };
  draw();
}
const partsOf = (b) => PARTS[b.kind].filter(([k]) => !(k === 'tarpC' && b.kind === 'hammock' && b.over === 'none') && !(k === 'trim' && b.kind === 'cowboy' && b.cow === 'bare') && !(k === 'trim' && b.tarp === 'cfly' && b.kind === 'tarp'));
