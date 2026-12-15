// Painting in the body's UV space. Every texel knows where it sits on a neutral body (position, normal,
// limb and distance along it), so clothes, skin, faces and tattoos are painted with 3D rules and fit every body.
import * as THREE from 'three';
import { people, bodyNormals } from './body.js';

const maps = new Map();
// per-texel body coordinates for one resolution, built once
export function texels(res) {
  if (maps.has(res)) return maps.get(res);
  const D = people(), P = D.neutral, N = bodyNormals(P), F = D.feat;
  const owner = new Int32Array(res * res).fill(-1), b1 = new Float32Array(res * res), b2 = new Float32Array(res * res);
  const uv = D.uv, tri = D.tri;
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    const ax = uv[a * 2] * res, ay = (1 - uv[a * 2 + 1]) * res, bx = uv[b * 2] * res, by = (1 - uv[b * 2 + 1]) * res, cx = uv[c * 2] * res, cy = (1 - uv[c * 2 + 1]) * res;
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(res - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(res - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / det, w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / det, w0 = 1 - w1 - w2;
      if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
      const k = y * res + x; owner[k] = t; b1[k] = w1; b2[k] = w2;
    }
  }
  const idx = []; for (let k = 0; k < owner.length; k++) if (owner[k] >= 0) idx.push(k);
  const n = idx.length, T = { res, n, idx: Int32Array.from(idx) };
  for (const key of ['x', 'y', 'z', 'nx', 'ny', 'nz', 's', 'ca', 'sa']) T[key] = new Float32Array(n);
  T.ch = new Uint8Array(n); T.v = new Uint16Array(n);
  const m = D.map;
  for (let i = 0; i < n; i++) {
    const k = idx[i], t = owner[k], w1 = b1[k], w2 = b2[k], w0 = 1 - w1 - w2;
    const va = m[tri[t]], vb = m[tri[t + 1]], vc = m[tri[t + 2]];
    const L = (A, o) => w0 * A[va * 3 + o] + w1 * A[vb * 3 + o] + w2 * A[vc * 3 + o];
    T.x[i] = L(P, 0); T.y[i] = L(P, 1); T.z[i] = L(P, 2);
    let nx = L(N, 0), ny = L(N, 1), nz = L(N, 2); const l = Math.hypot(nx, ny, nz) || 1; T.nx[i] = nx / l; T.ny[i] = ny / l; T.nz[i] = nz / l;
    // which limb: the one with the most skin weight here, so borders between limbs run smoothly
    let bc = 0, bw = -1;
    for (let c = 0; c < 6; c++) { const w = w0 * F.gw[va * 6 + c] + w1 * F.gw[vb * 6 + c] + w2 * F.gw[vc * 6 + c]; if (w > bw) { bw = w; bc = c; } }
    let near = w0 >= w1 && w0 >= w2 ? va : w1 >= w2 ? vb : vc;
    for (const v of [va, vb, vc]) if (F.chain[v] === bc) { near = v; break; }
    T.ch[i] = bc; T.v[i] = near;
    // limb values only blend between vertices of the same limb
    const same = (v) => F.chain[v] === F.chain[near];
    let ws = 0, s = 0, ca = 0, sa = 0;
    for (const [v, w] of [[va, w0], [vb, w1], [vc, w2]]) if (same(v)) { ws += w; s += w * F.s[v]; ca += w * Math.cos(F.ang[v]); sa += w * Math.sin(F.ang[v]); }
    T.s[i] = s / ws; const al = Math.hypot(ca, sa) || 1; T.ca[i] = ca / al; T.sa[i] = sa / al;
  }
  maps.set(res, T);
  return T;
}

// run fn for every texel; fn(i, T, out) writes [r,g,b,a] (0..255) into out, or returns false to leave it empty
export function paint(res, fn, opts = {}) {
  const T = texels(res), c = document.createElement('canvas'); c.width = c.height = res;
  const g = c.getContext('2d'), img = g.createImageData(res, res), d = img.data, out = [0, 0, 0, 255];
  for (let i = 0; i < T.n; i++) {
    out[3] = 255;
    if (fn(i, T, out) === false) continue;
    const k = T.idx[i] * 4; d[k] = out[0]; d[k + 1] = out[1]; d[k + 2] = out[2]; d[k + 3] = out[3];
  }
  dilate(d, res, opts.alpha ? 2 : 4);
  g.putImageData(img, 0, 0);
  return c;
}
// spread painted texels into the gaps between UV islands so filtering never picks up black
function dilate(d, res, passes) {
  const filled = new Uint8Array(res * res);
  for (let k = 0; k < res * res; k++) filled[k] = d[k * 4 + 3] > 0 ? 1 : 0;
  for (let p = 0; p < passes; p++) {
    const add = [];
    for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
      const k = y * res + x; if (filled[k]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= res || Y >= res) continue;
        const j = Y * res + X; if (filled[j] === 1) { add.push(k, j); break; }
      }
    }
    for (let i = 0; i < add.length; i += 2) { const k = add[i], j = add[i + 1]; for (let c = 0; c < 4; c++) d[k * 4 + c] = d[j * 4 + c]; filled[k] = 2; }
    for (let k = 0; k < res * res; k++) if (filled[k] === 2) filled[k] = 1;
  }
}
export function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/* ---------- tiling detail normal maps ---------- */
const details = {};
export function detail(kind) {
  if (details[kind]) return details[kind];
  const R = 128, h = new Float32Array(R * R), rnd = mulberry(kind.length * 977 + kind.charCodeAt(0));
  const H = (x, y) => h[((y % R + R) % R) * R + ((x % R + R) % R)];
  const blur = (n) => { for (let p = 0; p < n; p++) { const o = Float32Array.from(h); for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) h[y * R + x] = (o[y * R + x] * 4 + o[y * R + ((x + 1) % R)] + o[y * R + ((x + R - 1) % R)] + o[((y + 1) % R) * R + x] + o[((y + R - 1) % R) * R + x]) / 8; } };
  if (kind === 'skin') { for (let i = 0; i < R * R; i++) h[i] = rnd(); blur(1); for (let i = 0; i < 90; i++) { const x = rnd() * R | 0, y = rnd() * R | 0; h[y * R + x] -= 1.6; } blur(1); }
  else if (kind === 'ripstop') { for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) h[y * R + x] = (x % 32 === 0 || y % 32 === 0 ? 0.5 : 0) + rnd() * 0.3; blur(1); }
  else if (kind === 'twill') { for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) h[y * R + x] = (((x + y) % 6) < 3 ? 0.8 : 0) + rnd() * 0.2; blur(1); }
  else if (kind === 'knit') { for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) h[y * R + x] = Math.abs(Math.sin((x % 8) / 8 * Math.PI + (y % 16 < 8 ? 0.4 : -0.4) * (x % 8 < 4 ? 1 : -1))) + rnd() * 0.25; blur(1); }
  else if (kind === 'fleece') { for (let i = 0; i < R * R; i++) h[i] = rnd(); blur(2); }
  else if (kind === 'mesh') { for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const u = (x % 8) - 4, v = (y % 8) - 4; h[y * R + x] = Math.hypot(u, v) < 2.4 ? 0 : 1; } blur(1); }
  else if (kind === 'leather') { for (let i = 0; i < R * R; i++) h[i] = rnd(); blur(1); for (let i = 0; i < 300; i++) { const x = rnd() * R | 0, y = rnd() * R | 0; h[y * R + x] += 1.4; } blur(2); }
  else if (kind === 'hair') { for (let x = 0; x < R; x++) { const v = rnd(); for (let y = 0; y < R; y++) h[y * R + x] = v + rnd() * 0.1; } }
  else { for (let i = 0; i < R * R; i++) h[i] = rnd(); blur(1); }
  const c = document.createElement('canvas'); c.width = c.height = R;
  const g = c.getContext('2d'), img = g.createImageData(R, R), strength = { skin: 1.2, ripstop: 0.6, twill: 1.6, knit: 3, fleece: 2.5, mesh: 3, leather: 2, hair: 2.5 }[kind] || 1.5;
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (y * R + x) * 4;
    img.data[k] = (-dx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return (details[kind] = t);
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
