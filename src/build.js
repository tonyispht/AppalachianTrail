// The building kit: everything the towns, shelters and vehicles are made of. A Kit collects pieces into a few buckets (one mesh per material),
// so a whole building costs a handful of draw calls. Brick, stone, boards, shingles and props are photoscans (Poly Haven, CC0; tools/foundry/town_tex.py
// and props.mjs), neutral in colour so the vertex colour tints them. Windows are one flat pane whose shader draws the room behind the glass.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { atmo, ATM } from './sky.js';
import { rng, file, clamp, smooth } from './util.js';
import PROPS from '../data/props.json';

const lerp = (a, b, t) => a + (b - a) * t, M2 = new THREE.Matrix4();
export const WHEEL_KINDS = ['sedan', 'wagon', 'pickup', 'van'];
const TILE = { brick: 1.3, stone: 1.9, siding: 2.1, plank: 1.7, roof: 2.3, rib: 1.9, conc: 2.6 };      // metres one repeat of each photo covers
/* ---------- textures ---------- */
export const TEX = {};
export function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, rng(w * 7 + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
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
export const signMap = () => signTex;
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
  constructor(seed = 1) { this.b = {}; this.frame = new THREE.Matrix4(); this.R = rng(seed); this.shade = null; }
  at(x, y, z, yaw) { this.frame.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), ONE); return this; }
  add(k, g, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), ONE).premultiply(this.frame); return this.addM(k, g, color, M); }
  // raw: the colour attribute already holds data (window panes)
  addM(k, g, color, mat, raw = false) {
    if (g.index) g = g.toNonIndexed(); g.applyMatrix4(mat);
    if (raw) { (this.b[k] ||= []).push(g); return this; }
    const n = g.attributes.position.count, c = new Float32Array(n * 3); C.set(color); const P = g.attributes.position; if (this.shade) this.inv = (this.inv || new THREE.Matrix4()).copy(this.frame).invert(); for (let i = 0; i < n; i++) { const q = this.shade ? this.shade(V.fromBufferAttribute(P, i).applyMatrix4(this.inv)) : 1; c[i * 3] = C.r * q; c[i * 3 + 1] = C.g * q; c[i * 3 + 2] = C.b * q; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
    (this.b[k] ||= []).push(g); return this;
  }
  // a box whose texture runs at real size (tile = metres a repeat covers)
  box(k, color, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, tile = 2) {
    tile = TILE[k] || tile;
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
    const T2 = 2 / (TILE[k] || 2), T3 = 2 / (TILE[wall] || 2);
    const a = w / 2 + over, b = d / 2 + over, y0 = -over * rise / (d / 2), sl = Math.hypot(b, rise - y0), p = [], uv = [];
    const quad = (A, B, C2, D2, u, v) => { p.push(...A, ...B, ...C2, ...A, ...C2, ...D2); u *= T2; v *= T2; uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v); };
    for (const l of [0, 0.14]) { const f = l ? 1 : -1; if (f > 0) { quad([-a, y0 + l, b], [a, y0 + l, b], [a, rise + l, 0], [-a, rise + l, 0], w / 2, sl / 2); quad([a, y0 + l, -b], [-a, y0 + l, -b], [-a, rise + l, 0], [a, rise + l, 0], w / 2, sl / 2); } else { quad([a, y0, b], [-a, y0, b], [-a, rise, 0], [a, rise, 0], w / 2, sl / 2); quad([-a, y0, -b], [a, y0, -b], [a, rise, 0], [-a, rise, 0], w / 2, sl / 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.add(k, g, color, x, y, z);
    if (wall) { const t = new THREE.BufferGeometry(), e = w / 2, f = d / 2; t.setAttribute('position', new THREE.Float32BufferAttribute([e, 0, f, e, 0, -f, e, rise, 0, -e, 0, -f, -e, 0, f, -e, rise, 0], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, d / 2, 0, d / 4, rise / 2, 0, 0, d / 2, 0, d / 4, rise / 2].map((q) => q * T3), 2)); t.computeVertexNormals(); this.add(wall, t, wallCol, x, y, z); }
    return this;
  }
  // one piece of wood: grain along its length (local x), its own strip of the board texture and its own tint
  board(color, len, w, t, mat) {
    const R = this.R, g = new THREE.BoxGeometry(len, t, w), u = g.attributes.uv, P = g.attributes.position, s = Math.floor(R() * 4), o = R() * 4, f = R() < 0.5 ? 1 : -1, end = 0.06;
    for (let i = 0; i < 24; i++) { const a = P.getX(i) / 1.7 + o, across = i >= 8 && i < 16 ? P.getZ(i) / w : P.getY(i) / t * 0.35; if (i < 8) u.setXY(i, (s + 0.5 + across * 0.3) / 4, o + P.getY(i) * end); else u.setXY(i, (s + 0.5 + f * across * 0.94) / 4, a); }
    return this.addM('wood', g, new THREE.Color(color).multiplyScalar(0.8 + R() * 0.36).offsetHSL((R() - 0.5) * 0.012, (R() - 0.5) * 0.06, 0), mat);
  }
  // a hewn log: slightly crooked, never quite round, with pale sawn ends (length along local y, like a cylinder)
  log(color, len, r, mat, seg = 9) {
    const R = this.R, n = len > 1.6 ? 5 : 2, g = new THREE.CylinderGeometry(r, r, len, seg, n), P = g.attributes.position, u = g.attributes.uv, side = (seg + 1) * (n + 1), s = Math.floor(R() * 4), o = R() * 4, ph = R() * 9, bend = (R() - 0.5) * 0.02 * Math.min(1, len / 4), tap = 1 - R() * 0.12;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i), v = y / len + 0.5, a = Math.atan2(P.getZ(i), P.getX(i)), k = (1 + 0.055 * Math.sin(a * 3 + ph) + 0.035 * Math.sin(a * 5 + v * 7 + ph * 2)) * lerp(1, tap, v), b = Math.sin(v * Math.PI) * bend * len;
      P.setXYZ(i, P.getX(i) * k + b, y, P.getZ(i) * k); if (i < side) { const q = u.getX(i) * 2; u.setXY(i, (s + 0.03 + 0.94 * (q > 1 ? 2 - q : q)) / 4, y / 1.7 + o); } else u.setXY(i, (s + 0.5) / 4, o + (u.getX(i) - 0.5) * 0.05);
    }
    g.computeVertexNormals(); const base = new THREE.Color(color).multiplyScalar(0.8 + R() * 0.36); this.addM('wood', g, base, mat); return this;
  }
  // a window or shop pane, w x h, facing +z before the turn. store: shelves of goods inside instead of a room
  pane(x, y, z, w, h, ry = 0, store = false, seed = null) {
    const g = new THREE.PlaneGeometry(w, h), c = new Float32Array(12), v = seed ?? this.R(), d = store ? 0.5 + v * 0.499 : v * 0.499; for (let i = 0; i < 4; i++) { c[i * 3] = w / 8; c[i * 3 + 1] = h / 8; c[i * 3 + 2] = d; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0, 'YXZ')), ONE).premultiply(this.frame); return this.addM('pane', g, 0, M, true);
  }
  // a photoscanned prop standing on y
  prop(name, x, y, z, ry = 0, scale = 1, lod = 0, rx = 0, rz = 0, tint = 0xffffff) { const g = propGeo(name, lod, scale); return g ? this.add('prop', g, tint, x, y, z, ry, rx, rz) : this; }
  // a surface lofted through rings of points: f(u, v) -> [x, y, z], u along, v around (closed)
  loft(k, color, nu, nv, f, mat = null, closed = true) {
    const p = [], uv = [], ix = [], W = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, closed && j === nv ? 0 : j / nv)); uv.push(j / nv, i / nu); if (i && j) { const a = (i - 1) * W + j - 1; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    if (closed) { const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * W, b = a + nv; V.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, V.x, V.y, V.z); N.setXYZ(b, V.x, V.y, V.z); } }
    M.copy(this.frame); if (mat) M.multiply(mat); return this.addM(k, g, color, M);
  }
  build(mats, group, shadow = true) { for (const [k, l] of Object.entries(this.b)) { const m = new THREE.Mesh(mergeGeometries(l), mats[k]); m.castShadow = shadow && !/sign|bulb|pane|carve/.test(k); m.receiveShadow = true; m.name = 'dam-' + k; group.add(m); for (const g of l) g.dispose(); } this.b = {}; return group; }
}

/* ---------- photo materials and props ---------- */
let bin = null; const PHOTO = {}; export const photo = (n) => PHOTO[n] || null;
export async function loadTown(quality) {
  const hi = quality === 'high' || quality === 'ultra', s = hi ? 1024 : 512, names = ['tbrick', 'tstone', 'tside', 'tboard', 'troof', 'trib', 'tconc', 'twood', 'tpebble', 'props'];
  const get = async (n) => { const im = new Image(); im.src = file('assets/gen/' + n + '.webp'); await im.decode(); return im; };
  await Promise.all([fetch(file('assets/gen/props.bin')).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { bin = b; }), ...names.map(async (n) => {
    const z = n === 'props' ? s * 2 : s; try { const [c, m] = await Promise.all([get(`${n}-${z}-c`), get(`${n}-${z}-n`)]); PHOTO[n] = [c, m].map((im, i) => { const t = new THREE.Texture(im); if (!i) t.colorSpace = THREE.SRGBColorSpace; if (n !== 'props') t.wrapS = t.wrapT = THREE.RepeatWrapping; else t.flipY = false; t.anisotropy = hi ? 8 : 4; t.needsUpdate = true; return t; }); } catch { /* the painted set stays */ }
  })]);
}
function propGeo(name, lod, scale) {
  if (!bin) return null; const s = PROPS.items[name], l = s.lods[lod], P = new Int16Array(bin, l.p, l.v * 4), N = new Int8Array(bin, l.n, l.v * 4), U = new Uint16Array(bin, l.u, l.v * 2), I = new Uint16Array(bin, l.x, l.i), p = new Float32Array(l.v * 3), n = new Float32Array(l.v * 3), u = new Float32Array(l.v * 2), k = s.size * scale / 32767;
  for (let i = 0; i < l.v; i++) { for (let a = 0; a < 3; a++) { p[i * 3 + a] = P[i * 4 + a] * k; n[i * 3 + a] = N[i * 4 + a] / 127; } u[i * 2] = U[i * 2] / 65535; u[i * 2 + 1] = U[i * 2 + 1] / 65535; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// what glossy things see: the sky above, dark woods along the horizon
const MIRROR = `vec3 mirrorOf(vec3 R){ vec3 s = skyBase(vec3(R.x, abs(R.y)+0.03, R.z)); float tree = 0.09 + 0.05*cs_n(R.xz/max(0.25,abs(R.y)+0.2)*6.0); return mix(vec3(0.03,0.04,0.025)*(0.25+0.75*(1.0-uNight)), s*0.85, smoothstep(tree-0.05, tree+0.06, R.y)); }`;
const gloss = (f0, k) => (sh) => { sh.fragmentShader = MIRROR + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 gn = normalize((vec4(normal,0.0)*viewMatrix).xyz), gv = normalize(vW - cameraPosition); if (dot(gn,gv) > 0.0) gn = -gn; float F = ${f0.toFixed(2)} + ${(1 - f0).toFixed(2)}*pow(1.0 - max(0.0, -dot(gn,gv)), 5.0); totalEmissiveRadiance += mirrorOf(reflect(gv, gn))*F*${k.toFixed(2)}; }`); };
// a room behind every window: walls, floor, ceiling lamp, furniture or shelves, curtains; lit after dark when somebody is in
function paneFx(sh) {
  sh.vertexShader = 'varying vec2 vPu; varying vec3 vPd; varying vec3 vPn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPu = uv; vPd = color; vPn = mat3(modelMatrix)*normal;').replace('#include <color_vertex>', 'vColor = vec3(1.0);');
  sh.fragmentShader = `varying vec2 vPu; varying vec3 vPd; varying vec3 vPn; ${MIRROR}
  vec3 roomOf(vec2 uvp, vec2 sz, float seed, bool store, vec3 rd, out float lamp){
    float day = 1.0 - uNight, H = 2.7, W = store ? 4.2 : max(1.6, sz.x*0.5 + 1.1), D = store ? 5.0 : 3.2, sill = store ? 0.75 : 0.95;
    vec3 ro = vec3((uvp.x-0.5)*sz.x + (store ? 0.0 : (fract(seed*37.0)-0.5)*0.9), uvp.y*sz.y + sill, 0.0); rd.z = max(rd.z, 0.02);
    float tx = ((rd.x > 0.0 ? W : -W) - ro.x)/(abs(rd.x) < 1e-3 ? 1e-3*sign(rd.x+1e-6) : rd.x), ty = ((rd.y > 0.0 ? H : 0.0) - ro.y)/(abs(rd.y) < 1e-3 ? 1e-3*sign(rd.y+1e-6) : rd.y), tz = D/rd.z, t = min(tz, min(tx, ty)); vec3 p = ro + rd*t;
    vec3 wall = mix(vec3(0.62,0.5,0.36), vec3(0.42,0.5,0.52), fract(seed*13.7)), c = wall;
    if (t == ty) c = rd.y > 0.0 ? vec3(0.72,0.69,0.62) : vec3(0.26,0.15,0.08)*(0.8 + 0.4*step(0.5, fract(p.x*4.0)));
    else { vec2 q = t == tz ? p.xy : p.zy; float h1 = fract(sin(dot(floor(q*vec2(store ? 5.5 : 1.1, store ? 2.6 : 0.9) + seed*50.0), vec2(12.98,78.23)))*43758.5);
      if (store) { float row = floor(q.y*2.4), fy = fract(q.y*2.4), cx = q.x*(6.0 + 5.0*fract(row*0.37 + seed)), id = fract(sin(dot(vec2(floor(cx), row + seed*50.0), vec2(12.98,78.23)))*43758.5), grp = fract(sin(dot(vec2(floor(cx/5.0), row + seed*50.0), vec2(39.3,11.1)))*24634.6), top = 0.45 + 0.42*grp; vec3 goods = mix(vec3(0.5,0.45,0.36), 0.32 + 0.2*cos(6.28*(grp + vec3(0.0,0.1,0.25))), 0.75)*(0.7 + 0.45*id); float it = step(fy, top)*step(0.08, fract(cx))*step(0.07, fy); float far = smoothstep(0.25, 0.8, fwidth(cx)); c = q.y < 2.08 ? mix(mix(vec3(0.1,0.07,0.045), goods, it), vec3(0.21,0.185,0.15)*(0.75 + 0.5*grp), far) : wall; c = mix(c, vec3(0.34,0.24,0.14), step(fy, 0.07)*step(q.y, 2.2)); }
      else { vec2 f = fract(q*vec2(1.1,0.9) + seed*50.0); if (h1 > 0.45 && q.y > 1.1 && q.y < 2.2) c = mix(c, 0.3 + 0.14*cos(6.28*(h1*3.0 + vec3(0.1,0.25,0.4))), step(0.2,f.x)*step(f.x,0.75)*step(0.3,f.y)*step(f.y,0.8)); if (q.y < 0.95 && h1 < 0.6) c = mix(vec3(0.17,0.1,0.06), vec3(0.32,0.2,0.16), h1); } }
    float on = store ? 1.0 : step(0.42, fract(seed*91.7)); vec3 lp = vec3(0.0, H - 0.5, D*0.5); float dl = length(p - lp); lamp = on;
    float bulb = store ? 0.0 : on*smoothstep(0.985, 0.995, dot(rd, normalize(lp - ro)));
    vec3 lit = c*(day*0.17*(1.0 - 0.45*p.z/D) + uNight*on*vec3(1.0,0.6,0.27)*(0.3 + 0.9/(1.0 + dl*dl*0.8))) + bulb*vec3(1.6,1.15,0.6)*(uNight + 0.12);
    if (!store && fract(seed*7.3) > 0.3) { float e = abs(uvp.x-0.5), k = 0.27 + 0.1*fract(seed*21.0) + 0.02*sin(uvp.y*5.0); if (e > k) { float fold = 0.72 + 0.28*sin(uvp.x*sz.x*60.0); vec3 cu = mix(vec3(0.8,0.76,0.66), vec3(0.55,0.32,0.26), fract(seed*5.1)); lit = cu*fold*(day*0.32 + uNight*on*vec3(0.75,0.45,0.2)); } }
    return lit;
  }
` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 gn = normalize(vPn), gv = normalize(vW - cameraPosition), gt = normalize(cross(vec3(0.0,1.0,0.0), gn)); float lamp, sd = vPd.b; bool store = sd >= 0.5; vec3 rd = vec3(dot(gv,gt), gv.y, -dot(gv,gn));
    vec3 room = rd.z > 0.0 ? roomOf(vPu, vPd.rg*8.0, store ? (sd-0.5)*2.0 : sd*2.0, store, rd, lamp) : vec3(0.02);
    float F = 0.05 + 0.95*pow(1.0 - clamp(rd.z,0.0,1.0), 5.0); vec3 wob = gn + 0.012*vec3(cs_n(vW.xy*3.0 + vW.zz) - 0.5, cs_n(vW.zy*3.0 + 9.0) - 0.5, 0.0); totalEmissiveRadiance += room*(1.0-F) + mirrorOf(reflect(gv, normalize(wob)))*(F*0.9 + 0.05*(1.0-uNight)); diffuseColor.rgb = vec3(0.015); }`);
}
// a lantern inside: the cloth glows in its own colour
const tentFx = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb*1.7*(0.55 + 0.45*abs(dot(normalize(normal), normalize(vViewPosition))));'); };
let MATS = null;
export function mats() {
  if (MATS) return MATS; if (!signTex) sign([' '], '#fff', '#fff');
  const s = (o, k = 'dam', fx) => atmo(new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide, ...o }), k, fx), one = { side: THREE.FrontSide };       // one shared key: three keeps a program per feature set, so the town compiles only a few
  const ph = (n, old, o = {}) => (PHOTO[n] ? s({ map: PHOTO[n][0], normalMap: PHOTO[n][1], normalScale: new THREE.Vector2(o.n || 1, o.n || 1), color: new THREE.Color(1.75, 1.75, 1.75), roughness: o.r || 0.9, metalness: o.m || 0 }) : s(old ? { map: old() } : {}));
  return (MATS = {
    brick: ph('tbrick', tex.brick), siding: ph('tside', tex.siding, { r: 0.8 }), plank: ph('tboard', tex.siding), stone: ph('tstone', tex.conc, { n: 1.3 }), roof: ph('troof', tex.roof), rib: ph('trib', tex.siding, { r: 0.5, m: 0.25 }), conc: ph('tconc', tex.conc), wood: ph('twood', null, { n: 1.2, r: 0.88 }),
    prop: PHOTO.props ? s({ map: PHOTO.props[0], normalMap: PHOTO.props[1], roughness: 0.75, color: new THREE.Color(1.25, 1.25, 1.25) }) : s({}),
    paint: s({ roughness: 0.75 }), cloth: s({ roughness: 0.95 }), metal: s({ roughness: 0.35, metalness: 0.35 }), glass: s({ roughness: 0.06, metalness: 0.05, emissive: 0xffc878, emissiveIntensity: 0 }),
    pane: atmo(new THREE.MeshStandardMaterial({ roughness: 0.08, color: 0x101418, vertexColors: true }), 'pane', paneFx), cglass: s({ roughness: 0.05, ...one }, 'cglass', gloss(0.06, 1)), cpaint: s({ roughness: 0.32, metalness: 0.15, ...one }, 'cpaint', gloss(0.05, 0.9)), chrome: s({ roughness: 0.2, metalness: 0.5 }, 'chrome', gloss(0.5, 0.8)),
    bulb: s({ emissive: 0xffd9a0, emissiveIntensity: 0.15, roughness: 0.4 }), sign: s({ map: signTex, roughness: 0.65 }), tent: s({ roughness: 0.7, emissive: 0xffc070, emissiveIntensity: 0 }, 'tent', tentFx),
    carve: s({ map: carveTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'carve')
  });
}
// names, dates and hearts knifed into the shelter walls (2 x 2 panels)
function carveTex() {
  return (TEX.carve ||= canvas(1024, 512, (g, w, h, R) => {
    const WORDS = ['GA → ME', 'NOBO 26', 'SOBO', 'J + K', 'Moss', 'Tin Man', '2026', 'AT 98', 'HYOH', 'Juniper', 'NO RAIN\nNO PAIN\nNO MAINE', 'Biscuit', 'R.T.', 'MICE LIVE\nHERE TOO', 'ME ← GA', '♥', 'Wrong Way', 'Hypno', 'A + D 04', 'K-9 Ada', '♥ L.M.', 'zero day', 'stay dry', '2,197 mi', 'thanks\ntrail angels', 'Katahdin\nor bust', 'B.H. 87', 'Class of 27'];
    g.lineCap = 'round'; for (let i = 0; i < 74; i++) { const s = 11 + R() * R() * 30; g.save(); g.translate(20 + R() * (w - 90), 16 + R() * (h - 40)); g.rotate((R() - 0.5) * 0.5); g.font = `${R() < 0.5 ? 'bold ' : ''}${s}px ${['Georgia, serif', 'Arial, sans-serif', '"Comic Sans MS", cursive'][Math.floor(R() * 3)]}`; const pen = R() < 0.28; WORDS[Math.floor(R() * WORDS.length)].split('\n').forEach((t, k) => { if (!pen) { g.fillStyle = 'rgba(225,205,170,.55)'; g.fillText(t, 1.2, k * s + 1.4); } g.fillStyle = pen ? ['rgba(25,30,60,.7)', 'rgba(20,20,20,.7)', 'rgba(120,25,20,.6)'][Math.floor(R() * 3)] : 'rgba(38,24,12,.8)'; g.fillText(t, 0, k * s); }); g.restore(); }
  }));
}

/* ---------- buildings ---------- */
export const DARK = 0x24262a, TRIM = 0xf0ece0;
// a main-street storefront. Local: facade on z = 0 facing +z, floor at y = 0
export function shop(K, o) {
  if (o.wall !== 'siding') o.col = new THREE.Color(o.col).lerp(new THREE.Color(0xc4b2a0), 0.34);
  let { awn = 0x2f5f3e } = o; const { w, d = 15, fl = 1, col, wall = 'brick', trim = TRIM, base = 0x2f3a34, sg, up = 0 } = o, h = fl === 2 ? 7.6 : 4.7;
  K.box(wall, col, w, h + 2, d, 0, h / 2 - 1, -d / 2); K.box('roof', 0x55565a, w - 0.6, 0.1, d - 0.6, 0, h + 0.02, -d / 2);
  for (const z of [0, -d]) K.box(wall, col, w, 0.8, 0.35, 0, h + 0.4, z - (z ? -0.17 : 0.17)); for (const x of [-1, 1]) K.box(wall, col, 0.35, 0.8, d, x * (w / 2 - 0.17), h + 0.4, -d / 2);
  K.box('paint', trim, w + 0.24, 0.26, 0.55, 0, h + 0.86, -0.02); K.box('paint', trim, w + 0.1, 0.16, 0.3, 0, h + 0.1, 0.06); for (let x = -w / 2 + 0.5; x < w / 2; x += 0.9) K.box('paint', trim, 0.2, 0.3, 0.25, x, h - 0.12, 0.1);   // cornice and brackets
  // shopfront: bulkhead, big panes, recessed door
  const gw = (w - 2.6) / 2; K.box('paint', base, w - 0.7, 3.35, 0.12, 0, 1.68, 0.02);
  for (const s of [-1, 1]) { const cx = s * (1.05 + gw / 2), n = Math.max(1, Math.round(gw / 1.9)); for (let i = 0; i < n; i++) { const pw = (gw - 0.25) / n, x = cx - (gw - 0.25) / 2 + pw * (i + 0.5); K.pane(x, 1.72, 0.1, pw - 0.12, 1.85, 0, true); K.pane(x, 2.95, 0.1, pw - 0.12, 0.42, 0, true, 0.5); K.box('paint', trim, pw - 0.05, 0.07, 0.12, x, 2.69, 0.1); } K.box('paint', trim, gw, 0.1, 0.22, cx, 0.74, 0.12); }
  K.box('paint', 0x1c1f22, 1.5, 2.75, 0.06, 0, 1.38, 0.08); doorway(K, 0, 0, 0.1, 1.08, 2.2, new THREE.Color(o.door || 0x7a2f28).multiplyScalar(0.6), true); K.box('conc', 0xa8a498, 1.7, 0.1, 0.5, 0, 0.05, 0.3);
  if (awn) { awn = new THREE.Color(awn).multiplyScalar(0.62); K.box('cloth', awn, w - 0.8, 0.07, 1.75, 0, 3.3, 0.86, 0, 0.36); for (let i = 0, n = Math.round((w - 0.8) / 0.6); i < n; i++) K.box('cloth', i % 2 ? 0xf3eee0 : awn, 0.6, 0.3, 0.04, -(w - 0.8) / 2 + 0.3 + i * 0.6, 2.86, 1.68); }
  if (sg != null) { const sw = Math.min(w - 1, 7.4); K.box('paint', DARK, sw + 0.16, sw / 6.02 + 0.16, 0.1, 0, fl === 2 ? 4.4 : 4.12, 0.1); K.sign(sg, sw, sw / 6.02, 0, fl === 2 ? 4.4 : 4.12, 0.17); }
  if (fl === 2) for (let i = 0, n = Math.max(2, Math.round(w / 2.7)); i < n; i++) win(K, -w / 2 + w / n * (i + 0.5), 6.0, 0.03, 0.95, 1.6, trim);
  if (o.brk) K.box('cloth', o.brk, 0.7, 1.7, 0.03, w / 2 - 0.7, 5.2, 0.6, Math.PI / 2);
}
export function win(K, x, y, z, w = 0.95, h = 1.5, trim = TRIM, ry = 0) {        // casing, sash with a meeting rail, sill; the room behind the glass is drawn by the pane shader
  const s = Math.sin(ry), c = Math.cos(ry), b = (col, ww, hh, dd, dx, dy, dz) => K.box('paint', col, ww, hh, dd, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, ry);
  for (const q of [-1, 1]) b(trim, 0.12, h + 0.24, 0.09, q * (w / 2 + 0.06), 0, 0.03); b(trim, w + 0.3, 0.15, 0.11, 0, h / 2 + 0.08, 0.04); b(trim, w + 0.4, 0.08, 0.2, 0, -h / 2 - 0.08, 0.08);
  b(trim, w, 0.05, 0.05, 0, 0, 0.025); b(trim, 0.03, h, 0.035, 0, 0, 0.02); for (const q of [-1, 1]) b(trim, 0.035, h, 0.04, q * (w / 2 - 0.017), 0, 0.02);
  K.pane(x + 0.012 * s, y, z + 0.012 * c, w, h, ry);
}
export function doorway(K, x, y, z, w = 0.95, h = 2.1, col = 0x7a2f28, glass = false, ry = 0, trim = TRIM) {
  const s = Math.sin(ry), c = Math.cos(ry), b = (k, cc, ww, hh, dd, dx, dy, dz) => K.box(k, cc, ww, hh, dd, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, ry), dk = new THREE.Color(col).multiplyScalar(0.72);
  for (const q of [-1, 1]) b('paint', trim, 0.13, h + 0.13, 0.1, q * (w / 2 + 0.065), h / 2 + 0.06, 0.03); b('paint', trim, w + 0.34, 0.15, 0.12, 0, h + 0.075, 0.04); b('paint', col, w, h, 0.06, 0, h / 2, 0.02);
  if (glass) { K.pane(x + 0.056 * s, y + h * 0.62, z + 0.056 * c, w - 0.3, h * 0.55, ry, true); for (const q of [-1, 1]) b('paint', col, 0.03, h * 0.55 + 0.04, 0.03, q * (w / 2 - 0.14), h * 0.62, 0.06); } else for (const q of [-1, 1]) { b('paint', dk, w * 0.34, h * 0.36, 0.02, q * w * 0.23, h * 0.68, 0.045); b('paint', dk, w * 0.34, h * 0.3, 0.02, q * w * 0.23, h * 0.24, 0.045); }
  b('metal', 0xc9ae62, 0.05, 0.13, 0.03, w / 2 - 0.09, 1.02, 0.06); K.cyl('metal', 0xd8c070, 0.03, 0.03, 0.05, x + (w / 2 - 0.09) * c + 0.09 * s, y + 1.0, z - (w / 2 - 0.09) * s + 0.09 * c, 8, Math.PI / 2, 0, ry);
}
// a frame house with a porch, the kind that line the east end of Laurel Avenue
export function house(K, o) {
  const { w, d = 9, fl = 2, col, roof = 0x5a5250, trim = TRIM, sg, door = 0x7a2f28 } = o, h = fl === 2 ? 5.8 : 3.3, z0 = -2.6;
  K.box('conc', 0xb8b2a4, w + 0.1, 1.6, d + 0.1, 0, -0.25, z0 - d / 2); K.box('siding', col, w, h, d, 0, 0.55 + h / 2, z0 - d / 2, 0, 0, 0, 2.6);
  if (o.cross) { K.gable('roof', roof, w, d, 2.6, 0, 0.55 + h, z0 - d / 2, 0.45, 'siding', col); }
  else { K.frame.multiply(M.makeTranslation(0, 0.55 + h, z0 - d / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); const f = K.frame.clone(); K.gable('roof', roof, d, w, 2.9, 0, 0, 0, 0.45, 'siding', col); K.frame.copy(f).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).multiply(M.makeTranslation(0, -(0.55 + h), -(z0 - d / 2))); }
  K.box('conc', 0x9a9284, w, 0.55, 2.5, 0, 0.1, z0 + 1.25); for (let i = 0; i < 11; i++) K.board(0x9a958c, w + 0.1, 0.225, 0.05, M2.makeTranslation(0, 0.445, z0 + 0.1 + i * 0.236).premultiply(K.frame));
  K.box('roof', roof, w + 0.5, 0.14, 3, 0, 3.42, z0 + 1.35, 0, 0.16); K.box('paint', trim, w, 0.22, 0.14, 0, 3.05, z0 + 2.4);
  const n = Math.max(3, Math.round(w / 2.6)); for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.1 + (w - 0.2) * i / n; K.box('paint', trim, 0.16, 2.55, 0.16, x, 1.75, z0 + 2.4); }
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.24) if (Math.abs(x) > 0.85) K.box('paint', trim, 0.05, 0.75, 0.05, x, 0.85, z0 + 2.4); for (const s of [-1, 1]) K.box('paint', trim, w / 2 - 0.85, 0.07, 0.1, s * (w / 4 + 0.42), 1.26, z0 + 2.4);
  for (let i = 0; i < 3; i++) K.box('conc', 0xb0aa9c, 1.7, 0.18, 0.4, 0, 0.36 - i * 0.17, z0 + 2.75 + i * 0.36);
  doorway(K, 0, 0.5, z0, 0.98, 2.08, door, false, 0, trim);
  for (const x of [-w / 3.1, w / 3.1]) { win(K, x, 1.85, z0, 1, 1.5, trim); if (fl === 2) win(K, x, 4.8, z0, 0.95, 1.35, trim); } if (fl === 2) win(K, 0, 4.8, z0, 0.8, 1.35, trim); if (!o.cross) win(K, 0, 0.55 + h + 1, z0, 0.7, 0.9, trim);
  for (const s of [-1, 1]) for (const z of [z0 - d * 0.3, z0 - d * 0.7]) { win(K, s * w / 2, 1.9, z, 0.95, 1.4, trim, s * Math.PI / 2); if (fl === 2) win(K, s * w / 2, 4.8, z, 0.9, 1.3, trim, s * Math.PI / 2); }
  K.box('brick', 0x9a5a48, 0.8, 3.6, 0.7, w * 0.28, 0.55 + h + 1.8, z0 - d * 0.62);
  if (o.lod !== 1) K.prop('rocker', -w / 2 + 1.4, 0.47, z0 + 1.1, 0.25, 1.15, 0, 0, 0, 0xffe6d0); K.prop('rocker', w / 2 - 1.4, 0.47, z0 + 1.1, -0.3, 1.15, o.lod || 0, 0, 0, 0xffe6d0); K.prop('planter', w / 2 - 2.6, 0.47, z0 + 0.4, 0, 0.9, 1);
  for (const s of [-1, 1]) K.cyl('paint', trim, 0.04, 0.04, h, s * (w / 2 - 0.06), 0.55 + h / 2, z0 + 0.06, 6); K.box('paint', trim, w + 0.6, 0.12, 0.12, 0, 0.5 + h, z0 + 0.36);   // downpipes and gutter
  if (sg != null) K.sign(sg, 4.4, 0.73, 0, 2.98, z0 + 2.52);
}

/* ---------- hikers' things ---------- */
const at4 = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
const sq = (a, p) => Math.sign(a) * Math.abs(a) ** p;
// a mummy bag lying along z, head toward -z, on a foam pad
export function sleepingBag(K, col, x, y, z, ry = 0) {
  col = new THREE.Color(col).multiplyScalar(0.8).offsetHSL(0, -0.15, 0).getHex();
  const R = K.R, m = at4(x, y, z, ry), dk = new THREE.Color(col).multiplyScalar(0.45), puff = 0.9 + R() * 0.25; const saved = K.frame.clone(); K.frame.multiply(m); K.bagAt = K.frame.clone();          // where you will lie
  K.box('cloth', R() < 0.5 ? 0xb9a12e : 0x5d6870, 0.52, 0.025, 1.84, 0, 0.012, 0); for (let i = 0; i < 12; i++) K.box('cloth', R() < 0.5 ? 0xa8922a : 0x55606a, 0.51, 0.012, 0.07, 0, 0.03, -0.85 + i * 0.154);
  const wid = (u) => (u < 0.1 ? 0.14 + u * 1.1 : u < 0.3 ? 0.25 + (u - 0.1) * 0.35 : 0.32 - (u - 0.3) * 0.17) ;
  K.loft('cloth', col, 40, 14, (u, v) => { const a = v * Math.PI * 2, b = 1 + 0.09 * Math.abs(Math.sin(u * 15 * Math.PI)) - 0.05, cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.94) / 0.06) ** 2)) * Math.sqrt(Math.min(1, 0.02 + u / 0.03)), w = wid(u) * b * (0.3 + 0.7 * cap), h = cap * (0.085 + 0.05 * Math.sin(Math.min(1, u * 1.15) * Math.PI) + (u > 0.88 ? 0.05 : 0)) * puff * b; return [sq(Math.cos(a), 0.8) * w + Math.sin(u * 5 + col) * 0.02, 0.04 + h + sq(Math.sin(a), 0.75) * h, -0.93 + u * 1.86]; });
  K.loft('cloth', dk, 4, 12, (u, v) => { const a = v * Math.PI * 2, r = 0.13 * (1 - u * 0.95); return [Math.cos(a) * r * 1.05, 0.15 + Math.sin(a) * r * 0.45 + u * 0.01, -0.845 - Math.sin(a) * 0.02 + u * 0.03]; }); K.box('cloth', 0x99a0a8, 0.3, 0.07, 0.17, 0, 0.11, -0.86, 0.1); K.frame.copy(saved);
}
// a loaded backpack standing (or hung) with its straps toward -z
export function backpack(K, col, x, y, z, ry = 0, rx = 0, rz = 0) {
  const R = K.R, saved = K.frame.clone(), dk = new THREE.Color(col).multiplyScalar(0.55), B = 0x24272b; K.frame.multiply(at4(x, y, z, ry, rx, rz));
  const ring = (w, d, a, p = 0.55) => [sq(Math.cos(a), p) * w, sq(Math.sin(a), p) * d];
  K.loft('cloth', col, 16, 18, (u, v) => { const a = v * Math.PI * 2, e = u < 0.08 ? 0.72 + u * 3.5 : u > 0.94 ? 1 - (u - 0.94) * 9 : 1, [px, pz] = ring((0.155 + 0.02 * Math.sin(u * 3)) * e, (0.1 + 0.035 * Math.sin(u * 2.6 + 0.3)) * e, a); return [px, u * 0.58, pz + 0.02 * Math.sin(u * 3)]; });
  K.loft('cloth', dk, 8, 18, (u, v) => { const a = v * Math.PI * 2, q = Math.sqrt(Math.max(0, 1 - u * u)), [px, pz] = ring(0.175 * (0.25 + 0.75 * q), 0.135 * (0.25 + 0.75 * q), a); return [px, 0.555 + u * 0.12 - (pz > 0 ? 0.03 * (1 - u) : 0), pz + 0.02]; });
  K.loft('cloth', dk, 8, 14, (u, v) => { const a = v * Math.PI * 2, e = Math.sin(0.35 + u * 2.4), [px, pz] = ring(0.115 * e, 0.045 * e, a); return [px, 0.07 + u * 0.36, 0.135 + pz]; });
  for (const s of [-1, 1]) { K.cyl('cloth', s > 0 ? 0x9fc4d8 : 0xd8dce0, 0.036, 0.036, 0.22, s * 0.185, 0.19, 0.03, 10); K.cyl('paint', 0x2f6fb0, 0.018, 0.02, 0.03, s * 0.185, 0.315, 0.03, 8); K.box('cloth', dk, 0.05, 0.16, 0.13, s * 0.178, 0.11, 0.03); K.box('cloth', B, 0.012, 0.5, 0.014, s * 0.1, 0.36, 0.158, 0, -0.06); }
  for (const s of [-1, 1]) K.loft('cloth', B, 12, 6, (u, v) => { const a = v * Math.PI * 2, w = 0.032 - 0.012 * u; return [s * (0.055 + 0.045 * Math.sin(u * 3)) + Math.cos(a) * w, 0.53 - u * 0.43 , -0.1 - Math.sin(u * Math.PI) * 0.1 + Math.sin(a) * 0.01]; });
  K.cyl('cloth', [0xd9a02e, 0x6f7f8a, 0x3f6a4a][Math.floor(R() * 3)], 0.075, 0.075, 0.46, 0, -0.07, 0.03, 14, 0, Math.PI / 2); for (const s of [-1, 1]) K.cyl('cloth', B, 0.078, 0.078, 0.02, s * 0.12, -0.07, 0.03, 14, 0, Math.PI / 2); K.frame.copy(saved);
}
export function foodBag(K, col, x, y, z, drop = 0.7) { K.cyl('cloth', 0xcfc7a8, 0.004, 0.004, drop, x, y - drop / 2, z, 4); K.cyl('metal', 0xb9bcc0, 0.11, 0.11, 0.012, x, y - drop * 0.55, z, 12); const top = y - drop; K.loft('cloth', col, 9, 10, (u, v) => { const a = v * Math.PI * 2, r = 0.115 * Math.sin(0.25 + u * 2.55) ** 0.7 * (1 + 0.08 * Math.sin(a * 3 + u * 4)); return [x + Math.cos(a) * r, top - u * 0.36, z + Math.sin(a) * r]; }); }
export function poles(K, x, y, z, ry = 0) { for (const s of [0, 1]) { const m = at4(x + s * 0.09, y + 0.6, z, ry, -0.2, s * 0.05 - 0.03); K.addM('metal', new THREE.CylinderGeometry(0.008, 0.006, 1.2, 6), 0x4a4d52, m.clone().premultiply(K.frame)); K.addM('cloth', new THREE.CylinderGeometry(0.017, 0.015, 0.14, 7), 0x8a6a42, m.clone().multiply(at4(0, 0.6, 0)).premultiply(K.frame)); } }
// the shed at the end of the path: board walls, a door with a moon in it, a tin roof and a vent pipe. Door faces +z.
export function privy(K) {
  const w = 1.3, d = 1.3, h = 2.15, n = 8, wood = 0x8f7a60; for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * w / n; K.board(wood, h + 0.12, w / n - 0.006, 0.028, at4(u, h / 2 + 0.12, -d / 2, 0, 0, Math.PI / 2).multiply(at4(0, 0, 0, 0, Math.PI / 2)).premultiply(K.frame)); for (const s of [-1, 1]) K.board(wood, h + 0.04, d / n - 0.006, 0.028, at4(s * w / 2, h / 2 + 0.12, u, 0, 0, Math.PI / 2).premultiply(K.frame)); if (Math.abs(u) > 0.38) K.board(wood, h + 0.1, w / n - 0.006, 0.028, at4(u, h / 2 + 0.12, d / 2, 0, 0, Math.PI / 2).multiply(at4(0, 0, 0, 0, Math.PI / 2)).premultiply(K.frame)); }
  for (let i = 0; i < 5; i++) K.board(0xa8906c, 1.95, 0.155, 0.03, at4(-0.32 + i * 0.16, 1.1, d / 2 + 0.03, 0, 0, Math.PI / 2).multiply(at4(0, 0, 0, 0, Math.PI / 2)).premultiply(K.frame)); for (const y of [0.45, 1.75]) K.board(0x8f7650, 0.78, 0.1, 0.025, at4(0, y, d / 2 + 0.06, 0, Math.PI / 2).premultiply(K.frame));
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.09, 0.9, 5.4, false); moon.absarc(0.05, 0, 0.075, 5.0, 1.3, true); K.add('paint', new THREE.ShapeGeometry(moon, 12), 0x0c0b0a, 0, 1.62, d / 2 + 0.047); K.box('metal', 0x3a3a3c, 0.03, 0.12, 0.03, 0.3, 1.08, d / 2 + 0.07);
  K.box('rib', 0x8a8f8c, w + 0.5, 0.03, d + 0.6, 0, h + 0.28, 0.06, 0, 0.14); K.cyl('paint', 0x2b2b2b, 0.05, 0.05, 1.5, w / 2 + 0.08, 2.0, -d / 2 + 0.15, 8); K.box('stone', 0x8a8780, 1, 0.14, 0.45, 0, 0.05, d / 2 + 0.3);
}

/* ---------- vehicles ---------- */
// One skin is lofted from nose to tail: a side section (sill, door, waist, roof edge, centre) swept along the profile of the car, wheel arches cut into the
// sill line, and the glass picked out of the same skin so it always fits. Local: nose toward +z, wheels on y = 0.
export const CAR = [0x8c2f2f, 0x2d4f8a, 0xd8d8d2, 0x26282c, 0x5f7a66, 0xb59a3c, 0x9aa0a6, 0x4a6a4a];
const KINDS = {
  sedan: { W: 1.8, roof: 1.43, sill: 0.24, ax: [1.38, -1.36], wr: 0.33, top: [[2.32, 0.62], [2.27, 0.79], [1.9, 0.88], [1.12, 0.97], [0.3, 1.39], [-0.15, 1.43], [-0.85, 1.4], [-1.55, 1.06], [-2.1, 1.02], [-2.3, 0.9], [-2.36, 0.62]], belt: [0.9, 0.99], glass: [1.12, 0.3, -0.85, -1.55], pillars: [-0.2, -1.1] },
  wagon: { W: 1.86, roof: 1.66, sill: 0.32, ax: [1.4, -1.38], wr: 0.36, top: [[2.3, 0.74], [2.25, 0.94], [1.9, 1.01], [1.18, 1.08], [0.48, 1.6], [0.1, 1.66], [-1.6, 1.62], [-2.12, 1.12], [-2.28, 1.0], [-2.34, 0.68]], belt: [1.02, 1.1], glass: [1.18, 0.48, -1.68, -2.12], pillars: [-0.05, -1.0], rack: true },
  pickup: { W: 1.96, roof: 1.83, sill: 0.42, ax: [1.75, -1.68], wr: 0.4, top: [[2.78, 0.84], [2.74, 1.1], [2.4, 1.17], [1.5, 1.2], [0.9, 1.76], [0.5, 1.83], [-0.35, 1.8], [-0.52, 1.22], [-0.6, 1.12], [-2.66, 1.12], [-2.74, 1.1], [-2.8, 0.7]], belt: [1.14, 1.16], glass: [1.5, 0.9, -0.36, -0.5], pillars: [0.12], bed: [-0.68, -2.68] },
  van: { W: 2.0, roof: 2.12, sill: 0.36, ax: [1.62, -1.55], wr: 0.36, top: [[2.62, 0.76], [2.58, 1.06], [2.3, 1.16], [1.86, 1.24], [1.1, 2.04], [0.7, 2.12], [-2.3, 2.1], [-2.52, 1.9], [-2.58, 1.2], [-2.6, 0.7]], belt: [1.2, 1.22], glass: [1.86, 1.1, -2.6, -2.6], pillars: [0.55, -0.6, -1.7], rack: true }
};
const evalP = (P, z) => { let i = 1; while (i < P.length - 1 && P[i][0] > z) i++; const [z0, y0] = P[i - 1], [z1, y1] = P[i]; return lerp(y0, y1, clamp((z - z0) / (z1 - z0), 0, 1)); };
function carBody(K, kind, col, lod, open) {      // open: 1 or -1 = the front side window on that side (+x or -x) is rolled down
  const T = KINDS[kind], nose = T.top[0][0], tail = T.top[T.top.length - 1][0], cut = new Set(T.top.map((p) => p[0])); for (const p of T.pillars) { cut.add(p + 0.05); cut.add(p - 0.05); }
  for (const a of T.ax) for (let i = 0, n = lod ? 4 : 9; i <= n; i++) cut.add(+(a + Math.cos(i / n * Math.PI) * (T.wr + 0.075)).toFixed(3)); if (!lod) for (let z = nose; z > tail; z -= 0.17) cut.add(+z.toFixed(3));
  let Z = [...cut].filter((z) => z <= nose && z >= tail).sort((a, b) => b - a); Z = Z.filter((z, i) => !i || Z[i - 1] - z > 0.012);
  const beltAt = (z) => lerp(T.belt[0], T.belt[1], clamp((nose - z) / (nose - tail), 0, 1)), sec = (z) => {
    const s = (z - (nose + tail) / 2) / ((nose - tail) / 2), W = T.W / 2 * (1 - 0.13 * Math.abs(s) ** (s > 0 ? 5 : 8) - 0.03 * s * s), top = evalP(T.top, z), b = Math.min(beltAt(z), top - 0.05), g = clamp((top - b) / (T.roof - beltAt(z)), 0, 1), lift = smooth(0.86, 1, Math.abs(s)) * 0.12;
    let y0 = T.sill + lift; for (const a of T.ax) { const d = Math.abs(z - a), r = T.wr + 0.07; if (d < r) y0 = Math.max(y0, T.wr + Math.sqrt(r * r - d * d)); }
    const Y = (y) => Math.max(y, y0 + 0.01), rw = lerp(W * 0.93, W * 0.76, g);
    return [[W * 0.955, y0], [W * 0.99, Y(T.sill + 0.17)], [W, Y(lerp(T.sill, b, 0.55))], [W * 0.985, Y(b - 0.07)], [W * 0.95, Y(b)], [lerp(W * 0.93, rw, 0.92), lerp(b + 0.012, top - 0.07 * g - 0.01, 1)], [rw * 0.86, top - 0.008], [rw * 0.45, top + 0.018], [0, top + 0.026]];
  };
  const S = Z.map(sec), nv = 9, p = [], ix = []; S.forEach((r, i) => { for (const s of [1, -1]) for (const [x, y] of r) p.push(x * s, y, Z[i]); });
  const inG = (za, zb) => { const [w0, w1, r0, r1] = T.glass, m = (za + zb) / 2; return m < w0 && m > w1 ? 1 : m < r0 && m > r1 ? 2 : m <= w1 && m >= r0 ? 3 : 0; }, faces = { p: [], g: [] };
  for (let i = 0; i < S.length - 1; i++) for (const s of [0, 1]) for (let j = 0; j < nv - 1; j++) {
    const a = (i * 2 + s) * nv + j, b = a + 2 * nv, z = inG(Z[i], Z[i + 1]), mid = (Z[i] + Z[i + 1]) / 2, pil = T.pillars.some((q) => Math.abs(mid - q) < 0.05); let k = 'p';
    if (j === 4 && !pil && (z === 3 || (z === 1 && mid < T.glass[0] - 0.16) || (z === 2 && kind !== 'van' && mid > T.glass[3] + 0.12)) && !(kind === 'van' && mid < 0.5 && mid > -1.7 && lod)) k = 'g'; if (j >= 5 && (z === 1 || z === 2)) k = 'g';
    if (open && k === 'g' && j === 4 && (s ? -1 : 1) === open && mid > T.pillars[0]) continue;
    faces[k].push(...(s ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]));
  }
  for (const [e, f] of [[0, 1], [S.length - 1, 0]]) for (const s of [0, 1]) for (let j = 1; j < nv - 1; j++) { const o = (e * 2 + s) * nv; faces.p.push(...((s ^ f) ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1])); }   // close nose and tail
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex([...faces.p, ...faces.g]); g.computeVertexNormals();
  for (const [f, b, c] of [['p', 'cpaint', col], ['g', 'cglass', 0x0b1013]]) { const q = g.clone(); q.setIndex(faces[f]); K.addM(b, q, b === 'cpaint' ? new THREE.Color(c).multiplyScalar(0.72) : c, K.frame); }
  return { T, sec, nose, tail };
}
function wheel(K, x, z, r, lod) {
  const s = Math.sign(x), n = lod ? 12 : 26, w = 0.2, prof = [[r * 0.62, -w / 2], [r * 0.9, -w / 2 - 0.01], [r, -w / 2 + 0.03], [r, w / 2 - 0.03], [r * 0.9, w / 2 + 0.01], [r * 0.62, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
  K.add('paint', new THREE.LatheGeometry(prof, n), 0x141517, x, r, z, 0, 0, Math.PI / 2); K.cyl('chrome', 0x5d6166, r * 0.63, r * 0.63, 0.05, x + s * 0.045, r, z, n, 0, Math.PI / 2); K.cyl('chrome', 0xc4c8cc, r * 0.17, r * 0.2, 0.05, x + s * 0.085, r, z, lod ? 6 : 12, 0, Math.PI / 2);
  if (!lod) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; K.box('chrome', 0xc4c8cc, 0.03, r * 0.48, 0.055, x + s * 0.082, r + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36, 0, a); } if (!lod) K.add('chrome', new THREE.TorusGeometry(r * 0.61, 0.012, 5, 26), 0xc4c8cc, x + s * 0.09, r, z, Math.PI / 2);
}
export function carAt(K, col, kind = 'sedan', lod = 0, open = 0) {
  if (kind === true) kind = 'pickup'; if (!kind) kind = 'sedan'; const { T, sec, nose, tail } = carBody(K, kind, col, lod, open), hw = T.W / 2, L = nose - tail;
  K.box('paint', 0x0b0c0d, T.W * 0.8, 0.42, L - 0.5, 0, T.sill + 0.24, (nose + tail) / 2); for (const z of T.ax) { K.box('paint', 0x08090a, T.W * 0.86, T.wr + 0.02, T.wr * 2.1, 0, T.wr + 0.12, z); for (const s of [-1, 1]) wheel(K, s * (hw - 0.115), z, T.wr, lod); }
  const at = (z, k) => { const S = sec(z); return S[k]; }, nb = T.top[1][1], tb = evalP(T.top, tail + 0.05), n = nose - 0.02, big = kind === 'van' || kind === 'pickup';
  K.box('paint', 0x101214, T.W * (big ? 0.62 : 0.5), big ? 0.24 : 0.13, 0.05, 0, nb - (big ? 0.22 : 0.13), n); K.box('paint', 0x15171a, T.W * 0.8, 0.14, 0.07, 0, T.sill + 0.22, n - 0.01); if (!lod) for (let i = 0; i < (big ? 4 : 2); i++) K.box('chrome', 0xb9bdc2, T.W * (big ? 0.6 : 0.48), 0.014, 0.06, 0, nb - (big ? 0.31 : 0.16) + i * 0.06, n + 0.004);
  for (const s of [-1, 1]) {
    K.box('chrome', 0xe9eef2, 0.34, 0.13, 0.2, s * (hw - 0.27), nb - 0.13, nose - 0.13, s * 0.36, -0.12); K.box('bulb', 0xfff6dc, 0.13, 0.08, 0.02, s * (hw - 0.29), nb - 0.13, nose - 0.02, s * 0.36, -0.12); K.box('paint', 0xe07a1a, 0.07, 0.09, 0.12, s * (hw - 0.09), nb - 0.14, nose - 0.24, s * 0.7);
    K.box('cglass', 0x9a1512, big ? 0.16 : 0.32, big ? 0.34 : 0.15, 0.12, s * (hw - (big ? 0.12 : 0.24)), big ? tb - 0.3 : tb - 0.16, tail + 0.05, s * -0.16);
    const mz = T.glass[0] - 0.34, my = lerp(T.belt[0], T.belt[1], 0.35) + 0.07; K.box('cpaint', col, 0.19, 0.14, 0.09, s * (hw + 0.1), my, mz, s * 0.12); K.box('cglass', 0x9fb0b8, 0.15, 0.1, 0.012, s * (hw + 0.1), my, mz - 0.05, s * 0.12);
    if (!lod) { for (const z of [T.glass[0] - 0.42, ...T.pillars.filter((q) => kind !== 'van' || q > 0), ...(kind === 'sedan' ? [-1.0] : [])]) { const pts = [0, 1, 2, 3, 4].map((k) => at(z, k)); for (let k = 0; k < 4; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], l = Math.hypot(x1 - x0, y1 - y0); if (l < 0.03) continue; K.box('paint', 0x0c0d0f, 0.008, l, 0.012, s * (x0 + x1) / 2 + s * 0.001, (y0 + y1) / 2, z, 0, 0, s * -Math.atan2(x1 - x0, y1 - y0)); } }
      for (const z of T.pillars.slice(0, 2)) K.box('chrome', new THREE.Color(col).multiplyScalar(0.9), 0.03, 0.03, 0.17, s * (hw + 0.004), at(z, 3)[1] - 0.06, z + 0.22); }
  }
  K.box('paint', 0xf2f2ea, 0.31, 0.15, 0.02, 0, big ? T.sill + 0.33 : tb - 0.3, tail - 0.012); K.box('paint', 0x15171a, T.W * 0.84, 0.15, 0.08, 0, T.sill + 0.2, tail + 0.01); if (big) K.box('chrome', 0xb9bdc2, T.W * 0.94, 0.15, 0.13, 0, T.sill + 0.16, tail - 0.04);
  if (T.rack) for (const s of [-1, 1]) K.box('metal', 0x2a2c30, 0.04, 0.04, kind === 'van' ? 2.8 : 1.6, s * hw * 0.62, T.roof + 0.07, kind === 'van' ? -0.7 : -0.6);
  if (T.bed) { const [a, b] = T.bed, y = evalP(T.top, -1.5); K.box('paint', 0x17191b, T.W * 0.8, 0.02, a - b, 0, y + 0.034, (a + b) / 2); for (let i = 0; i < 5; i++) K.box('paint', 0x24272a, 0.06, 0.012, a - b - 0.1, -0.6 + i * 0.3, y + 0.046, (a + b) / 2); for (const s of [-1, 1]) K.box('cpaint', col, 0.07, 0.09, a - b + 0.1, s * T.W * 0.43, y + 0.06, (a + b) / 2); K.box('cpaint', col, T.W * 0.86, 0.09, 0.07, 0, y + 0.06, b); }
}
const carCache = new Map(), paintCache = new Map(); let beam = null;
// a car that drives: shared geometry, its own paint
export function carMesh(color, kind = WHEEL_KINDS[Math.floor(Math.random() * 3)]) {
  if (!carCache.has(kind)) { const K = new Kit(5), g = new THREE.Group(); K.frame.identity(); carAt(K, 0xffffff, kind, 0); K.build(mats(), g); carCache.set(kind, g); }
  const G = new THREE.Group(), T = KINDS[kind]; if (!paintCache.has(color)) { const m = mats().cpaint.clone(); m.color.set(color); atmo(m, 'cpaint', gloss(0.05, 0.9)); paintCache.set(color, m); }
  for (const o of carCache.get(kind).children) { const m = new THREE.Mesh(o.geometry, o.material === mats().cpaint ? paintCache.get(color) : o.material); m.castShadow = o.castShadow; m.receiveShadow = true; G.add(m); }
  beam ||= canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,250,235,1)'); q.addColorStop(0.2, 'rgba(255,240,205,.5)'); q.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  for (const s of [-1, 1]) for (const e of [1, -1]) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: beam, color: e > 0 ? 0xffffff : 0xff2a18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.scale.setScalar(e > 0 ? 1.1 : 0.45); m.position.set(s * (T.W / 2 - 0.27), T.top[1][1] - 0.13, e > 0 ? T.top[0][0] + 0.1 : T.top.at(-1)[0] - 0.08); m.onBeforeRender = () => { m.material.opacity = ATM.uNight.value * 0.9; }; G.add(m); }
  return G;
}

// backpacking tents, door toward +z. kind 0: a freestanding dome whose fly sags between its poles; 1: a trekking-pole tent with a sagging ridge
export function tentAt(K, col, kind = 0, lod = 0, mat = 'tent') {
  const R = K.R, dk = new THREE.Color(col).multiplyScalar(0.6), cord = 0xd8d2b8, F = K.frame, guy = (x0, y0, z0, x1, z1) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, 0.02, z1), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), ONE); K.addM('cloth', new THREE.CylinderGeometry(0.004, 0.004, a.distanceTo(b), 3), cord, m.premultiply(F)); K.box('metal', 0xc23a2a, 0.012, 0.09, 0.02, x1, 0.03, z1, 0, 0.3); };
  if (kind === 1) {
    const L = 1.25, H = 1.22, W = 0.82, ridge = (z) => H * (0.72 + 0.28 * ((z + L) / (2 * L))) - 0.1 * (1 - ((2 * (z + L) / (2 * L)) - 1) ** 2), half = (z) => W * (0.72 + 0.28 * ((z + L) / (2 * L)));
    for (const s of [-1, 1]) K.loft(mat, s > 0 ? col : new THREE.Color(col).multiplyScalar(0.93), lod ? 6 : 14, lod ? 4 : 9, (u, v) => { const z = -L + u * 2 * L, sag = 0.07 * Math.sin(v * Math.PI) * (0.4 + 0.6 * Math.sin(u * Math.PI)), hem = 0.09 * Math.sin(u * Math.PI * 2) ** 2; return [s * (half(z) * v - sag * 0.6), ridge(z) * (1 - v) - sag + (v === 1 ? 0.04 + hem * 0.6 : 0.04 * v), z]; }, null, false);
    for (const e of [-1, 1]) { const z = e * L, g = new THREE.BufferGeometry(), o = e * 0.45, y = ridge(z), w = half(z); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0.05, z, 0, 0.04, z + o, 0, y, z, 0, 0.04, z + o, w, 0.05, z, 0, y, z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); K.addM(mat, g, dk, F.clone()); guy(0, y, z, 0, z + e * 1.25); }
    K.cyl('metal', 0x4a4d52, 0.009, 0.009, H, 0.02, H / 2, L - 0.02, 5); K.cyl('cloth', 0x1c1d1f, 0.012, 0.012, H * 0.9, 0.012, H * 0.45, L + 0.24, 5, 0.36);
  } else {
    const A = 0.78, B = 1.18, H = 1.02, surf = (a, q, out = 0) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(1e-6, (Math.abs(c) ** 3 + Math.abs(s) ** 3)) ** (1 / 3), pole = Math.abs(Math.sin(2 * a)), sag = 1 - 0.13 * (1 - pole) * Math.sin(Math.min(1, q) * Math.PI) , r = Math.sin(q * Math.PI / 2) * sag, y = Math.cos(q * Math.PI / 2) ** 0.82; return [(A + out) * k * c * r, (H + out) * y * (0.97 + 0.03 * pole) + 0.05 * q * (1 - pole), (B + out) * k * s * r]; };
    K.loft(mat, col, lod ? 6 : 14, lod ? 16 : 40, (u, v) => surf(v * Math.PI * 2, 0.012 + u * 0.985)); if (!lod) K.loft(mat, dk, 3, 40, (u, v) => surf(v * Math.PI * 2, 0.78 + u * 0.21, 0.012));
    if (!lod) { for (const a of [Math.PI / 4, 3 * Math.PI / 4]) K.loft('metal', 0x3a3d42, 30, 5, (u, v) => { const q = Math.abs(u * 2 - 1), w = v * Math.PI * 2, p = surf(u < 0.5 ? a : a + Math.PI, Math.max(0.012, q), 0.012); return [p[0] + Math.cos(w) * 0.008, p[1] + Math.sin(w) * 0.008, p[2] + Math.cos(w) * 0.004]; });
      K.loft('cloth', 0x1a1c1e, 26, 3, (u, v) => { const t = u * Math.PI, a = Math.PI / 2 + Math.cos(t) * 0.42, q = 0.97 - Math.sin(t) * 0.55, p = surf(a, q, 0.008 + 0.006 * Math.sin(v * 6.28)); return [p[0] + Math.cos(v * 6.28) * 0.007, p[1], p[2]]; }); }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (!lod) guy(x * 0.52, 0.62, z * 0.78, x * 1.25, z * 1.6); K.box('cloth', 0x3a3f42, A * 1.9, 0.015, 0.75, 0, 0.015, B + 0.25);
  }
  if (!lod && R() < 0.7) K.prop('boots', 0.42, 0.02, 1.65, R() * 6, 0.8, 1, 0, 0, 0xc9a77c); if (!lod && R() < 0.4) backpack(K, [0x2f6f8f, 0x8a4a2f, 0x4d6b3a][Math.floor(R() * 3)], -0.6, 0.12, 1.55, 2.6 + R(), 0.15);
}

/* ---------- campfire ---------- */
const FIREV = 'varying vec2 vP; uniform vec2 uS; void main(){ vP = position.xy; vec4 c = modelViewMatrix*vec4(0.0,0.0,0.0,1.0); vec3 up = normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz); c.xyz += vec3(1.0,0.0,0.0)*position.x*uS.x + up*position.y*uS.y; gl_Position = projectionMatrix*c; }';
const FIREF = `varying vec2 vP; uniform float uT, uK, uSeed; uniform sampler2D tNoise;
  float n(vec2 p){ return textureLod(tNoise, p/256.0, 0.0).r; } float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return n(i+f+0.5); }
  void main(){ vec2 p = vP; float y = p.y; float w = ns(vec2(p.x*3.0 + uSeed, y*2.2 - uT*2.6))*0.6 + ns(vec2(p.x*7.0 + uSeed*2.0, y*5.0 - uT*4.4))*0.3 + ns(vec2(p.x*15.0, y*10.0 - uT*7.0))*0.14;
    p.x += (w - 0.5)*0.34*y; float tongue = 0.55 + 0.45*ns(vec2(p.x*4.0 + uSeed*5.0, uT*1.3)); float body = 1.0 - abs(p.x)*2.1/(0.12 + 0.95*(1.0 - y)*smoothstep(-0.06, 0.12, y + 0.05)); float f = clamp(body*1.3 + w*0.9 - 0.42 - y*0.95/tongue, 0.0, 1.0);
    f *= smoothstep(0.0, 0.05, y); vec3 c = mix(vec3(0.9,0.13,0.01), vec3(1.0,0.5,0.06), smoothstep(0.05,0.5,f)); c = mix(c, vec3(1.0,0.86,0.42), smoothstep(0.45,0.95,f)); gl_FragColor = vec4(c*f*1.45*uK, 0.0); }`;          // alpha stays 0: post.js reads a summed alpha above 2 as water and drew a reflection in the flames
export function makeFire(K0, stoneRing = true) {              // returns { group, light, flames, tick(t, lit) }; stands on y = 0
  const group = new THREE.Group(), K = new Kit(9), R = K.R; if (stoneRing) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, r = 0.16 + R() * 0.07, g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position; for (let j = 0; j < P.count; j++) { const q = 0.86 + 0.25 * Math.abs(Math.sin(P.getX(j) * 31 + i) * Math.cos(P.getZ(j) * 27)); P.setXYZ(j, P.getX(j) * q * 1.15, P.getY(j) * q * 0.8, P.getZ(j) * q); } g.computeVertexNormals(); K.add('stone', g, [0x8b8881, 0x77746c, 0x9a958a][i % 3], Math.cos(a) * 0.6, 0.07, Math.sin(a) * 0.6, R() * 6); }
  K.cyl('paint', 0x191614, 0.5, 0.52, 0.05, 0, 0.01, 0, 14); const m = (x, y, z, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); K.frame.identity();
  for (let i = 0; i < 6; i++) K.log(0x3a2c22, 0.62 + R() * 0.2, 0.045 + R() * 0.02, m(Math.cos(i * 1.05) * 0.13, 0.15 + (i % 2) * 0.05, Math.sin(i * 1.05) * 0.13, -i * 1.05, 0.95), 7); K.log(0x6b5640, 0.8, 0.055, m(0.15, 0.08, 0.35, 0.4, Math.PI / 2), 7); K.build(mats(), group);
  const flames = new THREE.Group(); group.add(flames); const U = []; for (const [x, z, w, h, k] of [[0, 0, 1.0, 1.05, 0.75], [0.1, 0.07, 0.75, 0.75, 0.6], [-0.12, -0.05, 0.7, 0.85, 0.55]]) { const u = { uT: { value: 0 }, uK: { value: k }, uSeed: { value: x * 37 + 3 }, uS: { value: new THREE.Vector2(w, h) }, tNoise: ATM.tNoise }, g = new THREE.PlaneGeometry(1.2, 1.1); g.translate(0, 0.5, 0); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: FIREV, fragmentShader: FIREF, blending: THREE.AdditiveBlending, premultipliedAlpha: true, depthWrite: false, transparent: true, side: THREE.DoubleSide })); o.position.set(x, 0.06, z); o.frustumCulled = false; flames.add(o); U.push(u); }
  const glow = canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,150,50,.9)'); q.addColorStop(0.3, 'rgba(255,90,15,.4)'); q.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); const bed = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); bed.position.y = 0.09; flames.add(bed);
  const N = 26, ep = new Float32Array(N * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); const emb = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xffa040, size: 0.022, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); emb.frustumCulled = false; flames.add(emb); const E0 = Array.from({ length: N }, () => [R(), R() * 6.28, 0.5 + R()]);
  const light = new THREE.PointLight(0xff8a30, 0, 15, 1.6); light.position.set(0, 0.7, 0); group.add(light); flames.visible = false;
  return { group, light, flames, tick(t, lit) { flames.visible = !!lit; if (!lit) { light.intensity = 0; return; } for (const u of U) u.uT.value = t; E0.forEach(([p, a, v], i) => { const k = (t * 0.42 * v + p) % 1; ep[i * 3] = Math.cos(a) * 0.12 + Math.sin(t * 2 + a * 3) * 0.16 * k; ep[i * 3 + 1] = 0.2 + k * 1.9; ep[i * 3 + 2] = Math.sin(a) * 0.12 + Math.cos(t * 1.7 + a * 5) * 0.16 * k; }); eg.attributes.position.needsUpdate = true; bed.material.opacity = 0.75 + 0.2 * Math.sin(t * 5); light.intensity = 9 + Math.sin(t * 11) * 1.1 + Math.sin(t * 23) * 0.7 + Math.sin(t * 6.1) * 0.8; light.position.x = Math.sin(t * 9) * 0.04; } };
}
