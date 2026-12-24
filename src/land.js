// The real land beside the trail, streamed in 5 km pieces (data/land/NNN.bin, made by tools/real/): 1 m USGS lidar thinned to 3 m cells within
// 60 m of the path, every tree crown seen in the aerial photos with its height, ground cover, what kind of woods, rock, coves and ridges;
// 22 m ground with forest height out to 1.4 km; 110 m ground with land cover and a 55 m colour picture out to 20 km (data/vista/x_y.bin); and the horizon,
// 0.005 degree ground with colour to 180 km, one degree a file (data/hz/x_y.bin). The last two come from tools/real/horizon.py.
// Everything answers NaN, null or -1 where nothing is loaded, and the game then falls back to its built-in land.
import { file } from './util.js';

export const SEC = 5000, NT = 19;                                   // metres of trail in a file; number of tree kinds
const FT = 16, FLA = 0.000027, FLO = 0.000036, MLA = 0.0002, MLO = 0.00026, GT = 50, GLA = 0.001, GLO = 0.0013;
export { MLA, MLO, GLA, GLO };
export const FARX = GLO * GT * 4, FARY = GLA * GT * 4;               // degrees a far file covers
const K = (x, y) => x * 4194304 + y;                                 // (x is negative here, so never clashes)
const fine = new Map(), mid = new Map(), far = new Map();            // tile key -> tile
const secs = new Map(), farF = new Map(), hzF = new Map(), busy = new Map();
export const land = { on: true, onload: null, onfar: null, onhz: null, count: 0, failed: 0 };
const [FARS, HZS] = __TILES__.split('|').map((l) => new Set(l.split(' ')));                    // the tiles that exist

const unz = async (r) => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
async function fetchBin(path) {
  const r = await fetch(file(path)); if (!r.ok) throw new Error(path + ' ' + r.status); const u = await unz(r), dv = new DataView(u.buffer), n = dv.getUint32(4, true);
  return { u, n, head: u[0] === 72 ? null : JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))), o: 8 + n };
}
// heights are stored as the error of a plane guess, low bytes first, then high bytes
function heights(u, o, n, T) {
  const tot = n * T * T, out = new Int16Array(tot);
  for (let i = 0; i < tot; i++) { const z = u[o + i] | (u[o + tot + i] << 8); out[i] = (z >>> 1) ^ -(z & 1); }
  for (let k = 0; k < n; k++) { const a = out.subarray(k * T * T, (k + 1) * T * T); for (let x = 1; x < T; x++) a[x] += a[x - 1]; for (let y = 1; y < T; y++) { a[y * T] += a[(y - 1) * T]; for (let x = 1; x < T; x++) a[y * T + x] += a[y * T + x - 1] + a[(y - 1) * T + x] - a[(y - 1) * T + x - 1]; } }
  return out;
}
const ints = (u, o, n) => new Int32Array(u.slice(o, o + n * 4).buffer);
function put(map, k, t) { const h = map.get(k); if (h) { h.refs++; return k; } t.refs = 1; map.set(k, t); return k; }
const drop = (map, k) => { const h = map.get(k); if (h && --h.refs <= 0) map.delete(k); };

function parse(i, { u, head: h, o }) {
  const { nf, nm, nt, ns, nx } = h, S = { i, h, f: [], m: [] }, FF = FT * FT, fx = ints(u, o, nf), fy = ints(u, o += nf * 4, nf), mx = ints(u, o += nf * 4, nm), my = ints(u, o += nm * 4, nm); o += nm * 4;
  const fh = heights(u, o, nf, FT); o += nf * FF * 2; const cov = u.subarray(o, o += nf * 64), cnt = u.subarray(o, o += nf), tx = u.subarray(o, o += nt), ty = u.subarray(o, o += nt), th = u.subarray(o, o += nt), tk = u.subarray(o, o += nt);
  const mh = heights(u, o, nm, FT); o += nm * FF * 2; const mc = u.subarray(o, o += nm * FF), mk = u.subarray(o, o += nm * FF);
  S.rock = u.slice(o, o += ns); S.cove = new Int8Array(u.slice(o, o += ns).buffer); S.bio = u.slice(o, o += ns); S.mix = u.slice(o, o += nx * NT); S.nx = nx;
  let q = 0;
  for (let k = 0; k < nf; k++) {
    q += cnt[k]; const a = q - cnt[k];
    S.f.push(put(fine, K(fx[k], fy[k]), { h: fh.slice(k * FF, (k + 1) * FF), c: cov.slice(k * 64, (k + 1) * 64), tx: tx.slice(a, q), ty: ty.slice(a, q), th: th.slice(a, q), tk: tk.slice(a, q) }));
  }
  for (let k = 0; k < nm; k++) S.m.push(put(mid, K(mx[k], my[k]), { h: mh.slice(k * FF, (k + 1) * FF), c: mc.slice(k * FF, (k + 1) * FF), k: mk.slice(k * FF, (k + 1) * FF) }));
  secs.set(i, S); return S;
}
function load(i) {
  if (secs.has(i)) return Promise.resolve(secs.get(i)); if (busy.has(i)) return busy.get(i);
  const p = fetchBin(`data/land/${String(i).padStart(3, '0')}.bin`).then((b) => { busy.delete(i); const S = parse(i, b); land.count++; land.onload?.(S.h.s0, S.h.s0 + SEC, S); return S; }, () => { land.failed++; setTimeout(() => busy.delete(i), 15000); return null; });
  busy.set(i, p); return p;
}
const NSEC = Math.ceil(2197.9 * 1609.344 / SEC), at = (s) => Math.max(0, Math.min(NSEC - 1, Math.floor(s / SEC)));
// keep the pieces round this point loaded; resolves when they are in
export function want(s, lat, lon, reach = 2600) {
  if (!land.on) return Promise.resolve(); const a = at(s - reach), b = at(s + reach), L = [];
  for (let i = a; i <= b; i++) L.push(load(i));
  for (const [i, S] of secs) if (i < a || i > b) { S.f.forEach((k) => drop(fine, k)); S.m.forEach((k) => drop(mid, k)); secs.delete(i); }
  if (lat) {
    const fx = Math.floor(lon / FARX), fy = Math.floor(lat / FARY);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) L.push(loadFar(fx + x, fy + y));
    for (const [k, F] of farF) if (Math.max(Math.abs(F.x - fx), Math.abs(F.y - fy)) > 2) { F.keys.forEach((q) => far.delete(q)); F.pic?.close?.(); farF.delete(k); }
    const hx = Math.floor(lon), hy = Math.floor(lat); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) loadHz(hx + x, hy + y);      // the horizon comes when it comes: nobody waits for it
    for (const [k, F] of hzF) if (Math.abs(F.x - hx) > 3 || Math.abs(F.y - hy) > 3) { F.pic?.close?.(); hzF.delete(k); }
  }
  return Promise.all(L);
}
const pic = (u) => createImageBitmap(new Blob([u], { type: 'image/webp' })).catch(() => null);
function loadFar(x, y) {
  const id = x + '_' + y; if (farF.has(id)) return farF.get(id).wait; if (!FARS.has(id)) return; const F = { x, y, keys: [], pic: null };
  F.wait = fetchBin(`data/vista/${id}.bin`).then(async ({ u, head: { n, c }, o }) => {
    const tx = ints(u, o, n), ty = ints(u, o + n * 4, n); o += n * 8; const h = heights(u, o, n, GT), G = GT * GT; o += n * G * 2; const k0 = o; o += n * G; F.pic = await pic(u.slice(o, o + c));
    for (let k = 0; k < n; k++) { const q = K(tx[k], ty[k]); far.set(q, { h: h.subarray(k * G, (k + 1) * G), k: u.slice(k0 + k * G, k0 + (k + 1) * G) }); F.keys.push(q); } F.ok = true; land.onfar?.(F);
  }, () => {}); farF.set(id, F); return F.wait;
}
function loadHz(x, y) {
  const id = x + '_' + y; if (hzF.has(id)) return hzF.get(id).wait; if (!HZS.has(id)) return; const F = { x, y, h: null, k: null, pic: null };
  F.wait = fetchBin(`data/hz/${id}.bin`).then(async ({ u, n, o }) => { F.pic = await pic(u.slice(8, 8 + n)); F.k = u.slice(o + 80000, o + 120000); F.h = heights(u, o, 1, 200); land.onhz?.(F); }, () => {}); hzF.set(id, F); return F.wait;
}
export const farFile = (x, y) => farF.get(x + '_' + y), hzFile = (x, y) => hzF.get(x + '_' + y);
export const hzWood = (lat, lon) => { const X = Math.floor(lon * 200), Y = Math.floor(lat * 200), a = Math.floor(X / 200), b = Math.floor(Y / 200), t = hzF.get(a + '_' + b); return t?.k ? t.k[(Y - b * 200) * 200 + X - a * 200] : 0; };      // 0..255: how wooded
export const ready = (s) => secs.has(at(s));
const sec = (s) => secs.get(at(s));

function bil(map, T, q, dla, dlo, lat, lon) {
  const gx = lon / dlo, gy = lat / dla, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, tx = Math.floor(x / T), ty = Math.floor(y / T), a = map.get(K(tx, ty)); if (!a) return NaN;
  const i = x - tx * T, j = y - ty * T; let v00 = a.h[j * T + i], v10, v01, v11;
  if (i < T - 1 && j < T - 1) { v10 = a.h[j * T + i + 1]; v01 = a.h[(j + 1) * T + i]; v11 = a.h[(j + 1) * T + i + 1]; }
  else { const g = (X, Y) => { const t = map.get(K(Math.floor(X / T), Math.floor(Y / T))); return t ? t.h[(Y - Math.floor(Y / T) * T) * T + X - Math.floor(X / T) * T] : NaN; }; v10 = g(x + 1, y); v01 = g(x, y + 1); v11 = g(x + 1, y + 1); }
  return ((v00 + (v10 - v00) * fx) * (1 - fy) + (v01 + (v11 - v01) * fx) * fy) * q;
}
export const fineH = (lat, lon) => bil(fine, FT, 0.1, FLA, FLO, lat, lon);
export const midH = (lat, lon) => bil(mid, FT, 0.5, MLA, MLO, lat, lon);
export const farH = (lat, lon) => bil(far, GT, 2, GLA, GLO, lat, lon);
const cell = (map, T, dla, dlo, lat, lon, f) => { const x = Math.floor(lon / dlo), y = Math.floor(lat / dla), t = map.get(K(Math.floor(x / T), Math.floor(y / T))); return t ? t[f][(y - Math.floor(y / T) * T) * T + x - Math.floor(x / T) * T] : -1; };
export const canopy = (lat, lon) => cell(mid, FT, MLA, MLO, lat, lon, 'c');           // height of the forest there, metres
export const cover = (lat, lon) => cell(mid, FT, MLA, MLO, lat, lon, 'k');            // 10 woods 20 shrubs 30 grass 40 crops 50 built 60 bare 80 water 90 marsh
// 0 on land to 1 on open water, smooth across the 22 m cells
export function waterK(lat, lon) {
  const gx = lon / MLO - 0.5, gy = lat / MLA - 0.5, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, w = (i, j) => { const tx = Math.floor(i / FT), ty = Math.floor(j / FT), t = mid.get(K(tx, ty)); return t && t.k[(j - ty * FT) * FT + i - tx * FT] === 80 ? 1 : 0; };
  const a = w(x, y), b = w(x + 1, y), c = w(x, y + 1), d = w(x + 1, y + 1); return a + b + c + d ? (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy : 0;
}
export function hzH(lat, lon) {
  const gx = lon * 200, gy = lat * 200, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, g = (X, Y) => { const tx = Math.floor(X / 200), ty = Math.floor(Y / 200), t = hzF.get(tx + '_' + ty); return t?.h ? t.h[(Y - ty * 200) * 200 + X - tx * 200] : NaN; };
  return ((g(x, y) * (1 - fx) + g(x + 1, y) * fx) * (1 - fy) + (g(x, y + 1) * (1 - fx) + g(x + 1, y + 1) * fx) * fy) * 2;
}

export const farCover = (lat, lon) => { const v = cell(far, GT, GLA, GLO, lat, lon, 'k'); return v < 0 ? -1 : (v & 15) * 10; };
// woods beyond the 22 m cells, from the 110 m map: metres of canopy, or -1 where nothing is known
export const farCanopy = (lat, lon) => { const k = farCover(lat, lon); return k < 0 ? -1 : k === 10 ? 15 + 6 * Math.sin(lat * 900) * Math.cos(lon * 700) : k === 90 ? 6 : 0; };
export const farEver = (lat, lon) => { const v = cell(far, GT, GLA, GLO, lat, lon, 'k'); return v > 0 && v & 16 ? 1 : 0; };      // spruce and fir
// ground right beside the trail: class (0 woods 1 grass 2 bare or rock 3 water 4 shrubs) * 32 + canopy height, or -1
export function ground(lat, lon) { const gx = lon / (FT * FLO), gy = lat / (FT * FLA), x = Math.floor(gx), y = Math.floor(gy), t = fine.get(K(x, y)); return t ? t.c[Math.floor((gy - y) * 8) * 8 + Math.floor((gx - x) * 8)] : -1; }
// every tree the photos show inside this box: fn(lat, lon, height, kind)
export function trees(la0, lo0, la1, lo1, fn) {
  for (let x = Math.floor(lo0 / (FT * FLO)); x <= Math.floor(lo1 / (FT * FLO)); x++) for (let y = Math.floor(la0 / (FT * FLA)); y <= Math.floor(la1 / (FT * FLA)); y++) {
    const t = fine.get(K(x, y)); if (!t) continue; const n = t.tx.length;
    for (let j = 0; j < n; j++) { const lo = (x + (t.tx[j] + 0.5) / 128) * FT * FLO, la = (y + (t.ty[j] + 0.5) / 128) * FT * FLA; if (lo >= lo0 && lo < lo1 && la >= la0 && la < la1) fn(la, lo, t.th[j], t.tk[j]); }
  }
}
const st = (f, s) => { const S = sec(s); if (!S) return null; return S[f][Math.max(0, Math.min(S[f].length - 1, Math.floor((s - S.h.s0) / 20)))]; };
export const rockAt = (s) => st('rock', s), coveAt = (s) => st('cove', s);
export const BIO = ['hardwood', 'rhodo', 'laurel', 'sprucefir', 'pine', 'bald', 'alpine', 'ledge'];
export const bioAt = (s) => { const v = st('bio', s); return v === null ? null : BIO[v]; };
// the share of each kind of tree in these woods (0..1 each), from the Forest Service species maps
export function mixAt(s) { const S = sec(s); if (!S) return null; const k = Math.max(0, Math.min(S.nx - 1, Math.floor((s - S.h.s0) / 200))), o = []; for (let i = 0; i < NT; i++) o.push(S.mix[k * NT + i] / 255); return o; }
export const roadsIn = (s) => sec(s)?.h.roads || [];
