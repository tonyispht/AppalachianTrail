// Damascus, Virginia ("Trail Town USA"), miles 470.1-471.1. The A.T. really does come up through the Town Park and down the brick
// sidewalk of Laurel Avenue, so the whole main street is built on the real trail line. Mid-May turns it into Trail Days: vendors, a stage,
// Tent City and the hiker parade. Real facts used: the order of the park (A.T. arch at its south end, caboose and steam engine by the street),
// street names, business names, line-up by Sundog Outfitter at 1:30 and parade at 2 pm Saturday, super soakers yes, water balloons no.
// Exact building positions and looks are a likeness, not a survey.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as D from './data.js';
import { atmo, ATM } from './sky.js';
import { finder } from './fontana.js';
import { rng, clamp, smooth, noise2 } from './util.js';
import { makeCrowd, IDLE, CHEER, SIT } from './crowdsprites.js';

export const town = { live: null, env: null };          // env is set once by main.js: { renderer, scene, camera, lights, audio, quality(), fest(), hour(), setHour(h), pace() }
export const MI0 = 470.12, MI1 = 471.12;
export const inDamascus = (mi) => mi > MI0 && mi < MI1;
const lerp = (a, b, t) => a + (b - a) * t;
const MID = -8, HALF = 6, KERB_S = MID + HALF, KERB_N = MID - HALF, WALK_N = KERB_N - 4.2, FACE_S = 3, FACE_N = WALK_N - 0.2;   // metres right of the trail (negative = left, the north side)
const T0 = -140, T1 = 620;                              // the street, metres east of the park corner

/* ---------- textures ---------- */
const TEX = {};
function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, rng(w * 7 + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const speck = (g, w, h, R, n, a, b, al, s = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < 0.5 ? a : b},${R() * al})`; const q = 1 + R() * s; g.fillRect(R() * w, R() * h, q, q); } };
export const tex = {
  brick: () => TEX.brick ||= canvas(256, 256, (g, w, h, R) => { g.fillStyle = '#b9ada0'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = 0.8 + R() * 0.32; g.fillStyle = `rgb(${235 * v | 0},${228 * v | 0},${224 * v | 0})`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 13.5); } speck(g, w, h, R, 900, '40,30,25', '255,240,230', 0.12); }),
  siding: () => TEX.siding ||= canvas(64, 256, (g, w, h, R) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, j * 16, w, 1.8); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, j * 16 + 2, w, 4); } speck(g, w, h, R, 200, '90,85,75', '255,255,255', 0.08); }),
  roof: () => TEX.roof ||= canvas(256, 256, (g, w, h, R) => { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = 150 + R() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 16 + (j % 2) * 8, j * 16, 16, 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, j * 16, w, 1.5); } }),
  road: () => TEX.road ||= canvas(256, 256, (g, w, h, R) => {
    g.fillStyle = '#47484b'; g.fillRect(0, 0, w, h); speck(g, w, h, R, 5000, '20,20,22', '150,150,152', 0.16);
    g.strokeStyle = 'rgba(25,25,27,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 60; y += R() * 40; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = '#d6ae2c'; g.fillRect(w / 2 - 5, 0, 3, h); g.fillRect(w / 2 + 2, 0, 3, h);
    g.fillStyle = 'rgba(232,230,222,.85)'; for (const x of [w * 0.19, w * 0.81]) g.fillRect(x - 1.5, 0, 3, h); for (let k = 0; k < 2; k++) { g.fillRect(0, k * 128, w * 0.19, 3); g.fillRect(w * 0.81, k * 128, w * 0.19, 3); } }),
  walkB: () => TEX.walkB ||= canvas(256, 256, (g, w, h, R) => { g.fillStyle = '#8d7a6c'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = 0.72 + R() * 0.45; g.fillStyle = `rgb(${168 * v | 0},${92 * v | 0},${72 * v | 0})`; const x = i * 32 + (j % 2) * 16 + 1, y = j * 16 + 1; g.fillRect(x, y, 30, 14); if (R() < 0.3) { g.fillStyle = 'rgba(40,20,15,.45)'; g.fillRect(x + 5, y + 4, 20, 1.5); g.fillRect(x + 8, y + 8, 14, 1.5); } } }),   // the memorial bricks: some carry names
  conc: () => TEX.conc ||= canvas(256, 256, (g, w, h, R) => { g.fillStyle = '#c1bcb0'; g.fillRect(0, 0, w, h); speck(g, w, h, R, 2600, '96,90,80', '238,234,224', 0.15); g.fillStyle = 'rgba(70,65,58,.55)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 128, w, 3); g.fillRect(0, 0, 3, h); }),
  grass: () => TEX.grass ||= canvas(512, 512, (g, w, h, R) => { g.fillStyle = '#586a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 70, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < 0.5 ? 'rgba(120,140,60,.25)' : 'rgba(52,84,34,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 15000; i++) { const v = R(); g.strokeStyle = v < 0.45 ? `rgba(44,70,26,${0.2 + R() * 0.4})` : v < 0.9 ? `rgba(140,152,96,${0.15 + R() * 0.3})` : `rgba(180,172,110,.3)`; g.lineWidth = 1; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 3 - R() * 5); g.stroke(); } })
};

/* ---------- every sign in town, in one texture ---------- */
const SIGNS = [], signAt = new Map();
let signTex = null, signCtx = null;
const SC = 4, SRW = 30;                                 // 4 columns x 30 rows of 512 x 85
export function sign(lines, bg, fg, o = {}) {
  const key = JSON.stringify([lines, bg, fg, o]); if (signAt.has(key)) return signAt.get(key);
  if (!signTex) { const c = document.createElement('canvas'); c.width = 2048; c.height = 2560; signCtx = c.getContext('2d'); signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 8; }
  const i = SIGNS.length; SIGNS.push(key); signAt.set(key, i);
  const W = 2048 / SC, H = 2560 / SRW, x = (i % SC) * W, y = Math.floor(i / SC) * H, g = signCtx; if (i >= SC * SRW) { console.warn('sign atlas full'); return 0; }
  g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = bg; g.fillRect(x, y, W, H); g.fillStyle = fg; g.strokeStyle = fg;
  if (!o.plain) { g.lineWidth = 3; g.strokeRect(x + 5, y + 5, W - 10, H - 10); }
  if (o.blaze) { g.fillStyle = '#fff'; g.fillRect(x + 16, y + H * 0.2, H * 0.26, H * 0.6); g.fillRect(x + W - 16 - H * 0.26, y + H * 0.2, H * 0.26, H * 0.6); g.fillStyle = fg; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length, max = W - (o.blaze ? 110 : 34);
  lines.forEach((t, k) => { let s = n > 1 ? (k ? 24 : 38) : 54; do g.font = `${o.w || 'bold'} ${s--}px ${o.f || 'Georgia, serif'}`; while (g.measureText(t).width > max && s > 12); g.fillText(t, x + W / 2, y + (n > 1 ? H * (k ? 0.76 : 0.38) : H * 0.53)); });
  g.restore(); signTex.needsUpdate = true; return i;
}

/* ---------- geometry buckets: hundreds of pieces, a handful of draw calls ---------- */
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
export class Kit {
  constructor() { this.b = {}; this.frame = new THREE.Matrix4(); }
  at(x, y, z, yaw) { this.frame.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), ONE); return this; }
  add(k, g, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), ONE).premultiply(this.frame); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(M);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
    (this.b[k] ||= []).push(g); return this;
  }
  // a box whose texture runs at real size (tile = metres a repeat covers)
  box(k, color, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, tile = 2) {
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) u.setXY(f * 4 + i, u.getX(f * 4 + i) * dims[f][0] / tile, u.getY(f * 4 + i) * dims[f][1] / tile);
    return this.add(k, g, color, x, y, z, ry, rx, rz);
  }
  cyl(k, color, rt, rb, h, x, y, z, seg = 8, rx = 0, rz = 0, ry = 0) { return this.add(k, new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, ry, rx, rz); }
  sign(i, w, h, x, y, z, ry = 0, both = false) {
    for (const s of both ? [0, Math.PI] : [0]) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, cx = i % SC, cy = Math.floor(i / SC); for (let k = 0; k < 4; k++) u.setXY(k, (cx + 0.004 + u.getX(k) * 0.992) / SC, 1 - (cy + 1 - u.getY(k)) / SRW); this.add('sign', g, 0xffffff, x + Math.sin(ry + s) * (both ? 0.02 : 0), y, z + Math.cos(ry + s) * (both ? 0.02 : 0), ry + s); }
    return this;
  }
  // a gable roof: ridge along local x
  gable(k, color, w, d, rise, x, y, z, over = 0.4, wall = null, wallCol = 0xffffff) {
    const a = w / 2 + over, b = d / 2 + over, y0 = -over * rise / (d / 2), sl = Math.hypot(b, rise - y0), p = [], uv = [];
    const quad = (A, B, C2, D2, u, v) => { p.push(...A, ...B, ...C2, ...A, ...C2, ...D2); uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v); };
    for (const l of [0, 0.14]) { const f = l ? 1 : -1; if (f > 0) { quad([-a, y0 + l, b], [a, y0 + l, b], [a, rise + l, 0], [-a, rise + l, 0], w / 2, sl / 2); quad([a, y0 + l, -b], [-a, y0 + l, -b], [-a, rise + l, 0], [a, rise + l, 0], w / 2, sl / 2); } else { quad([a, y0, b], [-a, y0, b], [-a, rise, 0], [a, rise, 0], w / 2, sl / 2); quad([-a, y0, -b], [a, y0, -b], [a, rise, 0], [-a, rise, 0], w / 2, sl / 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.add(k, g, color, x, y, z);
    if (wall) { const t = new THREE.BufferGeometry(), e = w / 2, f = d / 2; t.setAttribute('position', new THREE.Float32BufferAttribute([e, 0, f, e, 0, -f, e, rise, 0, -e, 0, -f, -e, 0, f, -e, rise, 0], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, d / 2, 0, d / 4, rise / 2, 0, 0, d / 2, 0, d / 4, rise / 2], 2)); t.computeVertexNormals(); this.add(wall, t, wallCol, x, y, z); }
    return this;
  }
  build(mats, group, shadow = true) { for (const [k, l] of Object.entries(this.b)) { const m = new THREE.Mesh(mergeGeometries(l), mats[k]); m.castShadow = shadow && k !== 'sign' && k !== 'bulb'; m.receiveShadow = true; m.name = 'dam-' + k; group.add(m); for (const g of l) g.dispose(); } this.b = {}; return group; }
}
let MATS = null;
export function mats() {
  if (MATS) return MATS;
  const s = (o, k) => atmo(new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide, ...o }), 'dam');       // one shared key: three keeps a program per feature set, so the town compiles only a few
  return (MATS = {
    brick: s({ map: tex.brick() }, 'dbrick'), siding: s({ map: tex.siding() }, 'dside'), roof: s({ map: tex.roof(), side: THREE.DoubleSide }, 'droof'), conc: s({ map: tex.conc() }, 'dconc'), paint: s({ roughness: 0.75, side: THREE.DoubleSide }, 'dpaint'),
    cloth: s({ roughness: 0.95, side: THREE.DoubleSide }, 'dcloth'), metal: s({ roughness: 0.35, metalness: 0.35 }, 'dmetal'), glass: s({ roughness: 0.06, metalness: 0.05, emissive: 0xffc878, emissiveIntensity: 0 }, 'dglass'),
    bulb: s({ emissive: 0xffd9a0, emissiveIntensity: 0.15, roughness: 0.4 }, 'dbulb'), sign: s({ map: signTex, roughness: 0.65, side: THREE.DoubleSide }, 'dsign'), tent: s({ roughness: 0.8, emissive: 0xffb050, emissiveIntensity: 0, side: THREE.DoubleSide }, 'dtent')
  });
}

/* ---------- the pieces ---------- */
const DARK = 0x24262a, TRIM = 0xf0ece0;
// a main-street storefront. Local: facade on z = 0 facing +z, floor at y = 0
function shop(K, o) {
  if (o.wall !== 'siding') o.col = new THREE.Color(o.col).lerp(new THREE.Color(0xc4b2a0), 0.34);
  const { w, d = 15, fl = 1, col, wall = 'brick', trim = TRIM, base = 0x2f3a34, awn = 0x2f5f3e, sg, up = 0xdfe6e8 } = o, h = fl === 2 ? 7.6 : 4.7;
  K.box(wall, col, w, h + 2, d, 0, h / 2 - 1, -d / 2); K.box('roof', 0x55565a, w - 0.6, 0.1, d - 0.6, 0, h + 0.02, -d / 2);
  for (const z of [0, -d]) K.box(wall, col, w, 0.8, 0.35, 0, h + 0.4, z - (z ? -0.17 : 0.17)); for (const x of [-1, 1]) K.box(wall, col, 0.35, 0.8, d, x * (w / 2 - 0.17), h + 0.4, -d / 2);
  K.box('paint', trim, w + 0.24, 0.26, 0.55, 0, h + 0.86, -0.02); K.box('paint', trim, w + 0.1, 0.16, 0.3, 0, h + 0.1, 0.06); for (let x = -w / 2 + 0.5; x < w / 2; x += 0.9) K.box('paint', trim, 0.2, 0.3, 0.25, x, h - 0.12, 0.1);   // cornice and brackets
  // shopfront: bulkhead, big panes, recessed door
  const gw = (w - 2.6) / 2; K.box('paint', base, w - 0.7, 3.35, 0.12, 0, 1.68, 0.02);
  for (const s of [-1, 1]) { const cx = s * (1.05 + gw / 2), n = Math.max(1, Math.round(gw / 1.9)); for (let i = 0; i < n; i++) { const pw = (gw - 0.25) / n, x = cx - (gw - 0.25) / 2 + pw * (i + 0.5); K.box('glass', 0x71878f, pw - 0.12, 1.85, 0.08, x, 1.72, 0.09); K.box('glass', 0x8aa0a6, pw - 0.12, 0.42, 0.08, x, 2.95, 0.09); K.box('paint', trim, pw - 0.05, 0.07, 0.12, x, 2.69, 0.1); K.box('paint', [0xc8763a, 0x4f7a8c, 0x8a4a4a, 0x6f8a4a][(i + (s > 0 ? 2 : 0)) % 4], pw * 0.55, 0.5 + 0.2 * (i % 2), 0.05, x, 1.1 + 0.1 * (i % 2), 0.135); } K.box('paint', trim, gw, 0.1, 0.22, cx, 0.74, 0.12); }
  K.box('paint', 0x1c1f22, 1.5, 2.75, 0.06, 0, 1.38, 0.08); K.box('paint', o.door || 0x7a2f28, 1.08, 2.2, 0.08, 0, 1.12, 0.1); K.box('glass', 0x40535c, 0.72, 1.25, 0.04, 0, 1.45, 0.15); K.cyl('metal', 0xd8c070, 0.025, 0.025, 0.3, 0.4, 1.1, 0.19, 6);
  if (awn) { K.box('cloth', awn, w - 0.8, 0.07, 1.75, 0, 3.3, 0.86, 0, 0.36); for (let i = 0, n = Math.round((w - 0.8) / 0.6); i < n; i++) K.box('cloth', i % 2 ? 0xf3eee0 : awn, 0.6, 0.3, 0.04, -(w - 0.8) / 2 + 0.3 + i * 0.6, 2.86, 1.68); }
  if (sg != null) { const sw = Math.min(w - 1, 7.4); K.box('paint', DARK, sw + 0.16, sw / 6.02 + 0.16, 0.1, 0, fl === 2 ? 4.4 : 4.12, 0.1); K.sign(sg, sw, sw / 6.02, 0, fl === 2 ? 4.4 : 4.12, 0.17); }
  if (fl === 2) for (let i = 0, n = Math.max(2, Math.round(w / 2.7)); i < n; i++) win(K, -w / 2 + w / n * (i + 0.5), 6.0, 0.03, 0.95, 1.6, trim, up);
  if (o.brk) K.box('cloth', o.brk, 0.7, 1.7, 0.03, w / 2 - 0.7, 5.2, 0.6, Math.PI / 2);
}
function win(K, x, y, z, w = 0.95, h = 1.5, trim = TRIM, g = 0x3a4c54) { K.box('paint', trim, w + 0.24, h + 0.24, 0.08, x, y, z + 0.02); K.box('glass', 0x71878f, w, h, 0.06, x, y, z + 0.05); K.box('paint', trim, w, 0.06, 0.04, x, y, z + 0.09); K.box('paint', trim, 0.05, h, 0.04, x, y, z + 0.09); K.box('paint', trim, w + 0.4, 0.09, 0.2, x, y - h / 2 - 0.12, z + 0.1); }
// a frame house with a porch, the kind that line the east end of Laurel Avenue
export function house(K, o) {
  const { w, d = 9, fl = 2, col, roof = 0x5a5250, trim = TRIM, sg, door = 0x7a2f28 } = o, h = fl === 2 ? 5.8 : 3.3, z0 = -2.6;
  K.box('conc', 0xb8b2a4, w + 0.1, 1.6, d + 0.1, 0, -0.25, z0 - d / 2); K.box('siding', col, w, h, d, 0, 0.55 + h / 2, z0 - d / 2, 0, 0, 0, 2.6);
  if (o.cross) { K.gable('roof', roof, w, d, 2.6, 0, 0.55 + h, z0 - d / 2, 0.45, 'siding', col); }
  else { K.frame.multiply(M.makeTranslation(0, 0.55 + h, z0 - d / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); const f = K.frame.clone(); K.gable('roof', roof, d, w, 2.9, 0, 0, 0, 0.45, 'siding', col); K.frame.copy(f).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).multiply(M.makeTranslation(0, -(0.55 + h), -(z0 - d / 2))); }
  K.box('conc', 0x9a9284, w, 0.55, 2.5, 0, 0.1, z0 + 1.25); K.box('paint', 0x8a8478, w + 0.1, 0.1, 2.6, 0, 0.42, z0 + 1.25);
  K.box('roof', roof, w + 0.5, 0.14, 3, 0, 3.42, z0 + 1.35, 0, 0.16); K.box('paint', trim, w, 0.22, 0.14, 0, 3.05, z0 + 2.4);
  const n = Math.max(3, Math.round(w / 2.6)); for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.1 + (w - 0.2) * i / n; K.box('paint', trim, 0.16, 2.55, 0.16, x, 1.75, z0 + 2.4); }
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.24) if (Math.abs(x) > 0.85) K.box('paint', trim, 0.05, 0.75, 0.05, x, 0.85, z0 + 2.4); for (const s of [-1, 1]) K.box('paint', trim, w / 2 - 0.85, 0.07, 0.1, s * (w / 4 + 0.42), 1.26, z0 + 2.4);
  for (let i = 0; i < 3; i++) K.box('conc', 0xb0aa9c, 1.7, 0.18, 0.4, 0, 0.36 - i * 0.17, z0 + 2.75 + i * 0.36);
  K.box('paint', trim, 1.3, 2.35, 0.08, 0, 1.65, z0 + 0.02); K.box('paint', door, 0.98, 2.1, 0.08, 0, 1.55, z0 + 0.06);
  for (const x of [-w / 3.1, w / 3.1]) { win(K, x, 1.85, z0, 1, 1.5, trim); if (fl === 2) win(K, x, 4.8, z0, 0.95, 1.35, trim); } if (fl === 2) win(K, 0, 4.8, z0, 0.8, 1.35, trim); if (!o.cross) win(K, 0, 0.55 + h + 1, z0, 0.7, 0.9, trim);
  for (const s of [-1, 1]) for (const z of [z0 - d * 0.3, z0 - d * 0.7]) K.box('glass', 0x71878f, 0.06, 1.4, 0.95, s * (w / 2 + 0.03), 1.9, z);
  K.box('brick', 0x9a5a48, 0.8, 3.6, 0.7, w * 0.28, 0.55 + h + 1.8, z0 - d * 0.62);
  for (const x of [-w / 2 + 1.3, w / 2 - 1.3]) { K.box('paint', 0x5a6f7a, 0.6, 0.07, 0.55, x, 0.92, z0 + 1); K.box('paint', 0x5a6f7a, 0.6, 0.7, 0.06, x, 1.25, z0 + 0.72, 0, -0.2); }   // porch chairs
  if (sg != null) K.sign(sg, 4.4, 0.73, 0, 2.98, z0 + 2.52);
}
function church(K) {
  K.box('siding', 0xf7f5ee, 11, 7, 20, 0, 2.5, -14, 0, 0, 0, 2.6); K.frame.multiply(M.makeTranslation(0, 6, -14)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); K.gable('roof', 0x4d4f55, 20, 11, 4.4, 0, 0, 0, 0.45, 'siding', 0xf7f5ee); K.frame.multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).multiply(M.makeTranslation(0, -6, 14));
  K.box('siding', 0xf7f5ee, 3.6, 12, 3.6, 0, 5, -2.6, 0, 0, 0, 2.6); K.box('paint', TRIM, 4, 0.3, 4, 0, 11, -2.6); K.box('siding', 0xf7f5ee, 2.6, 2.4, 2.6, 0, 12.2, -2.6); K.cyl('roof', 0x4d4f55, 0.02, 2.1, 6, 0, 16.4, -2.6, 4, 0, 0, Math.PI / 4); K.box('paint', 0xe6d9a0, 0.1, 1.3, 0.1, 0, 19.9, -2.6); K.box('paint', 0xe6d9a0, 0.7, 0.1, 0.1, 0, 20.1, -2.6);
  K.box('paint', 0x6a2f26, 1.8, 2.8, 0.1, 0, 1.6, -0.76); K.box('glass', 0x56708a, 1.8, 0.9, 0.08, 0, 3.6, -0.76); K.box('paint', 0x5f7f74, 1.5, 1.5, 0.06, 0, 12.3, -1.27); for (let i = 0; i < 4; i++) K.box('conc', 0xb0aa9c, 3, 0.18, 0.4, 0, 0.1 - i * 0.12, -0.4 + i * 0.36);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.box('glass', 0x5a7494, 0.07, 3, 1, s * 5.53, 3.1, -7 - i * 4.4);
  K.sign(sign(['Methodist Church', 'FREE HIKER BREAKFAST THIS WEEKEND'], '#f7f5ee', '#333'), 3, 0.5, 4.6, 1.2, 1.2); K.box('brick', 0x9a5a48, 3.3, 0.8, 0.4, 4.6, 0.4, 1.1);
}
const CAR = [0x8c2f2f, 0x2d4f8a, 0xd8d8d2, 0x26282c, 0x5f7a66, 0xb59a3c, 0x9aa0a6, 0x4a6a4a];
function carAt(K, col, truck = false) {                  // local: nose toward +z
  const sh = new THREE.Shape(truck ? [[-2.5, 0.35], [2.5, 0.35], [2.55, 0.95], [1.35, 1.08], [0.85, 1.75], [-0.5, 1.8], [-0.62, 1.05], [-2.5, 1.05]].map((p) => new THREE.Vector2(...p)) : [[-2.15, 0.32], [2.15, 0.32], [2.2, 0.78], [1.15, 0.95], [0.45, 1.45], [-1.15, 1.48], [-1.75, 1.0], [-2.15, 0.92]].map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.62, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 2 }); g.translate(0, 0, -0.81); g.rotateY(-Math.PI / 2); K.add('metal', g, col);
  const y = truck ? 1.43 : 1.2, z = truck ? 0.15 : -0.38, L = truck ? 1.05 : 1.75; for (const s of [-1, 1]) K.box('glass', 0x1c262c, 0.03, 0.36, L, s * 0.91, y, z); K.box('glass', 0x1c262c, 1.45, 0.62, 0.03, 0, y + 0.02, truck ? 1.13 : 0.84, 0, truck ? -0.64 : -0.95); if (!truck) K.box('glass', 0x1c262c, 1.4, 0.55, 0.03, 0, y + 0.04, -1.5, 0, 0.9);
  const zz = truck ? 1.6 : 1.38; for (const s of [-1, 1]) for (const q of [zz, -zz]) { K.cyl('paint', 0x17181a, 0.34, 0.34, 0.22, s * 0.83, 0.34, q, 14, 0, Math.PI / 2); K.cyl('metal', 0xb8bcc0, 0.18, 0.18, 0.24, s * 0.83, 0.34, q, 10, 0, Math.PI / 2); }
  const n = truck ? 2.56 : 2.24; for (const s of [-1, 1]) { K.box('bulb', 0xfff6dc, 0.3, 0.14, 0.05, s * 0.62, 0.74, n); K.box('paint', 0xb01a1a, 0.26, 0.14, 0.05, s * 0.66, 0.78, truck ? -2.6 : -2.24); }
}
const POP = [0xc8412f, 0x2f6fb0, 0x3f8a4a, 0xe08a2a, 0x7a4fa0, 0xf0ede2, 0xd9b53a, 0x2f8f8f];
function popup(K, col, sg, R, s = 3) {                    // a 10 x 10 vendor canopy with a table of goods; opens toward +z
  for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl('metal', 0xc9ccd0, 0.03, 0.03, 2.3, a * s / 2, 1.15, b * s / 2, 6);
  const g = new THREE.ConeGeometry(s * 0.735, 0.95, 4, 1, true); K.add('cloth', g, col, 0, 2.95, 0, Math.PI / 4); for (const [x, z, ry] of [[0, s / 2, 0], [0, -s / 2, 0], [s / 2, 0, Math.PI / 2], [-s / 2, 0, Math.PI / 2]]) K.box('cloth', col, s + 0.05, 0.3, 0.03, x, 2.36, z, ry);
  K.box('cloth', R() < 0.5 ? 0x23303a : 0xe9e4d4, s - 0.5, 0.75, 0.75, 0, 0.38, 0.8); for (let i = 0; i < 7; i++) K.box('paint', POP[Math.floor(R() * 8)], 0.2 + R() * 0.18, 0.12 + R() * 0.3, 0.2 + R() * 0.15, -s / 2 + 0.5 + i * (s - 1) / 6, 0.86, 0.7 + R() * 0.25, R());
  for (let i = 0; i < 4; i++) { K.box('cloth', POP[Math.floor(R() * 8)], 0.36, 0.6, 0.22, -0.9 + i * 0.6, 1.5, -s / 2 + 0.2); }             // packs hung on the back wall
  if (sg != null) K.sign(sg, 2.7, 0.45, 0, 2.42, s / 2 + 0.05);
}
function foodTruck(K, col, sg, cream) {                   // serves toward +z
  K.box('metal', col, 5.6, 2.35, 2.2, 0, 1.75, 0); K.box('metal', cream, 5.62, 0.5, 2.22, 0, 0.95, 0); K.box('metal', col, 1.5, 1.7, 2.1, 3.4, 1.35, 0); K.box('glass', 0x1c262c, 0.05, 0.75, 1.7, 4.16, 1.75, 0); K.box('paint', 0x1a1410, 2.9, 1.0, 0.06, -0.5, 1.95, 1.1); K.box('bulb', 0xffe9bd, 2.7, 0.12, 0.05, -0.5, 2.35, 1.12); K.box('metal', 0xc9ccd0, 3.1, 0.06, 0.45, -0.5, 1.42, 1.32); K.box('cloth', 0xe0552f, 3.3, 0.05, 1.3, -0.5, 2.6, 1.7, 0, 0.22);
  for (const x of [-1.8, 2.9]) for (const z of [-1, 1]) { K.cyl('paint', 0x26282b, 0.42, 0.42, 0.26, x, 0.42, z, 16, Math.PI / 2); K.cyl('metal', 0xc9ccd0, 0.22, 0.22, 0.29, x, 0.42, z, 12, Math.PI / 2); } K.sign(sg, 4.4, 0.73, -0.3, 3.05, 1.08); K.box('paint', 0x2a2a2a, 0.7, 0.35, 0.7, -1.4, 3.1, -0.3);
}
function lamp(K, sg) { K.cyl('metal', 0x23282a, 0.05, 0.09, 4.1, 0, 2.05, 0, 8); K.cyl('metal', 0x23282a, 0.14, 0.17, 0.5, 0, 0.25, 0, 8); K.add('bulb', new THREE.SphereGeometry(0.24, 10, 8), 0xfff3d8, 0, 4.35, 0); K.cyl('metal', 0x23282a, 0.05, 0.2, 0.14, 0, 4.62, 0, 8); if (sg != null) { K.cyl('metal', 0x23282a, 0.02, 0.02, 0.8, 0.42, 3.75, 0, 5, 0, Math.PI / 2); } }
function pennants(K, A, B2, R, sag = 0.9) {               // a string of flags between two points
  const n = 26, L = Math.hypot(B2[0] - A[0], B2[2] - A[2]), yaw = Math.atan2(B2[0] - A[0], B2[2] - A[2]); K.frame.identity();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = lerp(A[1], B2[1], t) - sag * 4 * t * (1 - t), x = lerp(A[0], B2[0], t), z = lerp(A[2], B2[2], t); K.box('paint', 0x333333, 0.015, 0.015, L / n + 0.02, x, y, z, yaw); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0, -0.42, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); K.add('cloth', g, POP[i % 8], x, y, z, yaw); }
}
function domeTent(K, col, R) {
  const w = 1.15 + R() * 0.35, l = 1.35 + R() * 0.3, h = 1.1 + R() * 0.3, kind = R();
  if (kind < 0.62) { const g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(w, h, l); K.add('tent', g, col); const f = new THREE.SphereGeometry(1.02, 12, 3, 0, Math.PI * 2, 0, Math.PI / 4); f.scale(w, h, l); K.add('tent', f, new THREE.Color(col).multiplyScalar(0.7)); K.add('paint', new THREE.CircleGeometry(0.42, 12, 0, Math.PI), 0x1e2420, 0, 0.02, l * 0.93, 0, -0.35); }
  else if (kind < 0.88) { const g = new THREE.BufferGeometry(), a = w * 0.95, b = l * 1.05, t = h * 1.15; g.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, b, 0, t, b * 0.8, 0, t * 0.8, -b, -a, 0, b, 0, t * 0.8, -b, -a, 0, -b, a, 0, b, 0, t * 0.8, -b, 0, t, b * 0.8, a, 0, b, a, 0, -b, 0, t * 0.8, -b, -a, 0, -b, 0, t * 0.8, -b, a, 0, -b, -a, 0, b, 0, 0, b * 1.02, 0, t, b * 0.8], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(36), 2)); g.computeVertexNormals(); K.add('tent', g, col); K.cyl('metal', 0xc0c4c8, 0.015, 0.015, t, 0, t / 2, b * 0.82, 5); }
  else { for (const s of [-1, 1]) K.box('tent', col, 0.03, 1.7, 2.8, s * 0.62, 0.95, 0, 0, 0, s * 0.82); K.box('paint', 0x3a5a7a, 0.7, 0.08, 1.9, 0, 0.06, 0); for (const z of [-1.4, 1.4]) K.cyl('metal', 0xc0c4c8, 0.015, 0.015, 1.5, 0, 0.75, z, 5); }                                      // a tarp and a sleeping pad
  K.box('cloth', POP[Math.floor(R() * 8)], 0.32, 0.6, 0.26, w + 0.25, 0.3, 0.3, R() * 3, 0.2);
}
// flames as crossed cards, brightest at the heart
function flameTex() { return (TEX.flame ||= canvas(64, 128, (g) => { const q = g.createRadialGradient(32, 92, 4, 32, 84, 52); q.addColorStop(0, 'rgba(255,240,180,1)'); q.addColorStop(0.35, 'rgba(255,160,50,.85)'); q.addColorStop(0.7, 'rgba(220,60,15,.4)'); q.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(62, 66, 56, 104); g.quadraticCurveTo(32, 128, 8, 104); g.quadraticCurveTo(2, 66, 32, 2); g.fill(); })); }

/* ---------- the town ---------- */
const NORTH = [   // [centre t, builder, options]
  [-104, 'shop', { w: 16, col: 0xcfc4ae, wall: 'siding', awn: 0x35624a, s: ['Damascus Town Hall', '208 W LAUREL AVE'], sb: '#f3efe2', si: '#2c3c33' }],
  [-78, 'shop', { w: 15, fl: 2, col: 0xa85f48, awn: null, s: ['Bank of Damascus'], sb: '#1f3a5a', si: '#f0e6c4' }],
  [-52, 'house', { w: 11, col: 0xe8e2cc, roof: 0x4c4f52, cross: true }],
  [-31, 'shop', { w: 14, col: 0xb7a58c, awn: 0x8a3b2f, s: ['Junkin’ Shenanigans', 'ANTIQUES & ODDITIES'], sb: '#f4e6c8', si: '#6a2a20' }],
  [22, 'shop', { w: 17, fl: 2, col: 0x9c4f3c, awn: 0x1f4d6a, s: ['Damascus Outfitters', '128 W LAUREL · DO IT IN DAMASCUS'], sb: '#143850', si: '#ffd27a' }],
  [40.5, 'shop', { w: 16, col: 0x6e5a48, awn: 0x3a2a20, s: ['Appalachian Heritage Distillery', '& BREWERY · 110 W LAUREL'], sb: '#241a14', si: '#e8c27a', base: 0x3a2a20 }],
  [57.5, 'shop', { w: 14, fl: 2, col: 0xc9b9a0, awn: 0x2f6f73, s: ['The Speckled Trout', '106 W LAUREL'], sb: '#1f4f55', si: '#f2ead0', base: 0x24545a }],
  [73, 'shop', { w: 13, col: 0xa34a3a, awn: 0xb3262b, s: ['Damascus Diner', 'BREAKFAST ALL DAY'], sb: '#fff4e0', si: '#a11d1d', base: 0x9c2626 }],
  [88, 'shop', { w: 13, fl: 2, col: 0x8a6a56, awn: 0x4a3426, s: ['The Coffee Thief', 'COFFEE · ICE CREAM'], sb: '#f0e2c6', si: '#3a2618', base: 0x3f2c20 }],
  [103, 'shop', { w: 13, col: 0xd8cfb8, wall: 'siding', awn: 0x7a4f8a, s: ['Eula’s Hair Styling'], sb: '#f7f0f4', si: '#6a3a7a', base: 0x5f4468 }],
  [160, 'church'], [186, 'house', { w: 12, col: 0xf2efe4, roof: 0x6a3a30, s: 'The Place Hostel', sb: '#f3efe2', si: '#2c4c33' }], [206, 'house', { w: 10.5, col: 0xb9c8cc, cross: true }], [226, 'house', { w: 12, col: 0xe9d9a8, roof: 0x4a4e52 }],
  [247, 'house', { w: 11, col: 0xd9e0d0, cross: true, s: 'Lady Di’s B&B', sb: '#f7eef0', si: '#7a2f4a' }], [268, 'house', { w: 10.5, col: 0xc99a86, roof: 0x4c4f52, fl: 1 }], [290, 'house', { w: 12, col: 0xf0ede2, roof: 0x55565a }],
  [352, 'house', { w: 11, col: 0xa9b7a0, cross: true }], [373, 'house', { w: 12, col: 0xefe6d2, roof: 0x6a3a30 }], [395, 'house', { w: 10.5, fl: 1, col: 0xc6cdd2 }], [418, 'house', { w: 12, col: 0xe2d2b8, cross: true, s: 'Woodchuck Hostel', sb: '#4a3524', si: '#f0dfb8' }],
  [444, 'shop', { w: 18, col: 0xc8b34a, wall: 'siding', awn: null, s: ['Dollar General'], sb: '#ffd400', si: '#111111', base: 0x222222 }], [474, 'house', { w: 11, col: 0xf0ede2, cross: true }],
  [506, 'shop', { w: 17, col: 0x8c4a34, awn: 0xb3262b, s: ['Wicked Chicken', 'WINGHOUSE & TAVERN'], sb: '#1d1512', si: '#ffb52e', base: 0x6a1f18 }], [534, 'house', { w: 11, fl: 1, col: 0xb9c0a6 }],
  [566, 'shop', { w: 20, col: 0x55705c, wall: 'siding', awn: 0xd9741f, s: ['Sundog Outfitter', 'BIKES · SHUTTLES · GEAR'], sb: '#f6c33a', si: '#29331f', base: 0x3c2c1c }]
];
const SOUTH = [
  [-92, 'shop', { w: 21, fl: 2, col: 0xb8584a, awn: 0x2f5a3a, s: ['A.T.C. Damascus Trail Center', '209 W LAUREL AVE'], sb: '#22402f', si: '#f4efdc', base: 0x24402f, mural: true }],
  [48, 'shop', { w: 17, fl: 2, col: 0x8f4534, awn: 0x2f5a3a, s: ['Mt. Rogers Outfitters', 'HIKERS WELCOME · FUEL · RESUPPLY'], sb: '#1f3324', si: '#f3e3b0', base: 0x223626 }],
  [66, 'shop', { w: 14, col: 0xcab89a, awn: 0x2f7a3e, s: ['Damascus Grocery', 'HIKER RESUPPLY'], sb: '#fbf6e6', si: '#245c2f', base: 0x2a5a34 }],
  [82, 'shop', { w: 14, fl: 2, col: 0xa45844, awn: 0x35506a, s: ['Laurel Avenue Gallery'], sb: '#f3efe6', si: '#2f3f55', base: 0x2c3c4c }], [98, 'shop', { w: 14, col: 0x7f6a56, awn: 0xb9862f, s: ['Trail Town Pizza', 'BY THE SLICE'], sb: '#fff2d8', si: '#9c3a1c', base: 0x5a3222 }],
  [158, 'house', { w: 12, col: 0xefeadb, roof: 0x4c4f52 }], [180, 'house', { w: 11, col: 0xcfd8d9, cross: true }], [202, 'house', { w: 12, col: 0xd9b8a0, roof: 0x55565a }], [224, 'house', { w: 10.5, fl: 1, col: 0xf0ede2 }], [246, 'house', { w: 12, col: 0xb7c4a8, roof: 0x6a3a30 }],
  [270, 'house', { w: 11, col: 0xe8dcc0, cross: true }], [354, 'house', { w: 12, col: 0xf2efe4, roof: 0x4a4e52 }], [377, 'house', { w: 10.5, fl: 1, col: 0xc7b299 }], [399, 'house', { w: 12, col: 0xd3dbe0, cross: true }], [422, 'house', { w: 11, col: 0xeadfc4, roof: 0x5a5250 }],
  [452, 'house', { w: 13, col: 0x7fa3a0, roof: 0x4c3a30, s: 'The Broken Fiddle Hostel', sb: '#2c2320', si: '#f5c45a' }], [480, 'house', { w: 11, col: 0xf0ede2, cross: true }], [512, 'shop', { w: 16, col: 0x5a4a3c, wall: 'siding', awn: 0x8a5a2a, s: ['The Tipsy Bear', 'WOOD-FIRED PIZZA · WINGS'], sb: '#201812', si: '#f0c878', base: 0x33261c }]
];
const SIDE_ST = [131, 322];                             // side streets (gaps in the kerbs and buildings)
const CLASSES = [['TRAIL DAYS', 'DAMASCUS, VIRGINIA', '#1f5a3a', 4], ['CLASS OF 2027', 'GEORGIA TO MAINE', '#b3262b', 21], ['CLASS OF 2026', 'WE MADE IT', '#1f4d8a', 15], ['CLASS OF 2020-2025', '', '#7a4fa0', 15], ['THE 2010s', 'STILL SMELL LIKE IT', '#c8662a', 12], ['THE 1990s & 2000s', 'EXTERNAL FRAME CLUB', '#2f7a6a', 12], ['TRAIL ANGELS', 'THANK YOU', '#d0488a', 9], ['TRAIL MAINTAINERS', 'WE CARRY THE SAWS', '#4a5a2a', 9], ['FUTURE THRU-HIKERS', 'SOMEDAY', '#2f8fb0', 9]];

export function buildDamascus(c) {
  const root = new THREE.Group(); c.G.updateMatrix(); root.matrixAutoUpdate = false; root.matrix.copy(c.G.matrix).invert(); c.G.add(root);   // plain scene coordinates
  const env = town.env, R = rng(471), O = D.pathPos(470.52 * D.MI, {}), W = (e, n) => [O.x + e, O.z - n], q = env?.quality?.() || 'med';

  /* the street line: the trail, smoothed, from the park corner east, run on straight to the west */
  const raw = []; for (let m = 470.6; m <= 471.01; m += 0.005) { const p = D.pathPos(m * D.MI, {}); raw.push([p.x, p.z]); }
  for (let k = 0; k < 4; k++) for (let i = 1; i < raw.length - 1; i++) { raw[i][0] = (raw[i - 1][0] + 2 * raw[i][0] + raw[i + 1][0]) / 4; raw[i][1] = (raw[i - 1][1] + 2 * raw[i][1] + raw[i + 1][1]) / 4; }
  { const a = raw[6], b = raw[18], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l; raw.splice(0, 6); for (let i = 1; i <= 26; i++) raw.unshift([a[0] + ux * i * 8, a[1] + uz * i * 8]); }
  const line = []; { let run = 0; const cum = raw.map((p, i) => (i ? (run += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1])) : 0)), c0 = cum[26] - 28; for (let t = T0 - 20; t <= T1 + 30; t += 5) { const d = c0 + t; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); line.push({ t, x: lerp(raw[i - 1][0], raw[i][0], k), z: lerp(raw[i - 1][1], raw[i][1], k) }); } }
  line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
  const lineF = finder(line), park = []; for (let m = 470.2; m <= 470.606; m += 0.004) { const p = D.pathPos(m * D.MI, {}); park.push({ x: p.x, z: p.z }); } const parkF = finder(park);
  const at = (t, r) => { const i = clamp((t - line[0].t) / 5, 0, line.length - 1.001), a = line[i | 0], b = line[(i | 0) + 1], k = i % 1, tx = lerp(a.tx, b.tx, k), tz = lerp(a.tz, b.tz, k); return { x: lerp(a.x, b.x, k) - tz * r, z: lerp(a.z, b.z, k) + tx * r, tx, tz }; };
  const L = { t: 0, r: 0, d: 0 }, loc = (x, z) => { const f = lineF(x, z), a = line[f.i]; L.t = a.t + f.t * 5; L.r = (x - a.x) * -a.tz + (z - a.z) * a.tx; L.d = f.d; return L; };

  /* the ground: the valley floor evened out (its real shape, without the bumps) */
  const gx0 = O.x - 330, gz0 = O.z - 420, GS = 30, GN = 46, H = new Float32Array(GN * GN), dem = (x, z) => D.demNear(D.latOf(z), D.lonOf(x)), y0 = O.y;
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { let s = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { s += dem(gx0 + i * GS + a * 20, gz0 + j * GS + b * 20); n++; } H[j * GN + i] = y0 + (s / n - y0) * 0.55; }
  const flats = [];                                    // level spots (the bonfire ring, the stage, the vendor lawn)
  const base = (x, z) => { let h = base0(x, z); for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r + 12) h = lerp(f.y, h, smooth(f.r, f.r + 12, d)); } return h; };
  const base0 = (x, z) => { const u = clamp((x - gx0) / GS, 0, GN - 1.001), v = clamp((z - gz0) / GS, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b); return lerp(lerp(H[k], H[k + 1], sa), lerp(H[k + GN], H[k + GN + 1], sa), sb); };
  const rect = (x, z, e0, e1, n0, n1) => { const e = x - O.x, n = O.z - z; return Math.hypot(Math.max(e0 - e, 0, e - e1), Math.max(n0 - n, 0, n - n1)); };
  const outside = (x, z) => {                          // metres outside the built-up area (0 = inside)
    if (x < O.x - 420 || x > O.x + 900 || z < O.z - 400 || z > O.z + 560) return 999;
    let d = Math.min(rect(x, z, -120, 96, -128, 90), rect(x, z, -112, 104, -335, -128)); if (d <= 0) return 0;
    const l = loc(x, z), over = Math.max(l.t < T0 ? T0 - l.t : 0, l.t > T1 - 6 ? l.t - T1 + 6 : 0); d = Math.min(d, Math.max(0, Math.hypot(l.d, over * 1.5) - 46)); return d;
  };
  const ground = (x, z, h, under) => {
    const o = outside(x, z); if (o >= 45) return h; const b = base(x, z), g = o > 0 ? lerp(b, h, smooth(0, 45, o)) : b;
    if (under) return g - 0.35 * (1 - smooth(0, 6, o)); if (o > 0) return g;
    const l = loc(x, z); if (l.t < T0 || l.t > T1 || l.d > 24) { const p = parkF(x, z); return g + (p.d < 1.2 ? 0.05 : 0); }
    return g + (l.r > KERB_S && l.r < FACE_S + 0.1 ? 0.17 : l.r < KERB_N && l.r > FACE_N - 0.1 ? 0.17 : l.r <= KERB_S && l.r >= KERB_N ? 0.05 : 0.02);
  };
  for (const [e, n, r] of [[-34, -222, 13], [-60, -26, 16]]) { const [x, z] = W(e, n); flats.push({ x, z, r, y: base0(x, z) }); }
  const solids = [];                                    // building footprints: { x, z, c, s, hw, hd }
  const hit = (x, z) => solids.some((b) => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.c - dz * b.s) < b.hw && Math.abs(dx * b.s + dz * b.c) < b.hd; });
  const pad = { x: O.x + 260, z: O.z + 80, r: 480, road: true, shape: (x, z, h) => ground(x, z, h, false), under: (x, z, h) => ground(x, z, h, true), avoid: (x, z, m) => outside(x, z) < m + 3, block: (x, z, nx, nz) => (hit(nx, nz) && !hit(x, z) ? 'You bump into the wall' : null) };
  c.pad(pad);
  const gy = (x, z) => ground(x, z, dem(x, z), false);

  /* flat surfaces */
  const MM = (sign([' '], '#fff', '#fff'), mats()), add = (g, m, order = 0, sh = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = sh; o.renderOrder = order; root.add(o); return o; };
  const flat = (map, key, o = {}) => atmo(new THREE.MeshStandardMaterial({ map, roughness: 0.96, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24, side: THREE.DoubleSide, ...o }), 'dam'), geo = (p, uv, idx, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  {                                                      // lawns, fading into the forest floor at the edges
    const S = 6, p = [], uv = [], idx = [], col = [], id = new Map(), v = (i, j) => { const k = j * 1000 + i; if (!id.has(k)) { const x = O.x - 300 + i * S, z = O.z - 330 + j * S, o = outside(x, z); id.set(k, p.length / 3); p.push(x, ground(x, z, dem(x, z), true) + 0.35 * (1 - smooth(0, 6, o)) + 0.02 + 0.1 * smooth(0, 8, o), z); uv.push(x / 7, z / 7); const n = 0.86 + noise2(x * 0.03, z * 0.03) * 0.3; col.push(n * 0.86, n * 0.82, n * 0.8, 1 - smooth(0, 11, o)); } return id.get(k); };
    for (let j = 0; j < 160; j++) for (let i = 0; i < 230; i++) if (outside(O.x - 300 + (i + 0.5) * S, O.z - 330 + (j + 0.5) * S) < 10) { const a = v(i, j), b = v(i + 1, j), e = v(i, j + 1), f = v(i + 1, j + 1); idx.push(a, e, b, b, e, f); }
    add(geo(p, uv, idx, col), flat(tex.grass(), 'dgrass', { vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0);
  }
  const strip = (prof, mat, tile, t0 = T0, t1 = T1, order = 1) => {   // a ribbon along the street; prof = [metres right, height] across
    const p = [], uv = [], idx = [], n = prof.length; let row = 0; for (let t = t0; t <= t1; t += 5, row++) { prof.forEach(([r, h, u], k) => { const a = at(t, r); p.push(a.x, base(a.x, a.z) + h, a.z); uv.push(u ?? r / tile, t / tile); if (row && k < n - 1) { const A = (row - 1) * n + k; idx.push(A, A + n, A + 1, A + 1, A + n, A + n + 1); } }); } return add(geo(p, uv, idx), mat, order); };
  const road = flat(tex.road(), 'droad', { side: THREE.DoubleSide }), brickW = flat(tex.walkB(), 'dwalkb', { side: THREE.DoubleSide }), concW = flat(tex.conc(), 'dwalkc', { side: THREE.DoubleSide }), asp = flat(null, 'dasp', { color: 0x4c4d50, side: THREE.DoubleSide });
  strip([[KERB_N, 0.05, 0], [MID, 0.09, 0.5], [KERB_S, 0.05, 1]], road, 12);
  const segs = (f) => { let a = T0; for (const s of SIDE_ST) { f(a, s - 5); a = s + 5; } f(a, T1); };
  segs((a, b) => { strip([[KERB_S, 0.03], [KERB_S, 0.17], [KERB_S + 0.2, 0.18]], concW, 2, a, b); strip([[KERB_S + 0.2, 0.18], [FACE_S, 0.18]], brickW, 2.4, a, b); strip([[KERB_N, 0.17], [KERB_N, 0.03]], concW, 2, a, b); strip([[WALK_N, 0.18], [KERB_N, 0.18]], concW, 2, a, b); });
  for (const t of SIDE_ST) for (const s of [1, -1]) { const p = [], uv = [], idx = []; for (let i = 0; i <= 11; i++) { const r = s > 0 ? KERB_S - 0.3 + i * 4 : KERB_N + 0.3 - i * 4; for (const w of [-4, 4]) { const a = at(t, r), x = a.x + a.tx * w, z = a.z + a.tz * w; p.push(x, base(x, z) + 0.06, z); uv.push(0, 0); } if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } } add(geo(p, uv, idx), asp, 1); }
  {                                                      // the paved path that carries the white blazes through the park
    const p = [], uv = [], idx = []; park.forEach((a, i) => { const A = park[Math.max(0, i - 1)], B = park[Math.min(park.length - 1, i + 1)], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / l, nz = (B.x - A.x) / l; for (const s of [-1, 1]) { const x = a.x + nx * s * 1.25, z = a.z + nz * s * 1.25; p.push(x, Math.max(base(x, z), base(a.x, a.z)) + 0.07, z); uv.push(s * 0.6, i * 3.2); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); add(geo(p, uv, idx), concW, 1);
  }

  /* buildings, street furniture */
  const K = new Kit(), group = (n) => { const g = new THREE.Group(); g.name = n; root.add(g); return g; }, permanent = group('town'), roots = [permanent], anchors = {};
  const facing = (t, r) => { const a = at(t, r), s = r > MID ? -1 : 1; return { ...a, y: base(a.x, a.z) + 0.18, yaw: Math.atan2(-a.tz * s, a.tx * s) }; };   // looking at the street
  const put = (list, face) => { for (const [t, kind, o = {}] of list) {
    const f = facing(t, face + (kind === 'house' ? Math.sign(face - MID) * 3.4 : kind === 'church' ? Math.sign(face - MID) * 5 : 0)); K.at(f.x, f.y, f.z, f.yaw);
    const sg = o.s ? sign([].concat(o.s), o.sb, o.si) : null, w = o.w || 11, d = kind === 'church' ? 22 : kind === 'house' ? 12 : 15; if (kind === 'shop') shop(K, { ...o, sg }); else if (kind === 'house') house(K, { ...o, sg }); else church(K);
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw); solids.push({ x: f.x - fx * d / 2, z: f.z - fz * d / 2, c: Math.cos(f.yaw), s: Math.sin(f.yaw), hw: w / 2 + 0.3, hd: d / 2 + 0.2 }); anchors[[].concat(o.s || kind)[0]] ||= { ...f, t };
    if (o.mural) { K.at(f.x, f.y, f.z, f.yaw); for (let i = 0; i < 9; i++) K.box('paint', [0x3f6f8a, 0x5f8f6a, 0x2f5a44, 0x86a86a, 0xd9b56a, 0xc8703a, 0x44708a, 0x3c6a4a, 0x7f9f5a][i], 0.05, 1 + (i * 37 % 5) * 0.5, 2, w / 2 + 0.03, 1 + (i * 37 % 5) * 0.25, -2 - i * 1.4); }
  } };
  put(NORTH, FACE_N); put(SOUTH, FACE_S);
  const lampsAt = [];
  const blaze = () => K.box('paint', 0xffffff, 0.06, 0.155, 0.012, 0, 1.55, 0.085).box('paint', 0xffffff, 0.06, 0.155, 0.012, 0, 1.55, -0.085);
  for (let t = T0 + 8, i = 0; t < T1 - 4; t += 24, i++) for (const s of [0, 1]) { if (SIDE_ST.some((x) => Math.abs(x - t) < 7)) continue; const a = facing(t, s ? KERB_N - 0.5 : KERB_S + 0.45); K.at(a.x, a.y, a.z, a.yaw + Math.PI / 2); lamp(K); lampsAt.push([a.x, a.y, a.z]); if (!s) blaze(); if (i % 2 === s) { K.cyl('cloth', 0x9a4a34, 0.32, 0.24, 0.45, 0, 0.2, 0.9, 10); K.add('cloth', new THREE.IcosahedronGeometry(0.42, 1), 0x4a7a3a, 0, 0.62, 0.9); for (let k = 0; k < 7; k++) K.add('cloth', new THREE.IcosahedronGeometry(0.08, 0), [0xe05a7a, 0xf2c94c, 0xf0f0f0][k % 3], Math.sin(k) * 0.32, 0.85 + (k % 3) * 0.08, 0.9 + Math.cos(k) * 0.32); } }
  for (const t of [30, 62, 90, 112]) { const a = facing(t, FACE_S - 0.35); K.at(a.x, a.y, a.z, a.yaw); K.box('paint', 0x7a5a3a, 1.7, 0.06, 0.4, 3.2, 0.45, 0); K.box('paint', 0x7a5a3a, 1.7, 0.35, 0.05, 3.2, 0.75, -0.2); for (const x of [2.5, 3.9]) K.box('metal', DARK, 0.06, 0.45, 0.4, x, 0.22, 0); }
  { const P2 = (e, n) => { const [x, z] = W(e, n); return [x, base(x, z), z]; };
    // the park: arch, gazebo, caboose and engine, playground, library
    { const p = parkF(...W(13, -118)), a = park[p.i], b = park[p.i + 2], yaw = Math.atan2(a.x - b.x, a.z - b.z); K.at(a.x, base(a.x, a.z), a.z, yaw); for (const x of [-2.3, 2.3]) { K.box('paint', 0x6a4a30, 0.32, 3.9, 0.32, x, 1.95, 0); K.box('conc', 0xa8a294, 0.8, 0.7, 0.8, x, 0.3, 0); K.box('paint', 0x6a4a30, 0.18, 1.3, 0.18, x * 0.8, 3.3, 0, 0, 0, x > 0 ? 0.8 : -0.8); } K.box('paint', 0x5a3c26, 6, 0.28, 0.4, 0, 3.95, 0); K.sign(sign(['APPALACHIAN TRAIL', 'DAMASCUS, VIRGINIA · TRAIL TOWN USA'], '#5a3a22', '#f7efd4', { blaze: true }), 4.3, 0.72, 0, 3.4, 0.24); K.sign(sign(['APPALACHIAN TRAIL', 'DAMASCUS, VIRGINIA · TRAIL TOWN USA'], '#5a3a22', '#f7efd4', { blaze: true }), 4.3, 0.72, 0, 3.4, -0.24, Math.PI); K.gable('roof', 0x54483c, 6.4, 1.5, 0.6, 0, 4.1, 0, 0.15); anchors.arch = { x: a.x, y: base(a.x, a.z), z: a.z, yaw }; }
    { const [x, y, z] = P2(-52, 34); K.at(x, y, z, 0.4); K.cyl('conc', 0xb8b2a4, 3.6, 3.7, 0.6, 0, 0.2, 0, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; K.cyl('paint', TRIM, 0.09, 0.09, 2.7, Math.sin(a) * 3.2, 1.8, Math.cos(a) * 3.2, 8); if (i) { const b = a + 0.393; K.box('paint', TRIM, 2.3, 0.08, 0.08, Math.sin(b) * 2.98, 1.35, Math.cos(b) * 2.98, b); for (let k = -4; k <= 4; k++) K.box('paint', TRIM, 0.04, 0.75, 0.04, Math.sin(b) * 2.98 + Math.cos(b) * k * 0.25, 0.95, Math.cos(b) * 2.98 - Math.sin(b) * k * 0.25, b); } } K.cyl('roof', 0x5a6a62, 0.5, 4.1, 1.7, 0, 4, 0, 8, 0, 0, 0.39); K.cyl('paint', TRIM, 0.45, 0.45, 0.6, 0, 5, 0, 8); K.cyl('roof', 0x5a6a62, 0.02, 0.75, 0.7, 0, 5.6, 0, 8); solids.push({ x, z, c: 1, s: 0, hw: 3.4, hd: 3.4 }); }
    { const c0 = at(-46, 16), yaw = Math.atan2(c0.tx, c0.tz), y = base(c0.x, c0.z); K.at(c0.x, y, c0.z, yaw);                       // red caboose and the little engine on a length of track beside the street
      for (const x of [-0.72, 0.72]) K.box('metal', 0x6a5a4c, 0.08, 0.14, 30, x, 0.2, 0); for (let i = -14; i <= 14; i++) K.box('paint', 0x4a3828, 2.3, 0.14, 0.24, 0, 0.08, i * 1.02);
      const RED = 0xb02a20; K.box('siding', RED, 2.7, 2.2, 8.4, 0, 2.2, 5, 0, 0, 0, 1.4); K.box('roof', 0x3a3a3c, 3.1, 0.18, 10.6, 0, 3.4, 5); K.box('siding', RED, 2.3, 0.95, 2.6, 0, 3.95, 5.4, 0, 0, 0, 1.4); K.box('roof', 0x3a3a3c, 2.7, 0.14, 3, 0, 4.5, 5.4); K.box('paint', 0x222222, 2.7, 0.25, 10.4, 0, 1, 5);
      for (const s of [-1, 1]) { for (const z of [2.2, 4.4, 7.4]) K.box('glass', 0x2c3b44, 0.05, 0.7, 0.75, s * 1.37, 2.45, z); K.box('glass', 0x2c3b44, 0.05, 0.4, 1.6, s * 1.17, 4, 5.4); for (const z of [0.1, 9.9]) { K.box('paint', 0xe8c23a, 0.05, 0.9, 0.05, s * 1.25, 1.55, z); K.box('paint', 0xe8c23a, 0.06, 0.06, 0.9, s * 1.25, 2, z + (z < 5 ? 0.45 : -0.45)); } } for (const z of [0.1, 9.9]) K.box('paint', 0xe8c23a, 2.5, 0.06, 0.05, 0, 2, z);
      K.sign(sign(['DAMASCUS'], '#b02a20', '#f5e6c0', { plain: true }), 3, 0.5, 1.385, 1.65, 6.4, Math.PI / 2); K.sign(sign(['DAMASCUS'], '#b02a20', '#f5e6c0', { plain: true }), 3, 0.5, -1.385, 1.65, 6.4, -Math.PI / 2);
      for (const z of [1.6, 3, 7, 8.4]) for (const s of [-1, 1]) K.cyl('metal', 0x2a2a2c, 0.42, 0.42, 0.14, s * 0.72, 0.68, z, 16, 0, Math.PI / 2);
      const BL = 0x1d1f22; K.cyl('metal', BL, 0.72, 0.72, 4, 0, 1.75, -7.4, 18, Math.PI / 2); K.box('metal', BL, 1.9, 1.7, 1.7, 0, 2.1, -4.6); K.box('roof', BL, 2.3, 0.12, 2.1, 0, 3.05, -4.6); for (const s of [-1, 1]) K.box('glass', 0x71878f, 0.05, 0.7, 0.8, s * 0.97, 2.4, -4.6); K.cyl('metal', BL, 0.34, 0.2, 1.1, 0, 2.9, -8.8, 14); K.cyl('metal', 0xc8a24a, 0.2, 0.24, 0.45, 0, 2.6, -7.4, 12); K.cyl('metal', 0xc8a24a, 0.24, 0.24, 0.2, 0, 2.55, -9.35, 14, Math.PI / 2); K.box('metal', 0x7a2620, 1.9, 0.18, 6, 0, 1, -6.8); K.box('metal', 0x7a2620, 1.8, 0.5, 0.5, 0, 0.55, -10, 0, -0.6);
      for (const z of [-5.2, -6.7, -8.2]) for (const s of [-1, 1]) { K.cyl('metal', 0x7a2620, 0.56, 0.56, 0.14, s * 0.74, 0.8, z, 18, 0, Math.PI / 2); } for (const s of [-1, 1]) K.box('metal', 0xb8bcc0, 0.06, 0.12, 3.2, s * 0.86, 0.72, -6.7); solids.push({ x: c0.x, z: c0.z, c: Math.cos(yaw), s: Math.sin(yaw), hw: 1.7, hd: 11 }); anchors.caboose = { x: c0.x, y, z: c0.z, yaw };
      const v = at(-20, 12); K.at(v.x, base(v.x, v.z), v.z, Math.atan2(v.tx, v.tz)); for (const x of [-2.1, 2.1]) K.box('paint', 0x4a5a48, 0.26, 3.4, 0.26, x, 1.7, 0); K.box('paint', 0x4a5a48, 5.4, 0.24, 0.32, 0, 3.5, 0); K.sign(sign(['VIRGINIA CREEPER TRAIL', 'ABINGDON 15 MILES'], '#2f4a3a', '#f4efdc'), 4.2, 0.7, 0, 3, 0, 0, true); }
    { const [x, y, z] = P2(62, -92); K.at(x, y, z, 0.3); K.box('paint', 0x2f6fb0, 0.1, 2.6, 0.1, -3, 1.3, 0); K.box('paint', 0x2f6fb0, 0.1, 2.6, 0.1, 1, 1.3, 0); K.box('paint', 0x2f6fb0, 4.1, 0.1, 0.1, -1, 2.6, 0); for (const s of [-2, 0]) { for (const e of [-0.2, 0.2]) K.box('metal', 0x888888, 0.02, 1.9, 0.02, s + e, 1.65, 0); K.box('paint', 0x222222, 0.5, 0.05, 0.22, s, 0.7, 0); } K.box('paint', 0xe0a52a, 0.8, 0.06, 3.4, 4, 1.1, 0.3, 0, 0.6); K.box('paint', 0xc8412f, 1.2, 0.1, 1.2, 4, 2.1, -1.6); for (const a of [-0.55, 0.55]) for (const b of [-2.1, -1.1]) K.box('paint', 0xc8412f, 0.1, 3, 0.1, 4 + a, 1.5, b); K.cyl('cloth', 0xc8412f, 0.02, 1, 0.8, 4, 3.4, -1.6, 4, 0, 0, 0.785); }
    { const [x, y, z] = P2(72, -112); K.at(x, y + 0.15, z, -Math.PI / 2); shop(K, { w: 17, d: 13, col: 0xa8604a, awn: null, base: 0x3a3a34, sg: sign(['Damascus Library'], '#f3efe2', '#33402f') }); solids.push({ x: x + 6.5, z, c: 0, s: -1, hw: 9, hd: 7 }); }
  }
  // parked cars and pickups along both kerbs, except in the block that closes for the festival
  const normal = group('ordinary'), K2 = new Kit(); { const R2 = rng(88); for (let t = T0 + 14; t < T1 - 6; t += 6.4) for (const s of [0, 1]) { if (R2() > (t < 120 ? 0.42 : 0.2) || SIDE_ST.some((x) => Math.abs(x - t) < 9)) continue; const a = at(t, s ? KERB_N + 1.25 : KERB_S - 1.25); K2.at(a.x, base(a.x, a.z) + 0.05, a.z, Math.atan2(a.tx, a.tz) + (s ? Math.PI : 0)); carAt(K2, CAR[Math.floor(R2() * 8)], R2() < 0.3); } K2.build(MM, normal); }
  K.build(MM, permanent);
  // shade trees: the same species the forest uses, so they follow the season
  { const SP = c.W?.species?.maple, spots = []; for (let t = 140; t < T1; t += 21) for (const r of [FACE_S + 1.4, FACE_N - 1.4]) if (!SIDE_ST.some((x) => Math.abs(x - t) < 9)) { const a = at(t + (r > 0 ? 9 : 0), r); if (!hit(a.x, a.z)) spots.push([a.x, a.z]); } for (const [e, n] of [[-104, -100], [-108, -40], [-104, 20], [-92, 62], [-20, 60], [28, 66], [90, 58], [92, 0], [90, -50], [-60, 66], [38, -112], [-22, -122], [-70, -118], [-84, 6], [-40, 4], [12, 58], [-30, 78], [-76, 40], [-100, -160], [-104, -230], [-100, -300], [98, -170], [96, -240], [94, -310], [-30, -328], [48, -330], [60, -140], [-40, -138]]) spots.push(W(e, n));
    if (SP) { const m = new THREE.Matrix4(), RT = rng(12), far = SP.v[0].lods[1].map(({ geo, mat }) => { const g = geo.clone(), a = g.attributes.aLod; for (let i = 0; i < a.count; i++) a.setY(i, 0); return { geo: g, mat, far: true }; }); for (const part of [...SP.v[0].lods[0], ...far]) { const im = new THREE.InstancedMesh(part.geo, c.W.M[part.mat], spots.length), rr = rng(12); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(spots.length * 3).fill(1), 3); spots.forEach(([x, z], i) => { const s = 0.62 + rr() * 0.28; m.compose(V.set(x, base(x, z) - 0.05, z), Q.setFromEuler(E.set(0, rr() * 7, 0)), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); }); im.castShadow = !!part.far; im.receiveShadow = true; im.frustumCulled = false; im.userData.keep = true; root.add(im); } } }

  // lamplight: soft pools on the paving, and one real light
  const pool = new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: canvas(64, 64, (g) => { const q2 = g.createRadialGradient(32, 32, 1, 32, 32, 31); q2.addColorStop(0, 'rgba(255,255,255,.8)'); q2.addColorStop(0.4, 'rgba(255,255,255,.3)'); q2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q2; g.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 });
  const pools = add(mergeGeometries(lampsAt.map(([x, y, z]) => { const g = new THREE.PlaneGeometry(13, 13); g.rotateX(-Math.PI / 2); g.translate(x, y + 0.04, z); return g; })), pool, 3); pools.receiveShadow = false;
  const glow = new THREE.PointLight(0xffd09a, 0, 38, 1.6); root.add(glow);

  /* ---------- Trail Days ---------- */
  const FIRE = { x: W(-34, -222)[0], z: W(-34, -222)[1] };
  let fest = null, crowd = null; const agents = [];
  const LOWN = { low: [210, 3], med: [430, 5], high: [660, 9], ultra: [860, 11] }[q] || [430, 5];
  const ST = { x: W(-60, -26)[0], z: W(-60, -26)[1], yaw: Math.PI / 2 };          // the stage, facing east across the lawn
  // the parade route: down the middle of Laurel Avenue, round the caboose corner and into the park
  const route = []; for (let t = 600; t >= 6; t -= 4) { const a = at(t, MID); route.push({ x: a.x, z: a.z }); } { const e = parkF(...W(-8, 88)); for (const [r, t] of [[-6.5, 1], [-4, -3], [-0.5, -6]]) { const a = at(t, r); route.push({ x: a.x, z: a.z }); } for (let i = Math.min(e.i, park.length - 3); i > 0; i -= 2) { const p = park[i]; if (O.z - p.z < 72) route.push({ x: p.x, z: p.z }); if (O.z - p.z < -38) break; } }
  const west = []; for (let t = 600; t >= T0 + 6; t -= 4) { const a = at(t, MID); west.push({ x: a.x, z: a.z }); }
  const meas = (l) => { let s = 0; l.forEach((p, i) => { if (i) s += Math.hypot(p.x - l[i - 1].x, p.z - l[i - 1].z); p.u = s; }); return s; }, UL = meas(route), WL = meas(west), RP = {};
  const along = (l, u, side = 0) => { let i = clamp(Math.floor(u / 4), 1, l.length - 1); while (i < l.length - 1 && l[i].u < u) i++; while (i > 1 && l[i - 1].u > u) i--; const a = l[i - 1], b = l[i], k = clamp((u - a.u) / (b.u - a.u || 1), 0, 1), dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1; RP.x = lerp(a.x, b.x, k) - dz / n * side; RP.z = lerp(a.z, b.z, k) + dx / n * side; RP.yaw = Math.atan2(dx, dz); return RP; };
  const uOf = (t) => 600 - t;                            // parade metre at street position t
  const parade = { on: false, head: 0, done: false, len: 0, v: 1.3, floats: [], joined: false, slot: 0 };
  function buildFest() {
    const g = group('trail days'), F = new Kit(), Rf = rng(2027), glowK = []; fest = { g };
    const vendor = ['Osprey Packs', 'Leki Poles', 'NEMO Tents', 'Oboz Footwear', 'Gregory', 'Cascade Designs', 'Trail Food Co.', 'Hammock Heaven', 'Wool Sock Exchange', 'Ultralight Quilts', 'Blister Clinic', 'Trail Name Patches', 'Handmade Mugs', 'A.T. Conservancy', 'Hiker Soap (Please)', 'Mt. Rogers A.T. Club', 'Beard Oil & Balm', 'Leave No Trace', 'Walking Sticks', 'Tie-Dye by Moonpie', 'Mountain Dulcimers', 'Alcohol Stove Guy', 'Gaiters & Gators', 'Free Hugs'];
    const HUE = ['#8a2f2f', '#1f4d6a', '#2f5a3a', '#6a3a7a', '#9a5a1c', '#24404a']; let vi = 0;
    const tentAt = (e, n, yaw) => { const [x, z] = W(e, n); F.at(x, base(x, z), z, yaw); popup(F, POP[vi % 8], sign([vendor[vi % vendor.length]], '#fbf7ea', HUE[vi % 6]), Rf); if (vi === 13) anchors.atc = { x, y: base(x, z), z, yaw }; vi++; };
    for (const [n, yaw] of [[48, 0], [36, Math.PI], [31.5, 0], [19.5, Math.PI], [15, 0], [3, Math.PI]].slice(0, q === 'low' ? 4 : 6)) for (let i = 0; i < 11; i++) tentAt(25 + i * 4.7 + (Rf() - 0.5) * 0.5, n, yaw);      // three aisles, canopies facing each other
    anchors.vendors = (() => { const [x, z] = W(44, 26); return { x, y: base(x, z), z, yaw: 0 }; })();
    [['Smoky Mountain BBQ', 0x7a2f24, 0xe8c27a], ['Holy Guacamole Tacos', 0x2f7f6a, 0xf0e2b0], ['Funnel Cakes', 0xe88aa8, 0xfff4e0], ['Lemonade', 0xf2d23a, 0xffffff], ['The Hungry Hiker', 0x2f5f8a, 0xe6e6da]].forEach(([n, col, cr], i) => { const [x, z] = W(-9, -8 - i * 17); F.at(x, base(x, z), z, Math.PI / 2); foodTruck(F, col, sign([n], '#1f1a16', '#ffd98a'), cr); solids.push({ x, z, c: 0, s: 1, hw: 4.2, hd: 1.3 }); if (i === 1) anchors.food = { x, y: base(x, z), z, yaw: Math.PI / 2 }; });
    { // stage
      F.at(ST.x, base(ST.x, ST.z), ST.z, ST.yaw); F.box('paint', 0x3a2f28, 12, 1.1, 8, 0, 0.55, 0); F.box('paint', 0x6a5140, 12.1, 0.08, 8.1, 0, 1.13, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const e of [-0.14, 0.14]) for (const f of [-0.14, 0.14]) F.cyl('metal', 0xb9bdc2, 0.03, 0.03, 6, a * 5.9 + e, 3, b * 3.9 + f, 5); for (let y = 0.3; y < 6; y += 0.45) F.box('metal', 0xb9bdc2, 0.34, 0.025, 0.34, a * 5.9, y, b * 3.9, y); }
      F.gable('cloth', 0x26303a, 12.6, 8.6, 1.6, 0, 6, 0, 0.3); F.box('cloth', 0x1b1f26, 11.6, 4.6, 0.06, 0, 3.5, -3.8); F.sign(sign(['TRAIL DAYS', 'DAMASCUS, VIRGINIA · THE FRIENDLIEST TOWN ON THE TRAIL'], '#1f5a3a', '#f7efd4', { blaze: true }), 9, 1.5, 0, 4.4, -3.74); F.sign(sign(['TOWN PARK STAGE'], '#c8662a', '#fff4dc', { plain: true }), 7, 1.16, 0, 5.75, 4.05);
      for (const a of [-1, 1]) for (let i = 0; i < 3; i++) { F.box('paint', 0x17181b, 1.1, 0.95, 0.9, a * 5.2, 1.65 + i * 0.97, 3.1); F.cyl('metal', 0x35383d, 0.34, 0.34, 0.05, a * 5.2, 1.65 + i * 0.97, 3.57, 16, Math.PI / 2); } for (let i = 0; i < 7; i++) F.add('bulb', new THREE.SphereGeometry(0.16, 8, 6), [0xff7a5a, 0xffd36a, 0x7ad0ff, 0xb08aff][i % 4], -4.8 + i * 1.6, 5.7, 3.2); for (const x of [-2.6, 0, 2.6]) { F.cyl('metal', 0x222222, 0.015, 0.015, 1.5, x, 1.9, 2.4, 5); F.add('metal', new THREE.SphereGeometry(0.06, 8, 6), 0x222222, x, 2.68, 2.4); F.box('paint', 0x17181b, 0.7, 0.35, 0.4, x, 1.3, 2.9, 0, -0.5); }
      solids.push({ x: ST.x, z: ST.z, c: Math.cos(ST.yaw), s: Math.sin(ST.yaw), hw: 6.3, hd: 4.3 }); anchors.stage = { ...ST, y: base(ST.x, ST.z) };
      [[-2.6, 0x9a5a2a], [0, 0xe8dcc0], [2.6, 0x7a3a1c], [4, 0xa86a3a]].forEach(([x, col], i) => { const z = i === 3 ? 0.4 : 1.75, y = i === 3 ? 1.9 : 2.2, s = i === 3 ? 2 : 1; F.cyl('paint', col, 0.2 * s, 0.24 * s, 0.09 * s, x, y, z + 0.27, 14, Math.PI / 2); F.box('paint', 0x3a2416, 0.05 * s, 0.75 * s, 0.03 * s, x + (i === 3 ? 0 : 0.36), y + (i === 3 ? 1.1 : 0.22), z + 0.27, 0, 0, i === 3 ? 0 : -1.05); });
    }
    { // Tent City
      const [ex, ez] = W(17, -140); const p = parkF(ex, ez), a = park[p.i]; F.at(a.x, base(a.x, a.z), a.z, Math.atan2(-(park[p.i + 2].x - a.x), -(park[p.i + 2].z - a.z))); for (const x of [-3.6, 3.6]) F.cyl('paint', 0x6a4a30, 0.09, 0.11, 4.4, x, 2.2, 0, 8); F.sign(sign(['WELCOME TO TENT CITY', 'WALK-IN ONLY · QUIET HOURS START AT MIDNIGHT (HA)'], '#2f5a7a', '#fff4d0'), 7, 1.16, 0, 3.75, 0, 0, true);
      const lanes = (e, n) => Math.abs(((n + 400) % 30) - 15) < 1.5 || Math.hypot(e + 34, n + 222) < 13.5 || parkF(...W(e, n)).d < 4.4 || (n > -152 && e > 38), cols = [0x3d6b4f, 0xc8742a, 0x3b5f8a, 0x9a3b34, 0x7a7a40, 0x7a4f8a, 0xd9b53a, 0x565a62, 0x2f8f8a, 0xb8b4a4, 0xd9643a, 0x5a8a3a];
      fest.doors = []; const nT = { low: 130, med: 230, high: 340, ultra: 420 }[q] || 230; const done = []; for (let tr = 0; done.length < nT && tr < 6000; tr++) { const ta = Rf() * 6.283, tr2 = 13 + Math.sqrt(Rf()) * 72, e = -34 + Math.sin(ta) * tr2 * 1.12, n = -226 + Math.cos(ta) * tr2; if (e < -108 || e > 92 || n < -326 || n > -146 || lanes(e, n) || done.some(([a2, b2]) => (a2 - e) ** 2 + (b2 - n) ** 2 < 9.6)) continue; done.push([e, n]); const [x, z] = W(e, n), yaw = Rf() * 6.283; F.at(x, base(x, z) + 0.02, z, yaw); domeTent(F, cols[Math.floor(Rf() * 12)], Rf); fest.doors.push([x + Math.sin(yaw) * 2, z + Math.cos(yaw) * 2, yaw]); }
      for (let i = 0; i < 9; i++) { const [x, z] = W(46 + i * 1.5, -146); F.at(x, base(x, z), z, 0); F.box('paint', [0x3f7fb0, 0x4a8a6a][i % 2], 1.15, 2.2, 1.15, 0, 1.1, 0); F.box('paint', 0xe8e8e4, 1.2, 0.12, 1.2, 0, 2.25, 0); F.box('paint', 0xd8dcd8, 0.8, 1.8, 0.04, 0, 1, 0.59); }
      for (let i = 0; i < 3; i++) { const [x, z] = W(66 + i * 7, -150); F.at(x, base(x, z), z, Math.PI); popup(F, [0x2f6fb0, 0xc8412f, 0x3f8a4a][i], sign([['Free Gear Repair', 'Pack Try-Ons', 'Free Showers →'][i]], '#fbf7ea', '#1f4d6a'), Rf); if (!i) anchors.repair = { x, y: base(x, z), z, yaw: Math.PI }; }
      const y = base(FIRE.x, FIRE.z); F.at(FIRE.x, y, FIRE.z, 0); for (let i = 0; i < 16; i++) { const a2 = i / 16 * 6.283; F.add('conc', new THREE.IcosahedronGeometry(0.34, 1), 0x8a8478, Math.sin(a2) * 1.75, 0.1, Math.cos(a2) * 1.75, a2); } for (let i = 0; i < 9; i++) { const a2 = i * 0.7; F.cyl('paint', 0x4a3424, 0.1, 0.13, 2.3, Math.sin(a2) * 0.45, 0.85, Math.cos(a2) * 0.45, 7, Math.cos(a2) * -0.5, Math.sin(a2) * 0.5); }
      for (let i = 0; i < 9; i++) { const a2 = i / 9 * 6.283 + 0.2; F.cyl('paint', 0x6a4c34, 0.24, 0.24, 2.6, Math.sin(a2) * 5.6, 0.24, Math.cos(a2) * 5.6, 9, Math.PI / 2, 0, a2 + Math.PI / 2); if (i % 2) { F.cyl('paint', 0x8a4a2a, 0.24, 0.17, 0.55, Math.sin(a2) * 4.9, 0.3, Math.cos(a2) * 4.9, 12); F.cyl('cloth', 0xf0e6cc, 0.245, 0.245, 0.04, Math.sin(a2) * 4.9, 0.59, Math.cos(a2) * 4.9, 12); } }
      for (let i = 0; i < 24; i++) F.cyl('paint', 0x7a5a3c, 0.14, 0.14, 1.2, 9.5 + (i % 6) * 0.3, 0.15 + Math.floor(i / 6) * 0.27, 2, 7, Math.PI / 2);
      const fm = new THREE.MeshBasicMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), fl = new THREE.Group(); fl.position.set(FIRE.x, y + 0.2, FIRE.z); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.9), fm); o.position.set(Math.sin(i * 2.4) * 0.3, 1.35, Math.cos(i * 2.4) * 0.3); o.rotation.y = i * 1.26; fl.add(o); } g.add(fl); fest.flames = fl; anchors.fire = { x: FIRE.x, y, z: FIRE.z, yaw: 0 };
      for (let i = 0; i < 6; i++) { const a2 = i / 6 * 6.283, b2 = (i + 1) / 6 * 6.283, A = [FIRE.x + Math.sin(a2) * 11.5, y + 4, FIRE.z + Math.cos(a2) * 11.5], B2 = [FIRE.x + Math.sin(b2) * 11.5, y + 4, FIRE.z + Math.cos(b2) * 11.5]; F.frame.identity(); F.cyl('paint', 0x6a4a30, 0.06, 0.08, 4.1, A[0], y + 2.05, A[2], 6); for (let k = 0; k < 11; k++) { const t = k / 11; F.add('bulb', new THREE.SphereGeometry(0.075, 6, 5), 0xffe2ad, lerp(A[0], B2[0], t), y + 4 - 2.4 * t * (1 - t), lerp(A[2], B2[2], t)); } }
    }
    // the street dressed up: bunting, banners across the road, sawhorses at the ends
    for (let t = 12; t < 330; t += 19) { if (SIDE_ST.some((s) => Math.abs(s - t) < 6)) continue; const a = at(t, KERB_S + 0.5), b = at(t, KERB_N - 0.5), y = base(a.x, a.z); if (Math.round((t - 12) / 19) % 5 === 2) { const m = at(t, MID), yaw = Math.atan2(m.tx, m.tz); F.at(m.x, y, m.z, yaw); F.sign(sign(['APPALACHIAN TRAIL DAYS', 'WELCOME HIKERS'], '#b3262b', '#fff4d8', { blaze: true }), 9.4, 1.56, 0, 5.4, 0, 0, true); F.box('paint', 0x333333, 13.4, 0.03, 0.03, 0, 6.2, 0); for (const s of [-6.7, 6.7]) F.cyl('metal', 0x3a3d40, 0.06, 0.08, 6.4, s, 3.2, 0, 7); } else { pennants(F, [a.x, y + 4.7, a.z], [b.x, y + 4.7, b.z], Rf); } }
    for (const t of [T0 + 10, T1 - 8]) for (let i = 0; i < 4; i++) { const a = at(t, KERB_S - 1.4 - i * 3.1); F.at(a.x, base(a.x, a.z) + 0.05, a.z, Math.atan2(a.tx, a.tz)); for (let k = 0; k < 6; k++) F.box('paint', k % 2 ? 0xf6f3ea : 0xe8641c, 0.42, 0.24, 0.05, -1.05 + k * 0.42, 0.95, 0); for (const s of [-0.95, 0.95]) for (const e of [-0.3, 0.3]) F.box('paint', 0xf0ede2, 0.06, 1, 0.06, s, 0.5, e * 0.7, 0, -e * 0.7); if (i === 1) F.sign(sign(['ROAD CLOSED', 'HIKER PARADE 2 PM SATURDAY'], '#f6f3ea', '#b3262b'), 2, 0.33, 0, 1.3, 0, 0, true); }
    mats().sign.map = signTex; mats().sign.needsUpdate = true; F.build(MM, g);

    /* the parade's own vehicles and banners */
    const mover = (off, fn, veh = false) => { const m = new THREE.Group(), k = new Kit(); fn(k); k.build(MM, m); m.visible = false; g.add(m); parade.floats.push({ m, off, veh }); return m; };
    mover(0, (k) => { k.at(0, 0, 0, 0); carAt(k, 0xf2f2ee); k.box('paint', 0x1f3a6a, 1.86, 0.3, 2.4, 0, 0.72, 0); k.box('bulb', 0xff3a2a, 0.5, 0.14, 0.25, -0.35, 1.62, -0.35); k.box('bulb', 0x3a6aff, 0.5, 0.14, 0.25, 0.35, 1.62, -0.35); }, true);
    mover(12, (k) => { k.at(0, 0, 0, 0); const RD = 0xb8221c; k.box('metal', RD, 2.4, 1.9, 7.4, 0, 1.75, -0.6); k.box('metal', RD, 2.4, 2.2, 2, 0, 1.75, 4); k.box('glass', 0x1c262c, 2.2, 0.9, 0.06, 0, 2.25, 5.02); for (const s of [-1, 1]) { k.box('glass', 0x1c262c, 0.05, 0.8, 1.2, s * 1.21, 2.25, 4.1); k.box('paint', 0xf0ede2, 0.04, 0.22, 9.2, s * 1.22, 1.35, 0.3); for (const z of [3.6, -1.9, -3.2]) { k.cyl('paint', 0x17181a, 0.52, 0.52, 0.3, s * 1.05, 0.52, z, 16, 0, Math.PI / 2); k.cyl('metal', 0xc9ccd0, 0.26, 0.26, 0.32, s * 1.05, 0.52, z, 12, 0, Math.PI / 2); } k.box('metal', 0xc9ccd0, 0.06, 0.06, 6.4, s * 0.4, 2.95, -0.6); k.box('bulb', 0xff3a2a, 0.6, 0.18, 0.3, s * 0.6, 2.95, 4); } for (let i = 0; i < 12; i++) k.box('metal', 0xc9ccd0, 0.8, 0.04, 0.05, 0, 2.95, -3.6 + i * 0.52); k.sign(sign(['DAMASCUS VOL. FIRE DEPT.'], '#b8221c', '#f5e6c0', { plain: true }), 4.6, 0.76, 1.24, 1.95, -1, Math.PI / 2); k.sign(sign(['DAMASCUS VOL. FIRE DEPT.'], '#b8221c', '#f5e6c0', { plain: true }), 4.6, 0.76, -1.24, 1.95, -1, -Math.PI / 2); }, true);
    let off = 26; parade.rows = [];
    CLASSES.forEach(([a, b, bg, n], ci) => {
      const banner = sign(b ? [a, b] : [a], bg, '#fff8e6', { blaze: ci === 0 }); mover(off, (k) => { k.at(0, 0, 0, 0); k.sign(banner, 5.4, 0.9, 0, 1.12, 0.3, 0, true); for (const s of [-2.72, 2.72]) k.cyl('paint', 0x8a6a46, 0.025, 0.025, 1.7, s, 1.0, 0.28, 6); });
      for (const s of [-2.5, 2.5]) parade.rows.push([off + 0.25, s, ci]); off += 3.4; for (let i = 0; i < n; i += 3) { if (ci === 1 && i === 3) { parade.slot = off; parade.rows.push([off, -2.3, ci], [off, 2.3, ci]); off += 2.4; continue; } for (let k = 0; k < 3; k++) if (k !== 1 || !(ci === 1 && off > parade.slot && off < parade.slot + 7.5)) parade.rows.push([off + (Rf() - 0.5) * 0.8, (k - 1) * 1.7 + (Rf() - 0.5) * 0.5, ci]); off += 2.3; } off += 3;
      if (ci === 3) { mover(off + 3, (k) => { k.at(0, 0, 0, 0); carAt(k, 0x2d4f8a, true); k.box('paint', 0x6a4c34, 2.4, 0.16, 5, 0, 0.8, -6); for (const s of [-1, 1]) k.cyl('paint', 0x17181a, 0.36, 0.36, 0.22, s * 1.2, 0.36, -6.4, 14, 0, Math.PI / 2); k.box('cloth', 0x2f5a3a, 2.44, 0.6, 5.04, 0, 0.55, -6); k.box('paint', 0x5a4030, 0.7, 3.4, 0.7, 0, 2.5, -6); k.box('paint', 0xffffff, 0.5, 1.5, 0.05, 0, 2.7, -5.62); k.box('paint', 0xffffff, 0.5, 1.5, 0.05, 0, 2.7, -6.38); k.box('paint', 0x222222, 0.1, 0.1, 1.4, 0, 0.6, -3.1); }); off += 15; }
    }); parade.len = off;

    /* people */
    const A = (o) => { const a = { h: 0.94 + Rf() * 0.1, ph: Rf(), id: agents.length * 7 % 11 + (agents.length / 11 | 0), pose: IDLE, show: true, y: 0, ...o }; a.y = o.y ?? gy(a.x, a.z); agents.push(a); return a; };
    for (const [d, s, ci] of parade.rows) A({ kind: 'march', off: d, side: s, x: 0, z: 0, yaw: 0, y: 0, ci });
    const na = agents.length, left = () => LOWN[0] + na - agents.length, n0 = LOWN[0];
    [[-2.6, 1.5, 'band'], [0, 1.5, 'band'], [2.6, 1.5, 'band'], [4, 0, 'band']].forEach(([x, z]) => { const cs = Math.cos(ST.yaw), sn = Math.sin(ST.yaw); A({ kind: 'band', x: ST.x + x * cs + z * sn, z: ST.z - x * sn + z * cs, y: base(ST.x, ST.z) + 1.17, yaw: ST.yaw }); });
    const lots = { curb: 0.4, aud: 0.2, shopr: 0.13, stroll: 0.12, tent: 0.15 }, cnt = (k) => Math.round(n0 * lots[k]);
    for (let i = 0, n = cnt('curb'); i < n; i++) { const s = i % 2, t = 3 + (Rf() < 0.72 ? Rf() * 122 : Rf() * 300); if (SIDE_ST.some((x) => Math.abs(x - t) < 6)) continue; const r = s ? KERB_N - 0.45 - Rf() * 1.1 : KERB_S + 0.35 + Rf() * 0.25, a = at(t, r), f = facing(t, r); A({ kind: 'curb', x: a.x, z: a.z, yaw: f.yaw + (Rf() - 0.5) * 0.7, t, soaker: Rf() < 0.55 }); }
    for (let i = 0, n = cnt('aud'); i < n; i++) { const d = 7 + Math.sqrt(Rf()) * 21, w = (Rf() - 0.5) * (12 + d * 0.75); A({ kind: 'aud', x: ST.x + d, z: ST.z + w, yaw: -Math.PI / 2 + (Rf() - 0.5) * 0.4, sit: Rf() < 0.18 }); }
    for (let i = 0, n = cnt('shopr'); i < n; i++) { const row = [42, 25.5, 9][Math.floor(Rf() * (q === 'low' ? 2 : 3))], [x, z] = W(23 + Rf() * 50, row + (Rf() - 0.5) * 6.4); A({ kind: 'shopr', x, z, yaw: (Rf() < 0.5 ? 0 : Math.PI) + (Rf() - 0.5) }); }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { const [x, z] = W(-4.6 + k * 1.1, -8 - i * 17 + 0.6); if (left() > 0) A({ kind: 'queue', x, z, yaw: -Math.PI / 2 }); }
    for (let i = 0, n = cnt('stroll'); i < n; i++) { const inPark = Rf() < 0.35; A({ kind: 'stroll', x: 0, z: 0, yaw: 0, y: 0, inPark, u: Rf() * (inPark ? 150 : 420), dir: Rf() < 0.5 ? 1 : -1, r: inPark ? (Rf() - 0.5) * 2.2 : KERB_N + 1.5 + Rf() * 9, v: 0.9 + Rf() * 0.5 }); }
    for (let i = 0, n = cnt('tent'); i < n; i++) { if (i < 18) { const a2 = i / 18 * 6.283, r = i % 3 ? 5.6 : 8.5; A({ kind: i % 3 ? 'drum' : 'dance', x: FIRE.x + Math.sin(a2) * r, z: FIRE.z + Math.cos(a2) * r, yaw: a2 + Math.PI }); } else { const d = fest.doors[Math.floor(Rf() * fest.doors.length)]; A({ kind: 'camp', x: d[0], z: d[1], yaw: d[2] + (Rf() - 0.5) * 2, sit: Rf() < 0.4 }); } }
    A({ kind: 'mc', x: anchors.atc.x, z: anchors.atc.z - 2.2, yaw: 0 });
    if (env) { crowd = makeCrowd({ renderer: env.renderer, scene: env.scene, lights: env.lights, max: agents.length + 8, near: LOWN[1] }); }
    // water: the super soakers
    const NP = 420, wp = new Float32Array(NP * 3).fill(-9999), wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); const wm = new THREE.PointsMaterial({ color: 0xcfe8f6, size: 0.085, transparent: true, opacity: 0.8, depthWrite: false }), pts = new THREE.Points(wg, wm); pts.frustumCulled = false; g.add(pts); fest.water = { p: wp, v: new Float32Array(NP * 3), l: new Float32Array(NP), i: 0, g: wg, NP };
  }
  function squirt(x, y, z, tx, ty, tz, n = 9, spread = 0.6) { const w = fest?.water; if (!w) return; const T = Math.max(0.35, Math.hypot(tx - x, tz - z) / 9); for (let k = 0; k < n; k++) { const i = w.i = (w.i + 1) % w.NP, q3 = i * 3, e = 0.02 * k; w.p[q3] = x; w.p[q3 + 1] = y; w.p[q3 + 2] = z; w.l[i] = 1.3; w.v[q3] = (tx - x) / T + (Math.random() - 0.5) * spread; w.v[q3 + 2] = (tz - z) / T + (Math.random() - 0.5) * spread; w.v[q3 + 1] = (ty - y) / T + 4.9 * T + (Math.random() - 0.5) * spread; w.p[q3] += w.v[q3] * e; w.p[q3 + 2] += w.v[q3 + 2] * e; } }

  /* every frame */
  let lt = null, on = false, sq = 0;
  const eye = new THREE.Vector3();
  function tick(t) {
    const dt = lt === null ? 0.016 : clamp(t - lt, 0, 0.12); lt = t; const night = ATM.uNight.value, f = env?.fest?.() || null, hr = env?.hour?.() ?? 12;
    MM.glass.emissiveIntensity = night * 0.62; MM.bulb.emissiveIntensity = 0.15 + night * 3.2; MM.tent.emissiveIntensity = night * (hr > 23.5 || hr < 6 ? 0.02 : 0.1);
    pool.opacity = night * 0.42; pools.visible = night > 0.02;
    if (env?.camera) {                                 // one warm light does double duty: the bonfire when you are near it, otherwise the street lamp closest to you
      const cx = env.camera.position.x, cz = env.camera.position.z; let b = null, bd = 1e9; for (const p of lampsAt) { const d = (p[0] - cx) ** 2 + (p[2] - cz) ** 2; if (d < bd) { bd = d; b = p; } }
      const byFire = Math.hypot(FIRE.x - cx, FIRE.z - cz) < 60; if (byFire && on && fest) { glow.position.set(FIRE.x, gy(FIRE.x, FIRE.z) + 2.2, FIRE.z); glow.color.set(0xff8a3a); glow.intensity = night > 0.25 && hr > 12 ? 170 + Math.sin(t * 11) * 22 + Math.sin(t * 17.3) * 16 : 0; } else { if (b) glow.position.set(b[0], b[1] + 4, b[2]); glow.color.set(0xffd09a); glow.intensity = night * 70; }
    }
    if (!!f !== on) { on = !!f; if (on && !fest) buildFest(); if (fest) fest.g.visible = on; normal.visible = !on; if (crowd) { crowd.mesh.visible = crowd.shade.visible = on; if (!on) for (const o of crowd.people) o?.p?.group.removeFromParent(); } }
    if (!on || !fest) { env?.audio?.fest?.(0, 0, 0); return; }
    if (crowd && !crowd.ready) crowd.work(q === 'low' ? 5 : 9);
    // parade clock: Saturday, 2 pm
    if (!parade.on && !parade.done && f.day === 2 && hr >= 14 && hr < 16) start(uOf(Math.min(600, clamp(env.camera ? loc(env.camera.position.x, env.camera.position.z).t : 200, 60, 420) + 90)));
    if (f.day !== 2 && !parade.on) parade.done = false;
    // the clock waits at 3 pm for the tail to reach the park, unless you moved on: evening at Tent City, a long show, or the next day ends the parade
    if (parade.on && (f.day !== 2 || hr > 15.3)) { parade.on = false; parade.done = f.day === 2; }
    if (parade.on) { parade.head += parade.v * dt; if (hr > 15) env.setHour(15); if (parade.head - parade.len > UL + 4) { parade.on = false; parade.done = true; env.setHour(15.2); env.onParadeEnd?.(); } }
    const busy = hr >= 8 && hr < 22.5 ? 1 : hr >= 6.5 && hr < 24 ? 0.45 : 0.06, music = hr >= 12.5 && hr < 22, fire = night > 0.25 && hr > 12, soon = f.day === 2 && !parade.done && hr > 13.2 && hr < 16, tail = parade.head - parade.len;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i], keep = (i * 0.618) % 1 < busy;
      switch (a.kind) {
        case 'march': { const u = parade.head - a.off; a.show = parade.on && u > 0 && u < UL - 1; if (!a.show) break; const p = along(route, u, a.side * (u > UL - 130 ? 0.62 : 1)); a.x = p.x; a.z = p.z; a.yaw = p.yaw; a.y = gy(p.x, p.z); a.v = parade.v; a.pose = Math.sin(t * 0.7 + i * 1.7) > 0.83 ? CHEER : 0; a.nopoles = false; break; }
        case 'curb': { const act = parade.on && a.t < 600 - tail + 6 && a.t > 600 - parade.head - 26; a.show = act || soon ? true : (i * 0.618) % 1 < busy * 0.3; a.pose = act && Math.sin(t * 1.3 + i * 2.1) > -0.1 ? CHEER : IDLE; a.act = act; break; }
        case 'band': a.show = music; a.pose = IDLE; break;
        case 'aud': a.show = music && keep; a.pose = a.sit ? SIT : Math.sin(t * 0.9 + i * 1.3) > 0.45 ? CHEER : IDLE; a.y = a.y0 ??= a.y; if (!a.sit && a.pose === CHEER) a.y = a.y0 + Math.abs(Math.sin(t * 5.2 + i)) * 0.09; break;
        case 'drum': a.show = fire; a.pose = SIT; break;
        case 'dance': a.show = fire; a.pose = Math.sin(t * 2.3 + i) > 0 ? CHEER : 0; a.v = 1; { const w = Math.atan2(a.x - FIRE.x, a.z - FIRE.z) + dt * 0.12; a.x = FIRE.x + Math.sin(w) * 8.4; a.z = FIRE.z + Math.cos(w) * 8.4; a.yaw = w + 1.57; } break;
        case 'camp': a.show = hr > 6.5 && hr < 23.5 && keep; a.pose = a.sit ? SIT : IDLE; break;
        case 'stroll': { a.show = keep && !(parade.on && !a.inPark); if (!a.show) break; a.u += a.v * a.dir * dt; const Lm = a.inPark ? 150 : 420; if (a.u > Lm || a.u < 0) { a.dir *= -1; a.u = clamp(a.u, 0, Lm); } if (a.inPark) { const j = clamp(Math.round(20 + a.u / 6.4), 1, park.length - 2), k = (20 + a.u / 6.4) - Math.floor(20 + a.u / 6.4), p0 = park[Math.min(park.length - 2, Math.floor(20 + a.u / 6.4))], p1 = park[Math.min(park.length - 1, Math.floor(20 + a.u / 6.4) + 1)], dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz) || 1; a.x = lerp(p0.x, p1.x, k) - dz / l * a.r; a.z = lerp(p0.z, p1.z, k) + dx / l * a.r; a.yaw = Math.atan2(dx * a.dir, dz * a.dir); } else { const p = at(-90 + a.u, a.r); a.x = p.x; a.z = p.z; a.yaw = Math.atan2(p.tx * a.dir, p.tz * a.dir); } a.y = gy(a.x, a.z); a.pose = 0; break; }
        default: a.show = keep;
      }
    }
    for (const b of parade.floats) { const l = b.veh ? west : route, u = parade.head - b.off; b.m.visible = parade.on && u > 0 && u < (b.veh ? WL : UL) - 1; if (b.m.visible) { const p = along(l, u); b.m.position.set(p.x, gy(p.x, p.z) + 0.02, p.z); b.m.rotation.y = p.yaw; } }
    if (parade.on && (sq -= dt) < 0) { sq = 0.09; const a = agents[Math.floor(Math.random() * agents.length)]; if (a.kind === 'curb' && a.act && a.soaker && a.show) { const u = 600 - a.t, p = along(route, clamp(u + (Math.random() - 0.5) * 3, 0, UL)); if (u < parade.head - 24) squirt(a.x + Math.sin(a.yaw) * 0.5, a.y + 1.35, a.z + Math.cos(a.yaw) * 0.5, p.x, a.y + 1.2, p.z, 8); } }
    { const w = fest.water; let any = false; for (let i = 0; i < w.NP; i++) if (w.l[i] > 0) { any = true; const k = i * 3; w.l[i] -= dt; w.v[k + 1] -= 9.8 * dt; w.p[k] += w.v[k] * dt; w.p[k + 1] += w.v[k + 1] * dt; w.p[k + 2] += w.v[k + 2] * dt; if (w.l[i] <= 0) w.p[k + 1] = -9999; } if (any) w.g.attributes.position.needsUpdate = true; }
    fest.flames.visible = fire; if (fire) fest.flames.children.forEach((o, i) => { const s = 0.85 + Math.sin(t * 7 + i * 1.9) * 0.16; o.scale.set(s, 0.85 + Math.sin(t * 9 + i * 2.7) * 0.22, 1); });
    eye.copy(env.camera.position); crowd?.draw(dt, agents, eye, t, night, fire ? FIRE : null);
    const ds = Math.hypot(eye.x - ST.x, eye.z - ST.z), df = Math.hypot(eye.x - FIRE.x, eye.z - FIRE.z); let near = 0; for (const a of agents) if (a.show && a.d2 < 900) near++;
    env.audio?.fest?.(music ? clamp(1.1 - ds / 170, 0.05, 1) : 0, clamp(near / 45, 0, 1) * (parade.on ? 1.25 : 0.8), fire ? clamp(1.1 - df / 120, 0, 1) : 0);
  }
  function start(head) { if (parade.on) return; parade.on = true; parade.done = false; parade.head = head; }

  /* places to stand, for the menus */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function spot(a, out, side = 0, back = 5, hgt = 2.2) {     // stand `out` metres in front of something, camera behind you looking at it
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), rx = fz, rz = -fx, x = a.x + fx * out + rx * side, z = a.z + fz * out + rz * side, y = gy(x, z), ex = x + fx * back + rx * 1.6, ez = z + fz * back + rz * 1.6, ty = a.y;
    return { stand: { x, z, y, yaw: Math.atan2(a.x - x, a.z - z) }, view: { eye3: V3(ex, gy(ex, ez) + hgt, ez), at3: V3((x + a.x) / 2, ty + 1.7, (z + a.z) / 2), eye1: V3(x, y + 1.62, z), at1: V3(a.x, ty + 2, a.z) } };
  }
  const shopSpot = (n, o = 2.4) => spot(anchors[n], o, 0, 5.6, 2.3);
  const P = {
    hub: () => shopSpot('Mt. Rogers Outfitters'), outfit: () => shopSpot('Mt. Rogers Outfitters'), grocery: () => shopSpot('Damascus Grocery'), meal: () => shopSpot('Damascus Diner'), lodging: (l) => shopSpot(anchors[l] ? l : 'The Place Hostel', anchors[l] ? 4 : 4), bar: () => shopSpot('Appalachian Heritage Distillery'),
    stage: () => spot(anchors.stage, 13, 3, 9, 3.4), talent: () => { const a = anchors.stage, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), x = a.x + fx * 3.1 + fz * 1.35, z = a.z + fz * 3.1 - fx * 1.35, y = a.y + 1.17; return { stand: { x, z, y, yaw: a.yaw }, view: { eye3: V3(x + fx * 7.5 + 2, y + 1.4, z + fz * 7.5 + 3), at3: V3(x, y + 1.2, z), eye1: V3(x, y + 1.62, z), at1: V3(x + fx * 14, y + 0.6, z + fz * 14) } }; },
    vendors: () => spot(anchors.atc, 2.6, 0, 6, 2.6), repair: () => spot(anchors.repair, 2.6, 0, 6, 2.6), food: () => spot(anchors.food, 3.4, -2.6, 6, 2.6), arch: () => spot(anchors.arch, 5, 0, 6, 2), caboose: () => { const a = { ...anchors.caboose, yaw: anchors.caboose.yaw + Math.PI / 2 }; return spot(a, 6, -4, 7, 2.6); },
    fire: () => { const s = spot({ ...anchors.fire, yaw: 0.42 }, 4.3, 0, 6.6, 2.8); return s; },
    curb: () => { const t = 58, a = at(t, KERB_S + 0.75), m = at(t + 6, MID), y = gy(a.x, a.z), f = facing(t, KERB_S), e = at(t - 3.6, 0.35); return { stand: { x: a.x, z: a.z, y, yaw: f.yaw + 0.35 }, view: { eye3: V3(e.x, y + 2.25, e.z), at3: V3(m.x, y + 1.1, m.z), eye1: V3(a.x, y + 1.62, a.z), at1: V3(m.x, y + 1.2, m.z) } }; }
  };
  const live = {
    parade, agents, anchors, route, get crowd() { return crowd; }, get fest() { return fest; }, roots: [permanent], squirt, start, gy, at, path: null, base,
    place(k, l) { const s = P[k]?.(l); if (s) { live.stand = s.stand; live.view = s.view; } return s; }, focus(k, l) { live.place(P[k] ? k : 'hub', l); }, tick() {}, stand: null, view: null,
    // one splash across the street at whoever is passing; true if somebody was there to soak
    splash() { const s = live.stand; let best = null, bd = 90; for (const a of agents) if (a.kind === 'march' && a.show) { const d = (a.x - s.x) ** 2 + (a.z - s.z) ** 2; if (d < bd) { bd = d; best = a; } } const tx = best ? best.x : s.x + Math.sin(s.yaw) * 6, tz = best ? best.z : s.z + Math.cos(s.yaw) * 6; squirt(s.x + Math.sin(s.yaw) * 0.4, s.y + 1.35, s.z + Math.cos(s.yaw) * 0.4, tx, s.y + 1.3, tz, 34, 0.9); if (best) best.pose = CHEER; return !!best; },
    // walk in the parade: you join the front of this year's class, mid-street
    join() { if (!parade.on || parade.head - parade.slot > UL - 150) { parade.on = false; start(uOf(150)); } const from = Math.max(6, parade.head - parade.slot), pts = []; for (let u = from; u < UL - 2; u += 3) { const p = along(route, u); pts.push({ x: p.x, z: p.z, y: gy(p.x, p.z) }); } parade.joined = true; return pts; },
    finish() { crowd?.finish(); }, tickNow: tick, inside: (x, z) => outside(x, z) <= 0
  };
  live.place('hub'); c.ticks.push(tick); town.live = live;
  c.cleanup.push(() => { for (const o of root.children.filter((x) => x.userData.keep)) o.removeFromParent(); crowd?.dispose(); env?.audio?.fest?.(0, 0, 0); if (town.live === live) town.live = null; });
}
