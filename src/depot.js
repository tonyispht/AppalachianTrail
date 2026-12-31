// The Troutdale Depot: a red metal-sided store beside the road (resupply, ice cream, hikers' porch) with a small hostel
// on the hill above it. Built beside the Dickey Gap road so the player can stand outside while they shop.
import { nearest } from './world.js';
import * as THREE from 'three';
import { atmo } from './sky.js';
import { Kit, mats, shop, house, win, doorway, carAt, backpack, tentAt, DARK, TRIM } from './build.js';
import { rng } from './util.js';

// a painted shop sign on a framed board; draw(lines) repaints it
function signBoard(G, w, h, x, y, z) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 'sign')); m.position.set(x, y, z); m.userData.tex = t; G.add(m);
  return (lines, bg, fg) => {
    const g = c.getContext('2d'), W = c.width, H = c.height, R = rng(7); g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.05})`; g.fillRect(R() * W, R() * H, 60 + R() * 300, 1.5); }
    g.strokeStyle = fg; g.lineWidth = H * 0.022; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12); g.lineWidth = H * 0.008; g.strokeRect(H * 0.1, H * 0.1, W - H * 0.2, H - H * 0.2); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, k, yy]) => { let px = H * k; do g.font = `bold ${px--}px Georgia, serif`; while (g.measureText(txt).width > W * 0.88 && px > 10); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = 3; g.fillText(txt, W / 2, H * yy); g.shadowColor = 'transparent'; }); t.needsUpdate = true;
  };
}
const night = (n) => { const M = mats(); M.bulb.emissiveIntensity = 0.15 + n * 3.2; };
// a warm lamp by the door once it is dark
const doorLamp = (G, x, y, z) => { const l = new THREE.PointLight(0xffc078, 0, 11, 1.7); l.position.set(x, y, z); G.add(l); return l; };
const lampAt = (K, x, y, z) => { K.box('metal', 0x23282a, 0.1, 0.05, 0.22, x, y + 0.16, z - 0.08); K.cyl('metal', 0x23282a, 0.05, 0.13, 0.1, x, y + 0.12, z, 10); K.add('bulb', new THREE.SphereGeometry(0.07, 10, 8), 0xfff3d8, x, y + 0.03, z); };
const parking = (K, seed) => { const R = rng(seed), f = K.frame.clone(); K.box('conc', 0x55514a, 19, 0.3, 7.4, 0, -0.13, 5.9, 0, 0, 0); K.box('conc', 0x8f8b80, 14.5, 0.3, 2.3, 0, -0.09, 1.3); for (const [x, z, ry, p] of [[8.4, 5.6, 2.9, 0.8], [-8.6, 5.4, 0.2, 0.6]]) if (R() < p) { K.frame.copy(f).multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0.02, z)); carAt(K, [0x5f7a66, 0x9aa0a6, 0x8c2f2f, 0x2d4f8a, 0xd8d8d2][Math.floor(R() * 5)], ['pickup', 'wagon', 'pickup', 'sedan'][Math.floor(R() * 4)]); } K.frame.copy(f); };

// a lot may level the hillside, but the trail beside it keeps its own ground
const keepTrail = (x, z, h, g) => { if (g === h) return h; const n = nearest(x, z, 16); if (!n) return g; const t = Math.min(1, Math.max(0, (n.d - 2.5) / 12.5)); return h + (g - h) * t * t * (3 - 2 * t); };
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
    return keepTrail(x, z, h, y + (h - y) * t * t * (3 - 2 * t));
  } });
  for (const q of [soft(cx, cz, y0, 11), soft(hx, hz, hy, 6), { x: cx, z: cz, y: 0, r: 22, clear: true }, { x: hx, z: hz, y: 0, r: 12, clear: true }]) added.push(q);
  const theta = Math.atan2(-ox, -oz);                                          // local +z points from the depot back toward the road
  const G = new THREE.Group(); G.position.set(fx, y0, fz); G.rotation.y = theta;
  const K = new Kit(520), M4 = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)), RED = 0xa8191f, BLK = 0x201f20;
  // body: red ribbed steel under a single sloping roof (higher on the left as you face it)
  const shape = new THREE.Shape(); shape.moveTo(-8, 0); shape.lineTo(8, 0); shape.lineTo(8, 4.1); shape.lineTo(-8, 5.0); shape.closePath();
  { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); g.translate(0, 0, -depth); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 1.9, u.getY(i) / 1.9); K.add('rib', g, RED); }
  const roofAng = -Math.atan2(0.9, 16); K.box('metal', BLK, 17.4, 0.2, depth + 1.8, 0, 4.7, -depth / 2 + 0.7, 0, 0, roofAng); K.box('paint', BLK, 17.4, 0.3, 0.12, 0, 4.42, 1.62, 0, 0, roofAng); for (let x = -8; x <= 8; x += 4) K.box('metal', 0x2b2b2e, 0.12, 0.12, 1.7, x, 4.5 - x * 0.056, 0.8);
  K.box('conc', 0xaaa69a, 16.1, 0.5, 0.1, 0, 0.1, 0.02);
  const big = (x, w, h, y, n) => { K.box('paint', BLK, w + 0.3, h + 0.3, 0.12, x, y, 0.03); for (let i = 0; i < n; i++) K.pane(x - w / 2 + w / n * (i + 0.5), y, 0.1, w / n - 0.08, h, 0, true); };
  big(-5.55, 3.7, 2.7, 2.4, 2); big(1, 3.1, 2.1, 2.55, 2); big(5.05, 1.1, 2.3, 2.7, 1);
  K.box('paint', BLK, 2.3, 2.75, 0.12, -2.4, 1.38, 0.03); for (const q of [-1, 1]) { K.box('paint', 0xf2f1ea, 1.02, 2.5, 0.06, -2.4 + q * 0.54, 1.26, 0.09); K.pane(-2.4 + q * 0.54, 1.45, 0.13, 0.78, 1.8, 0, true); K.box('chrome', 0xc9ccd0, 0.03, 0.5, 0.05, -2.4 + q * 0.12, 1.15, 0.16); }
  doorway(K, 3.55, 0, 0.03, 1, 2.3, 0xf2f1ea, false, 0, BLK); for (const q of [-1, 1]) doorway(K, 6.7 + q * 0.5, 0, 0.03, 0.9, 2.3, 0xe9e8e0, false, 0, BLK);
  K.box('conc', 0x55514a, 20, 0.3, 7.4, 0, -0.13, 5.9); K.box('conc', 0x8f8b80, 17.5, 0.3, 2.3, 0, -0.09, 1.2);
  for (const x of [-7.7, -0.2, 3.55]) lampAt(K, x, 3.3, 0.24);
  // the porch: rockers, a table of hiker talk, propane, ice freezer, planters with small firs for sale
  K.prop('rocker', 0.4, 0.06, 1.4, 0.2, 1.1); K.prop('rocker', 1.7, 0.06, 1.3, -0.15, 1.1); K.prop('cask', 1.05, 0.06, 1.5, 0, 0.6); K.prop('propane', 7.9, 0.06, 1.0, 1, 1); K.prop('propane', 7.5, 0.06, 1.35, 2, 1); K.prop('trash', 4.6, 0.06, 1.0, 0.4, 1); K.prop('milkcrate', -7.6, 0.06, 1.0, 0.3, 1);
  K.box('paint', 0xf0f2f2, 1.5, 1.25, 0.8, -8.9 + 14.7, 0.55, 0.72); K.box('paint', 0x2f6fb0, 1.36, 0.42, 0.02, 5.8, 0.72, 1.13); backpack(K, 0x2f6f8f, -0.6, 0.16, 0.6, 0.1, -0.15); backpack(K, 0xb8703a, -1.05, 0.16, 0.62, -0.2, -0.15);
  [-7.2, -6.2, -5.2, -4.2].forEach((x, i) => { K.prop('planter', x, 0.06, 1.6, 0, 0.75, 1); for (let k = 0; k < 5; k++) K.add('cloth', new THREE.ConeGeometry(0.4 - k * 0.07, 0.42, 9, 1), [0x2a5230, 0x335c36][(i + k) % 2], x, 0.42 + k * 0.24, 1.6, i + k); });
  K.frame.copy(M4(9.2, -0.12, 5.2, 2.95)); carAt(K, 0x5f7a66, 'pickup'); K.frame.copy(M4(-9, -0.12, 5.6, 0.2)); carAt(K, 0x9aa0a6, 'wagon'); K.frame.identity();
  K.box('paint', BLK, 4.3, 0.95, 0.08, -2.4, 3.5, 0.06); K.build(mats(), G); signBoard(G, 4.1, 0.8, -2.4, 3.5, 0.11)([['TROUTDALE DEPOT', 0.44, 0.4], ['resupply · ice cream · hostel up the hill', 0.2, 0.76]], '#f3eee0', '#7d0d12'); const lampL = doorLamp(G, -1, 2.6, 2.6);
  // the hostel above: a small white cottage with a green metal roof and a porch
  const H = new THREE.Group(); H.position.set(hx, hy, hz); H.rotation.y = theta; const Q = new Kit(521);
  Q.box('conc', 0xa8a498, 7.1, 1.4, 5.1, 0, -0.55, 0); Q.box('siding', 0xeeebdf, 7, 2.8, 5, 0, 1.5, 0); Q.gable('rib', 0x3f6a52, 7, 5, 1.7, 0, 2.9, 0, 0.45, 'siding', 0xeeebdf); for (let i = 0; i < 9; i++) Q.board(0xa08a6c, 7.6, 0.21, 0.05, M4(0, 0.13, 2.62 + i * 0.22)); Q.box('rib', 0x3f6a52, 7.7, 0.05, 2.4, 0, 2.75, 3.55, 0, 0.14);
  for (const x of [-3.7, -1.25, 1.25, 3.7]) Q.box('paint', TRIM, 0.13, 2.5, 0.13, x, 1.35, 4.5); for (const q of [-1, 1]) { Q.box('paint', TRIM, 2.5, 0.07, 0.08, q * 2.47, 1.1, 4.5); for (let i = 0; i < 10; i++) Q.box('paint', TRIM, 0.04, 0.85, 0.04, q * 2.47 - 1.15 + i * 0.255, 0.65, 4.5); }
  doorway(Q, -1.4, 0.12, 2.51, 0.95, 2.05, 0x7a2f28); win(Q, 0.5, 1.6, 2.5, 0.95, 1.2); win(Q, 2.3, 1.6, 2.5, 0.95, 1.2); for (const q of [-1, 1]) win(Q, q * 3.5, 1.6, 0, 0.95, 1.2, TRIM, q * Math.PI / 2); Q.prop('rocker', 1.1, 0.16, 3.4, 0.1, 1.1); Q.prop('rocker', 2.4, 0.16, 3.4, -0.2, 1.1); Q.prop('boots', -2.3, 0.16, 2.8, 0.3, 0.8); Q.prop('boots', -2.75, 0.16, 2.85, 1.3, 0.8); backpack(Q, 0x4d6b3a, -3.2, 0.24, 2.8, 0, -0.15); lampAt(Q, -0.6, 2.2, 2.7); Q.build(mats(), H);
  signBoard(H, 1.7, 0.42, -1.4, 2.5, 2.6)([['HIKER HOSTEL', 0.5, 0.5]], '#4a2f20', '#f0e3c0'); const lampH = doorLamp(H, -0.6, 2.1, 3.4);
  const steps = new THREE.Group(), SK = new Kit(522); for (let i = 0; i < 12; i++) { const t = i / 11, wx = (cx + ox * 5) + (hx - ox * 4 - (cx + ox * 5)) * t, wz = (cz + oz * 5) + (hz - oz * 4 - (cz + oz * 5)) * t; SK.board(0xa08a6c, 1.5, 0.42, 0.1, M4(wx, y0 + (hy - y0) * t - 0.06, wz, theta)); } SK.build(mats(), steps);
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
    tick(n) { night(n); lampL.intensity = lampH.intensity = n * 10; },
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
// her van, wherever she has parked it: the van in the middle, nose along +z, chairs and cooler in front of it
// side: where the hiker stands (+1 = +x, -1 = -x). That window is down; behind it the front seats, and room for Miss Janet and Dexter (janetvan.js)
export function janetVan(side = 1) {
  const g = new THREE.Group(), K = new Kit(11); K.frame.identity(); carAt(K, 0xf2f2ec, 'van', 0, side); K.box('cloth', 0x3a5a2e, 0.75, 0.42, 1.0, 0.1, 2.35, -0.5, 0.2); K.box('cloth', 0x8a3a2e, 0.6, 0.34, 0.8, -0.2, 2.32, -1.6, -0.2);
  { const s = side, grey = 0x4a4d50, dark = 0x1b1d1f; K.box('cloth', 0x8d8f8c, 1.5, 0.03, 1.0, 0, 2.04, 0.62); K.box('paint', dark, 1.7, 0.03, 1.5, 0, 0.84, 0.95); K.box('cloth', grey, 1.66, 1.2, 0.04, 0, 1.44, 0.2);      // roof lining, floor, what hangs behind the seats
    K.box('paint', dark, 0.04, 0.4, 1.5, -s * 0.86, 1.02, 0.95); for (const z of [0.56, 1.5]) K.box('paint', dark, 0.05, 0.86, 0.07, -s * 0.8, 1.62, z, 0, z > 1 ? -0.5 : 0);      // the far door; its window lets the woods show
    for (const q of [1, -1]) { K.box('cloth', 0x6b6a62, 0.5, 0.16, 0.52, q * 0.42, 0.93, 0.62); K.box('cloth', 0x6b6a62, 0.5, 0.72, 0.13, q * 0.42, 1.3, 0.34, 0, -0.16); }
    K.box('paint', 0x2a2c2e, 1.62, 0.22, 0.34, 0, 1.13, 1.66); K.box('paint', 0x15171a, 0.05, 0.05, 0.92, s * 0.955, 1.215, 1.06); }
  for (const q of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.62), atmo(new THREE.MeshStandardMaterial({ map: stickers(), roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }), 'sign')); m.position.set(q * 1.012, 0.86, -0.1); m.rotation.y = q * Math.PI / 2; g.add(m); }
  K.box('paint', 0x2f6fb0, 0.95, 0.42, 0.5, 0, 0.23, 3.35, 0.12); K.box('paint', 0xf0f0ea, 0.98, 0.1, 0.53, 0, 0.48, 3.35, 0.12); K.prop('chair', 1.15, 0.02, 3.7, -0.35, 1); K.prop('chair', -1.15, 0.02, 3.75, 0.4, 1); K.prop('carton', 0.05, 0.53, 3.35, 0.4, 0.55);
  K.build(mats(), g); return g;
}
export function buildShop({ scene, sp, ci, groundH, pads, added, name }) {
  // where along the road, and on which side: never up against the trail, then on level ground, by choice uphill
  const n = sp.length; let bs = -1e9, at = 0, ox = 0, oz = 0;
  for (let k = 8; k <= 15; k++) { const a = Math.min(n - 3, ci + k), A = sp[Math.max(0, a - 1)], B = sp[Math.min(n - 1, a + 1)], C = sp[a], dl = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / dl, nz = (B.x - A.x) / dl;
    for (const s of [-1, 1]) { const px = C.x + nx * s * 15, pz = C.z + nz * s * 15, t = nearest(px, pz, 40), g = groundH(px, pz) - C.y, v = -(t ? Math.max(0, 30 - t.d) : 0) * 3 - Math.abs(g) * 0.8 + (g > 0 ? 1 : 0) - (k - 8) * 0.6; if (v > bs) { bs = v; at = a; ox = nx * s; oz = nz * s; } } }
  const C = sp[at];
  const frontD = 11, depth = 8, y0 = C.y + 0.25, fx = C.x + ox * frontD, fz = C.z + oz * frontD, cx = fx + ox * depth / 2, cz = fz + oz * depth / 2;
  const soft = (x0, z0, y, r) => ({ x: x0, z: z0, shape(x, z, h) { const q = Math.hypot(x - x0, z - z0); if (q >= r + 40) return h; const wide = Math.min(34, Math.max(6, Math.abs(h - y) * 2.2)), t = Math.min(1, Math.max(0, (q - r) / wide)); return keepTrail(x, z, h, y + (h - y) * t * t * (3 - 2 * t)); } });
  added.push(soft(cx, cz, y0, 10), { x: cx, z: cz, y: 0, r: 20, clear: true });
  const theta = Math.atan2(-ox, -oz), G = new THREE.Group(); G.position.set(fx, y0, fz); G.rotation.y = theta;
  const seed = Math.floor(Math.abs(fx * 7 + fz * 3)), props = {}, boards = {}, lamp = doorLamp(G, 0.8, 2.3, 3.0);
  // each kind of business is its own building, put up the first time you walk in
  const make = (k) => {
    const g = new THREE.Group(), K = new Kit(seed), T = KINDS[k], R = rng(seed + k.length), brick = [0xa85f48, 0x9a5a48, 0xb7795c, 0x8f4b3a][seed % 4], paintC = [0xcfd8d0, 0xe2d2b8, 0xb9c8cc, 0xe8e2cc][seed % 4]; G.add(g); parking(K, seed + k.length); let y = 4.12, z = 0.3, w = 6.2;
    if (k === 'lodging' || k === 'janet') {
      house(K, { w: 12, d: 8, col: k === 'janet' ? 0xe6d6a6 : paintC, roof: [0x5a5250, 0x6a3a30, 0x4c4f52][seed % 3], cross: seed % 2 === 0, door: k === 'janet' ? 0xb23a2e : 0x35624a }); y = 2.72; z = 0.06; w = 3.4; K.box('paint', DARK, w + 0.12, 0.58, 0.05, 0, y, z - 0.035); lampAt(K, 0.9, 2.55, -2.35);
      for (const [x, c, r] of k === 'janet' ? [[2.4, 0x2f7a3e, 0.2], [2.85, 0xb8703a, -0.1], [3.3, 0x2f7ab0, 0.3], [1.9, 0xb23a2e, 0.1], [-1.8, 0x6a4a8a, -0.3]] : [[2.2, 0x4d6b3a, 0.1], [2.65, 0x6a4a8a, -0.2]]) backpack(K, c, x, 0.56, -2.2, r, -0.14); K.prop('boots', -1.4, 0.47, -2.2, 0.6, 0.8); K.prop('boots', -2.1, 0.47, -2.15, 2, 0.8); K.prop('lantern', -4.6, 0.47, -0.6, 0, 1.2); K.prop('bucket', 1.4, 0, 0.9, 1, 0.9);
      K.prop('picnic', k === 'janet' ? -6.2 : 6.4, 0.02, 3.6, 0.2, 0.86); if (k === 'lodging') { const f = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeRotationY(0.5).setPosition(-7.4, -0.14, 2.6)); tentAt(K, 0xb8703a, 0); K.frame.copy(f); }
      if (k === 'janet') {                               // string lights, the sticker-covered van, trail magic
        for (let i = 0; i < 22; i++) { const x = -5.9 + i * 0.56; K.add('bulb', new THREE.SphereGeometry(0.045, 8, 6), 0xfff1c9, x, 2.86 - 0.12 * Math.sin((i % 7) / 6 * Math.PI), -0.1); }
        const f = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeRotationY(-2.15).setPosition(4.9, 0.02, 4.6)); carAt(K, 0xf2f2ec, 'van'); K.box('cloth', 0x3a5a2e, 0.75, 0.42, 1.0, 0.1, 2.35, -0.5, 0.2); K.box('cloth', 0x8a3a2e, 0.6, 0.34, 0.8, -0.2, 2.32, -1.6, -0.2); K.frame.copy(f);
        const V = new THREE.Group(); V.position.set(4.9, 0.02, 4.6); V.rotation.y = -2.15; g.add(V); for (const q of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.62), atmo(new THREE.MeshStandardMaterial({ map: stickers(), roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }), 'sign')); m.position.set(q * 1.012, 0.86, -0.1); m.rotation.y = q * Math.PI / 2; V.add(m); }
        K.box('paint', 0x2f6fb0, 0.95, 0.42, 0.5, -4.4, 0.1, 4.6, 0.3); K.box('paint', 0xf0f0ea, 0.98, 0.1, 0.53, -4.4, 0.35, 4.6, 0.3); K.prop('chair', -5, 0.02, 5.4, 2.6, 1); K.prop('chair', -7.6, 0.02, 4.9, 1.4, 1); K.prop('carton', -6.4, 0.55, 3.6, 0.4, 0.7);
      }
    } else {
      const fl = k === 'hub' || k === 'outfit' ? 2 : 1; shop(K, { w: 13, d: 8, fl, col: k === 'grocery' ? paintC : k === 'meal' ? 0xa34a3a : brick, wall: k === 'grocery' ? 'siding' : 'brick', awn: T.awn, base: k === 'meal' ? 0x9c2626 : k === 'outfit' ? 0x3a2f24 : 0x2f3a34, door: T.awn }); y = fl === 2 ? 4.4 : 4.14; w = 6.6; K.box('paint', DARK, w + 0.18, 1.06, 0.08, 0, y, z - 0.06); for (const x of [-2, 2]) lampAt(K, x, y + 0.6, 0.52);
      if (k === 'grocery' || k === 'hub') { for (let i = 0; i < 4; i++) { K.prop('crate', -5.7 + i * 0.95, 0.06, 1.5, Math.PI / 2 + 0.06 * i, 0.75); for (let j = 0; j < 14; j++) K.add('paint', new THREE.SphereGeometry(0.052, 7, 5), [0xb3261e, 0xd9a02e, 0x6f9a3a, 0xd9742a][i], -6.0 + i * 0.95 + R() * 0.62, 0.3 + R() * 0.05, 1.4 + R() * 0.24); } K.prop('trash', 5.4, 0.06, 1.0, 0.3); K.prop('propane', 4.5, 0.06, 0.8, 1); K.prop('propane', 4.1, 0.06, 1.05, 2); K.prop('handtruck', 5.95, 0.06, 0.7, 3.3); K.prop('milkcrate', 3.4, 0.06, 1.0, 0.2); K.prop('hydrant', -7.2, -0.13, 2.2, 0.5, 1.05); }
      if (k === 'outfit') { [0x2f6f8f, 0xb8703a, 0x4d6b3a, 0x8a3b2f].forEach((c, i) => backpack(K, c, -5.4 + i * 0.6, 0.16, 0.75, 0.05 * i, -0.14)); for (let i = 0; i < 3; i++) { K.loft('cpaint', [0xc8662a, 0x2f7ab0, 0xb23a3a][i], 24, 10, (u, v) => { const a = v * Math.PI * 2, q = Math.sin(Math.max(0.03, Math.min(0.97, u)) * Math.PI) ** 0.55; return [3.2 + i * 0.75 + Math.cos(a) * 0.3 * q, 0.05 + u * 3.3, 0.75 + Math.sin(a) * 0.17 * q - u * 0.35]; }); K.box('paint', 0x15171a, 0.28, 0.75, 0.05, 3.2 + i * 0.75, 1.55, 0.78, 0, -0.1); } K.prop('bench', 0.2 + 2.2, 0.06, 1.6, 0, 1); }
      if (k === 'meal') { for (const x of [-4.7, 3.4]) K.prop('picnic', x, 0.06, 2.5, Math.PI / 2 + 0.05, 0.8); K.prop('chair', -1.7, 0.06, 1.4, 0.5); K.prop('chair', 1.8, 0.06, 1.4, -0.5); K.prop('planter', -2.6, 0.06, 1.0, 0, 0.9); K.prop('planter', 2.6, 0.06, 1.0, 0, 0.9); K.prop('trash', 6, 0.06, 1.0, 0.3); }
    }
    K.build(mats(), g); boards[k] = signBoard(g, w, w === 3.4 ? 0.5 : 0.9, 0, y, z); return (props[k] = g);
  };
  const draw = (k) => {
    if (!KINDS[k]) k = 'hub'; const T = KINDS[k]; if (!props[k]) make(k); for (const p in props) props[p].visible = p === k;
    let t = (draw.label || name || T.icon).toUpperCase(); if (t.length > 34) t = t.slice(0, 33) + '…'; boards[k]([[t, 0.46, 0.4], [T.icon, 0.2, 0.77]], T.sign, T.ink);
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
    tick(n) { night(n); lamp.intensity = n * 11; },
    dispose() { scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  };
  draw('hub');
  return out;
}
