// The Troutdale Depot: a red metal-sided store beside the road (resupply, ice cream, hikers' porch) with a small hostel
// on the hill above it. Built beside the Dickey Gap road so the player can stand outside while they shop.
import * as THREE from 'three';
import { atmo } from './sky.js';

const mat = (color, rough = 0.8, extra = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }), 'depot');
let ribTex = null;
function ribbed() {
  if (ribTex) return ribTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b1161d'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 4; k++) { const x = k * 32; g.fillStyle = '#d02a2f'; g.fillRect(x + 2, 0, 5, 128); g.fillStyle = '#7d0d12'; g.fillRect(x + 10, 0, 3, 128); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 13, 0, 2, 128); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 6); }
  ribTex = new THREE.CanvasTexture(c); ribTex.colorSpace = THREE.SRGBColorSpace; ribTex.wrapS = ribTex.wrapT = THREE.RepeatWrapping; ribTex.repeat.set(0.833, 0.4); ribTex.anisotropy = 4;
  return ribTex;
}
function signTex(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, px], i) => { g.font = `bold ${px}px Georgia, serif`; g.fillText(t, c.width / 2, c.height * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildDepot({ scene, sp, ci, groundH, pads, added }) {
  const n = sp.length, at = Math.min(n - 3, ci + 10), A = sp[Math.max(0, at - 1)], B = sp[Math.min(n - 1, at + 1)], C = sp[at];
  const dl = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / dl, nz = (B.x - A.x) / dl;
  // the side that rises (so the hostel can sit up the hill)
  const hi = (s) => groundH(C.x + nx * s * 26, C.z + nz * s * 26);
  const sd = hi(1) >= hi(-1) ? 1 : -1, ox = nx * sd, oz = nz * sd;           // from the road toward the depot
  const frontD = 11.5, depth = 9, y0 = C.y + 0.25;
  const fx = C.x + ox * frontD, fz = C.z + oz * frontD;                        // centre of the front wall
  const cx = fx + ox * depth / 2, cz = fz + oz * depth / 2;
  const hx = C.x + ox * 34 + (-oz) * 3, hz = C.z + oz * 34 + ox * 3, hy = C.y + 6.5;
  // level lots with banks that spread out as wide as the hillside needs, so no cliff face is cut
  const soft = (x0, z0, y, r) => ({ x: x0, z: z0, shape(x, z, h) {
    const q = Math.hypot(x - x0, z - z0); if (q >= r + 40) return h;
    const wide = Math.min(34, Math.max(6, Math.abs(h - y) * 2.2)), t = Math.min(1, Math.max(0, (q - r) / wide));
    return y + (h - y) * t * t * (3 - 2 * t);
  } });
  for (const q of [soft(cx, cz, y0, 11), soft(hx, hz, hy, 6), { x: cx, z: cz, y: 0, r: 22, clear: true }, { x: hx, z: hz, y: 0, r: 12, clear: true }]) added.push(q);
  const theta = Math.atan2(-ox, -oz);                                          // local +z points from the depot back toward the road
  const G = new THREE.Group(); G.position.set(fx, y0, fz); G.rotation.y = theta;
  const glows = [], mats = [];
  const keep = (m) => { mats.push(m); return m; };
  const put = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (parent, m, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => put(parent, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  const dark = keep(mat(0x23201f, 0.6)), white = keep(mat(0xf2f1ea, 0.6)), steel = keep(mat(0x2b2b2e, 0.45, { metalness: 0.5 }));
  const glass = () => { const m = atmo(new THREE.MeshStandardMaterial({ color: 0x24323f, emissive: 0xffcf80, emissiveIntensity: 0, roughness: 0.12, metalness: 0.5 }), 'depotglass'); glows.push(m); return m; };
  const amber = () => { const m = atmo(new THREE.MeshStandardMaterial({ color: 0xcdb47a, emissive: 0xffcf80, emissiveIntensity: 0, roughness: 0.2 }), 'depotglass'); glows.push(m); return m; };
  // body: red ribbed steel with a single sloping roof (higher on the left as you face it)
  const shape = new THREE.Shape(); shape.moveTo(-8, 0); shape.lineTo(8, 0); shape.lineTo(8, 4.1); shape.lineTo(-8, 5.0); shape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); bodyGeo.translate(0, 0, -depth);
  const body = put(G, bodyGeo, keep(mat(0xffffff, 0.45, { map: ribbed() })), 0, 0, 0);
  const roofAng = Math.atan2(0.9, 16);
  box(G, steel, 17.4, 0.22, depth + 1.8, 0, 4.58 + 0.12, -depth / 2 + 0.7, 0, 0, roofAng);
  box(G, dark, 17.4, 0.3, 0.12, 0, 4.4, 0.78, 0, 0, roofAng);                  // fascia
  // windows and doors along the front, left to right
  const win = (xc, w, h, yc, split) => {
    box(G, dark, w + 0.34, h + 0.34, 0.16, xc, yc, 0.04);
    box(G, glass(), w, h, 0.06, xc, yc, 0.13);
    if (split) box(G, dark, 0.14, h, 0.1, xc, yc, 0.14);
  };
  win(-5.55, 3.7, 2.7, 2.4, true);
  box(G, dark, 2.3, 2.75, 0.16, -2.4, 1.38, 0.04);                             // double glass doors, white frames
  for (const s of [-1, 1]) { box(G, white, 0.95, 2.5, 0.08, -2.4 + s * 0.5, 1.27, 0.12); box(G, amber(), 0.6, 1.6, 0.04, -2.4 + s * 0.5, 1.45, 0.17); }
  win(1.0, 3.1, 2.1, 2.55, true);
  box(G, dark, 1.3, 2.45, 0.14, 3.55, 1.23, 0.04); box(G, white, 1.0, 2.35, 0.08, 3.55, 1.2, 0.12); box(G, dark, 0.07, 0.07, 0.05, 3.95, 1.1, 0.18);
  win(5.05, 1.3, 2.3, 2.7, false);
  box(G, dark, 2.1, 2.5, 0.14, 6.7, 1.25, 0.04);                               // white double door
  for (const s of [-1, 1]) { box(G, white, 0.9, 2.4, 0.08, 6.7 + s * 0.47, 1.22, 0.12); box(G, mat(0xdcdcd4, 0.7), 0.6, 0.9, 0.03, 6.7 + s * 0.47, 1.7, 0.17); box(G, mat(0xdcdcd4, 0.7), 0.6, 0.9, 0.03, 6.7 + s * 0.47, 0.6, 0.17); }
  // lot: gravel and a concrete apron, the trees for sale along the front
  box(G, keep(mat(0x7c786f, 0.97)), 22, 0.08, 9, 0, -0.18, 5.2);
  box(G, keep(mat(0xb7b4aa, 0.9)), 17.5, 0.12, 2.1, 0, -0.14, 1.2);
  const needle = keep(mat(0x2a5230, 0.9)), pot = keep(mat(0xd03a2a, 0.7)), trunk = keep(mat(0x4b3626, 0.9));
  const tree = (x, z, s) => {
    box(G, pot, 0.5 * s, 0.14, 0.5 * s, x, -0.05, z); put(G, new THREE.CylinderGeometry(0.04, 0.05, 0.3 * s, 5), trunk, x, 0.1 * s, z);
    for (let i = 0; i < 4; i++) put(G, new THREE.ConeGeometry((0.62 - i * 0.12) * s, 0.55 * s, 7), needle, x, (0.45 + i * 0.36) * s, z);
  };
  [-7.4, -6.4, -5.4, -4.4, -3.5].forEach((x, i) => tree(x, 1.7 + (i % 2) * 0.25, 1.15 + (i % 3) * 0.12)); tree(-0.5, 1.5, 1); tree(2.4, 1.5, 0.9);
  // the sign over the doors
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.6), new THREE.MeshStandardMaterial({ map: signTex([['TROUTDALE DEPOT', 46], ['resupply · hostel up the hill', 24]], 2.5, 0.6, '#f3eee0', '#7d0d12'), roughness: 0.6 }));
  sg.position.set(-2.4, 3.45, 0.14); G.add(sg);
  // the hostel above: a small white cottage with a green metal roof, a porch and a path of steps down to the lot
  const H = new THREE.Group(); H.position.set(hx, hy, hz); H.rotation.y = theta;
  const siding = keep(mat(0xe9e6da, 0.85)), roofG = keep(mat(0x3f6a52, 0.5, { metalness: 0.3 })), deck = keep(mat(0x8a6a46, 0.9));
  box(H, siding, 7, 2.9, 5, 0, 1.45, 0); box(H, deck, 7.6, 0.2, 2, 0, 0.1, 3.4);
  for (const s of [-1, 1]) box(H, roofG, 4.2, 0.18, 8, s * 1.75, 3.55, 0, 0, 0, -s * 0.46).rotation.order = 'ZYX';
  box(H, white, 1, 2.1, 0.08, -1.4, 1.1, 2.54);
  for (const x of [0.6, 2.3]) { box(H, white, 1.3, 1.2, 0.1, x, 1.7, 2.53); box(H, glass(), 1.05, 0.95, 0.06, x, 1.7, 2.58); }
  box(H, white, 0.08, 1.0, 0.08, -3.7, 0.7, 4.3); box(H, white, 0.08, 1.0, 0.08, 3.7, 0.7, 4.3); box(H, deck, 7.4, 0.07, 0.07, 0, 1.15, 4.35);
  const hs = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshStandardMaterial({ map: signTex([['HIKER HOSTEL', 38]], 1.5, 0.5, '#4a2f20', '#f0e3c0'), roughness: 0.7 })); hs.position.set(0, 2.75, 2.56); H.add(hs);
  // stepping boards between the two
  const steps = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const t = i / 6, px = hx - ox * 5.5 - (hx - ox * 5.5 - (cx + ox * depth / 2)) * t * 0 , pz = 0;
    const wx = (cx + ox * 5) + (hx - ox * 4 - (cx + ox * 5)) * t, wz = (cz + oz * 5) + (hz - oz * 4 - (cz + oz * 5)) * t;
    const wy = y0 + (hy - y0) * t - 0.1; box(steps, deck, 1.4, 0.12, 0.7, wx, wy + 0.02, wz).rotation.y = theta;
  }
  scene.add(G, H, steps);
  // where the hiker stands: on the apron in front of the glass doors, looking at the depot
  const loc = (lx, lz) => { const c = Math.cos(theta), s = Math.sin(theta); return [fx + lx * c + lz * s, fz - lx * s + lz * c]; };
  const [sx, sz] = loc(-2.4, 3.4), [ex, ez] = loc(-0.6, 8.2), [tx, tz] = loc(-2.4, 0);
  const stand = { x: sx, z: sz, y: y0 - 0.1, yaw: Math.atan2(tx - sx, tz - sz) };
  const view = { eye3: new THREE.Vector3(ex, y0 + 2.1, ez), at3: new THREE.Vector3((sx + tx) / 2, y0 + 1.5, (sz + tz) / 2), eye1: new THREE.Vector3(sx, y0 + 1.58, sz), at1: new THREE.Vector3(tx, y0 + 1.7, tz) };
  const [hsx, hsz] = (() => { const c = Math.cos(theta), s = Math.sin(theta); const lx = 0, lz = 5.4; return [hx + lx * c + lz * s, hz - lx * s + lz * c]; })();
  const [hex, hez] = (() => { const c = Math.cos(theta), s = Math.sin(theta); const lx = 1.2, lz = 11; return [hx + lx * c + lz * s, hz - lx * s + lz * c]; })();
  const hstand = { x: hsx, z: hsz, y: hy + 0.2, yaw: theta + Math.PI };
  const hview = { eye3: new THREE.Vector3(hex, hy + 2.2, hez), at3: new THREE.Vector3(hx, hy + 1.6, hz), eye1: new THREE.Vector3(hsx, hy + 1.9, hsz), at1: new THREE.Vector3(hx, hy + 1.7, hz) };
  const out = {
    roots: [G, H], at, stand, view,
    focus(kind) { const h = kind === 'lodging'; out.stand = h ? hstand : stand; out.view = h ? hview : view; },
    tick(night) { for (const m of glows) m.emissiveIntensity = night * 2; },
    dispose() { scene.remove(G, H, steps); for (const g of [G, H, steps]) g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  };
  return out;
}

// Any other town: a storefront beside the road. Its sign, awning and props change with where you are shopping
// (grocery, outfitter, restaurant, lodging) so you stand outside that business.
const KINDS = {
  grocery: { wall: 0xd8d0b8, awn: 0x2f7a3e, sign: '#fbf6e6', ink: '#245c2f', icon: 'GROCERY' },
  outfit: { wall: 0x6e5a44, awn: 0xd9741f, sign: '#2f2a24', ink: '#f2d9a8', icon: 'OUTFITTERS' },
  meal: { wall: 0xa8442f, awn: 0xb3262b, sign: '#fff6e0', ink: '#8c1d1d', icon: 'RESTAURANT' },
  lodging: { wall: 0xe9e4d4, awn: 0x35624a, sign: '#4a2f20', ink: '#f0e3c0', icon: 'HIKER LODGING' },
  janet: { wall: 0xe6d6a6, awn: 0xb23a2e, sign: '#fff4d6', ink: '#7a1f1a', icon: 'TRAIL ANGEL' },
  hub: { wall: 0xc9bfa6, awn: 0x4a6fa5, sign: '#f1ece0', ink: '#34302a', icon: 'MAIN STREET' }
};

// the bumper stickers on Miss Janet's van: a patchwork of little colour rectangles (seeded, so it looks the same every time)
let stickerTex = null;
function stickers() {
  if (stickerTex) return stickerTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d');
  let h = 1234567; const r = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cols = ['#d94a3a', '#f2b632', '#2f7ab0', '#4f9a4a', '#8a4fa8', '#f0f0e6', '#e87a2a', '#1f1f24', '#39b6b0', '#e86aa0'];
  for (let i = 0; i < 150; i++) {
    const w = 22 + r() * 54, hh = 14 + r() * 34, x = r() * (512 - w), y = r() * (192 - hh), rr = r() < 0.4;
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.92;
    if (rr) { g.beginPath(); g.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, Math.PI * 2); g.fill(); } else g.fillRect(x, y, w, hh);
    g.globalAlpha = 0.5; g.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(x + 4, y + hh * 0.4, w - 8, 3);        // a line of "text"
  }
  g.globalAlpha = 1;
  stickerTex = new THREE.CanvasTexture(c); stickerTex.colorSpace = THREE.SRGBColorSpace; stickerTex.anisotropy = 4;
  return stickerTex;
}
export function buildShop({ scene, sp, ci, groundH, pads, added, name }) {
  const n = sp.length, at = Math.min(n - 3, ci + 8), A = sp[Math.max(0, at - 1)], B = sp[Math.min(n - 1, at + 1)], C = sp[at];
  const dl = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / dl, nz = (B.x - A.x) / dl;
  const hi = (s) => groundH(C.x + nx * s * 22, C.z + nz * s * 22), sd = hi(1) >= hi(-1) ? 1 : -1, ox = nx * sd, oz = nz * sd;
  const frontD = 11, depth = 8, y0 = C.y + 0.25, fx = C.x + ox * frontD, fz = C.z + oz * frontD, cx = fx + ox * depth / 2, cz = fz + oz * depth / 2;
  const soft = (x0, z0, y, r) => ({ x: x0, z: z0, shape(x, z, h) { const q = Math.hypot(x - x0, z - z0); if (q >= r + 40) return h; const wide = Math.min(34, Math.max(6, Math.abs(h - y) * 2.2)), t = Math.min(1, Math.max(0, (q - r) / wide)); return y + (h - y) * t * t * (3 - 2 * t); } });
  added.push(soft(cx, cz, y0, 10), { x: cx, z: cz, y: 0, r: 20, clear: true });
  const theta = Math.atan2(-ox, -oz), G = new THREE.Group(); G.position.set(fx, y0, fz); G.rotation.y = theta;
  const put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, p = G) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (m, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, p = G) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz, p);
  const wall = mat(0xd8d0b8, 0.85), awn = mat(0x2f7a3e, 0.8), dark = mat(0x2a2623, 0.6), wood = mat(0x8a6a46, 0.9), roof = mat(0x4a4a4e, 0.7), white = mat(0xf2f1ea, 0.6);
  const glows = [], glass = () => { const m = atmo(new THREE.MeshStandardMaterial({ color: 0x2c3b48, emissive: 0xffcf80, emissiveIntensity: 0, roughness: 0.12, metalness: 0.5 }), 'depotglass'); glows.push(m); return m; };
  box(wall, 12.4, 4.2, depth, 0, 2.1, -depth / 2); box(roof, 12.9, 0.3, depth + 1.2, 0, 4.35, -depth / 2 + 0.4);
  for (const x of [-4, 4]) { box(dark, 3.2, 2.3, 0.14, x, 2.0, 0.04); box(glass(), 2.9, 2.0, 0.06, x, 2.0, 0.11); }
  box(dark, 1.6, 2.5, 0.14, 0, 1.25, 0.04); box(white, 1.3, 2.4, 0.08, 0, 1.2, 0.11); box(glass(), 0.9, 1.4, 0.05, 0, 1.55, 0.16);
  const awnM = put(new THREE.BoxGeometry(12.4, 0.12, 1.7), awn, 0, 3.0, 0.8, -0.28, 0, 0);
  box(mat(0x7c786f, 0.97), 22, 0.08, 9, 0, -0.18, 5.2); box(mat(0xb7b4aa, 0.9), 13, 0.12, 2.3, 0, -0.14, 1.3);
  // sign board (redrawn per kind)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); board.position.set(0, 3.75, 0.2); G.add(board);
  const props = {};
  const group = (k) => { const g = new THREE.Group(); G.add(g); g.visible = false; props[k] = g; return g; };
  { const g = group('grocery'); for (let i = 0; i < 4; i++) box(mat([0xc44a2a, 0xe0b030, 0x5a9a3a, 0xd9742a][i], 0.8), 1.0, 0.55, 0.8, -5.2 + i * 1.05, 0.3, 2.4, 0, 0.1 * i, 0, g); box(mat(0x9a9aa0, 0.5, { metalness: 0.6 }), 0.9, 0.9, 1.3, 4.6, 0.55, 2.6, 0, 0.3, 0, g); box(mat(0x9a9aa0, 0.5, { metalness: 0.6 }), 0.9, 0.9, 1.3, 5.8, 0.55, 2.2, 0, -0.2, 0, g); }
  { const g = group('outfit'); for (let i = 0; i < 3; i++) box(mat([0xd9741f, 0x2f7ab0, 0xc23a3a][i], 0.4), 0.5, 3.4, 0.5, -5.6 + i * 0.7, 1.6, 0.9, -0.12, 0, 0.02, g); box(mat(0x384a2e, 0.85), 0.9, 1.2, 0.6, 4.7, 0.7, 2.2, 0, 0.4, 0, g); box(mat(0x2f4a7a, 0.85), 0.9, 1.1, 0.6, 5.7, 0.65, 2.0, 0, -0.3, 0, g); }
  { const g = group('meal'); for (const x of [-4.6, -2.4, 3.0, 5.0]) { put(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), white, x, 0.95, 2.6, 0, 0, 0, g); put(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), dark, x, 0.5, 2.6, 0, 0, 0, g); box(wood, 0.45, 0.07, 0.45, x - 0.8, 0.5, 2.6, 0, 0, 0, g); box(wood, 0.45, 0.07, 0.45, x + 0.8, 0.5, 2.6, 0, 0, 0, g); } }
  { const g = group('lodging'); for (const x of [-4.4, -3.2]) { box(wood, 0.6, 0.08, 0.6, x, 0.55, 2.0, 0, 0, 0, g); box(wood, 0.6, 0.8, 0.07, x, 0.95, 1.7, -0.25, 0, 0, g); } box(wood, 2.2, 0.1, 0.6, 4.2, 0.5, 2.0, 0, 0, 0, g); box(mat(0x6a4a8a, 0.85), 0.8, 1.1, 0.5, 5.6, 0.6, 2.0, 0, 0.3, 0, g); }
  { // Miss Janet's: a porch with rockers, packs along the rail, string lights, her sticker-covered van and a trail-magic cooler
    const g = group('janet'), deck = mat(0x9b7650, 0.9), tire = mat(0x1b1b1d, 0.9), rim = mat(0xb9bcc0, 0.4, { metalness: 0.6 }), vanW = mat(0xf2f2ec, 0.45, { metalness: 0.15 }), tint = mat(0x20303a, 0.2, { metalness: 0.5 });
    box(deck, 11, 0.16, 2.5, 0, 0.1, 1.25, 0, 0, 0, g);
    for (let i = -5; i <= 5; i++) box(wood, 0.08, 0.9, 0.08, i, 0.65, 2.45, 0, 0, 0, g);
    box(wood, 11, 0.08, 0.1, 0, 1.1, 2.45, 0, 0, 0, g);
    for (const x of [-3.7, -2.3]) { box(wood, 0.72, 0.08, 0.7, x, 0.55, 1.5, 0, 0, 0, g); box(wood, 0.72, 0.95, 0.07, x, 0.98, 1.14, -0.22, 0, 0, g); box(wood, 0.08, 0.5, 0.7, x - 0.34, 0.8, 1.5, 0, 0, 0, g); box(wood, 0.08, 0.5, 0.7, x + 0.34, 0.8, 1.5, 0, 0, 0, g); }
    [[0x2f7a3e, 1.1], [0xd9741f, 0.4], [0x2f7ab0, -0.4], [0xb23a2e, -1.2], [0x6a4a8a, -2.0]].forEach(([c, x], i) => { box(mat(c, 0.85), 0.55, 0.8, 0.4, 2.2 + x * 0.9 + 0.8, 0.58, 1.9 - (i % 2) * 0.1, 0, 0.2 * i, 0, g); });   // packs leaning by the door
    const bulb = atmo(new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffcf80, emissiveIntensity: 0, roughness: 0.4 }), 'depotglass'); glows.push(bulb);
    for (let i = 0; i < 15; i++) { const x = -5.6 + i * 0.8; put(new THREE.SphereGeometry(0.09, 8, 6), bulb, x, 2.82 - 0.14 * Math.sin((i % 5) / 4 * Math.PI), 1.7, 0, 0, 0, g); }
    // the van, parked nose-in at an angle on the apron
    const V = new THREE.Group(); V.position.set(4.6, 0, 5.1); V.rotation.y = -0.55; g.add(V);
    box(vanW, 5.0, 1.9, 2.1, 0, 1.4, 0, 0, 0, 0, V); box(vanW, 1.5, 0.9, 2.0, 1.9, 2.0, 0, 0, 0, -0.45, V); box(mat(0xc9ccd0, 0.5), 5.05, 0.18, 2.14, 0, 0.55, 0, 0, 0, 0, V);
    box(tint, 0.06, 0.8, 1.7, 2.54, 1.75, 0, 0, 0, 0.0, V); box(tint, 1.1, 0.6, 2.12, 1.7, 1.92, 0, 0, 0, 0, V);
    box(mat(0xffe9a8, 0.3, { emissive: 0xffe9a8, emissiveIntensity: 0.25 }), 0.05, 0.22, 0.4, 2.52, 0.95, 0.7, 0, 0, 0, V); box(mat(0xffe9a8, 0.3, { emissive: 0xffe9a8, emissiveIntensity: 0.25 }), 0.05, 0.22, 0.4, 2.52, 0.95, -0.7, 0, 0, 0, V);
    box(mat(0x4a4a4e, 0.6), 2.6, 0.12, 1.5, -0.3, 2.4, 0, 0, 0, 0, V);                                        // roof rack
    box(mat(0x3a5a2e, 0.9), 1.0, 0.5, 0.7, -0.6, 2.7, 0.2, 0, 0.2, 0, V); box(mat(0xb23a2e, 0.9), 0.8, 0.4, 0.6, 0.6, 2.65, -0.2, 0, -0.3, 0, V);   // gear strapped up there
    for (const z of [1.06, -1.06]) {                                                                            // stickers on both flanks
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.3), new THREE.MeshStandardMaterial({ map: stickers(), roughness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.position.set(-0.55, 1.3, z); if (z < 0) m.rotation.y = Math.PI; V.add(m);
    }
    for (const [x, z] of [[1.6, 1.0], [1.6, -1.0], [-1.6, 1.0], [-1.6, -1.0]]) { put(new THREE.CylinderGeometry(0.44, 0.44, 0.3, 16), tire, x, 0.44, z, Math.PI / 2, 0, 0, V); put(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 12), rim, x, 0.44, z, Math.PI / 2, 0, 0, V); }
    // trail magic off to the left, away from the camera: a cooler, a table with a red cloth, folding chairs
    box(mat(0x2f7ab0, 0.6), 0.9, 0.55, 0.55, -4.6, 0.28, 4.7, 0, 0.3, 0, g); box(mat(0xf2f2ec, 0.6), 0.92, 0.1, 0.57, -4.6, 0.58, 4.7, 0, 0.3, 0, g);
    box(mat(0xb23a2e, 0.9), 1.5, 0.06, 0.9, -6.2, 0.75, 4.4, 0, 0.1, 0, g); for (const [x, z] of [[-6.85, 4.15], [-5.55, 4.15], [-6.85, 4.65], [-5.55, 4.65]]) box(wood, 0.06, 0.72, 0.06, x, 0.38, z, 0, 0, 0, g);
    for (const x of [-7.2, -5.2]) { box(mat(0x2a3a5a, 0.9), 0.55, 0.06, 0.55, x, 0.5, 5.5, 0, x * 0.2, 0, g); box(mat(0x2a3a5a, 0.9), 0.55, 0.6, 0.06, x, 0.8, 5.78, -0.15, x * 0.2, 0, g); }
  }
  const draw = (k) => {
    const K = KINDS[k] || KINDS.hub, g = cv.getContext('2d');
    wall.color.set(K.wall); awn.color.set(K.awn);
    g.fillStyle = K.sign; g.fillRect(0, 0, 512, 128); g.strokeStyle = K.ink; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
    g.fillStyle = K.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px Georgia, serif';
    let t = (draw.label || name || K.icon).toUpperCase(); while (g.measureText(t).width > 470 && t.length > 6) t = t.slice(0, -2); g.fillText(t, 256, 52);
    g.font = '24px Georgia, serif'; g.fillText(K.icon, 256, 98); tex.needsUpdate = true;
    for (const p in props) props[p].visible = p === k || (k === 'hub' && p === 'grocery');
  };
  scene.add(G);
  const loc = (lx, lz) => { const c = Math.cos(theta), s = Math.sin(theta); return [fx + lx * c + lz * s, fz - lx * s + lz * c]; };
  const [sx, sz] = loc(0, 3.6), [ex, ez] = loc(1.4, 8.4), [tx, tz] = loc(0, 0);
  const stand0 = { x: sx, z: sz, y: y0 - 0.1, yaw: Math.atan2(tx - sx, tz - sz) };
  const view0 = { eye3: new THREE.Vector3(ex, y0 + 2.1, ez), at3: new THREE.Vector3((sx + tx) / 2, y0 + 1.5, (sz + tz) / 2), eye1: new THREE.Vector3(sx, y0 + 1.58, sz), at1: new THREE.Vector3(tx, y0 + 1.8, tz) };
  // Miss Janet's: stand left of the porch so the van is in the picture too
  const [jsx, jsz] = loc(-1.7, 3.8), [jtx, jtz] = loc(1.6, 0.6), [jex, jez] = loc(-2.4, 10.2), [jax, jaz] = loc(2.0, 2.6);
  const standJ = { x: jsx, z: jsz, y: y0 - 0.1, yaw: Math.atan2(jtx - jsx, jtz - jsz) };
  const viewJ = { eye3: new THREE.Vector3(jex, y0 + 2.6, jez), at3: new THREE.Vector3(jax, y0 + 1.3, jaz), eye1: new THREE.Vector3(jsx, y0 + 1.58, jsz), at1: new THREE.Vector3(jtx, y0 + 1.7, jtz) };
  const out = {
    roots: [G], at, stand: stand0, view: view0,
    focus(kind, label) { draw.label = label; draw(kind); const j = kind === 'janet'; out.stand = j ? standJ : stand0; out.view = j ? viewJ : view0; },
    tick(night) { for (const m of glows) m.emissiveIntensity = night * 2; },
    dispose() { scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  };
  draw('hub');
  return out;
}
