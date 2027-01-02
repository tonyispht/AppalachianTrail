// Real trail data: NPS/ATC centerline, published shelter mileages, and public elevation tiles.
import META from '../data/trail.json';
import * as LAND from './land.js';
import FEAT from '../data/features.json';
META.shelters = META.shelters.filter((h) => !(h.m > 470.12 && h.m < 471.12));      // The Place, in Damascus, is a hostel on the town street now (src/damascus.js)
{ const F = new Map(FEAT.shelters.map((x) => [x[0], x])); for (const h of META.shelters) { const f = F.get(h.m); if (f) { h.side = f[1]; h.away = f[2]; } } }   // which side of the trail it really stands on, and how many metres off
export { META };
export const MI = 1609.344;
export const TOTAL_M = META.total * MI;

async function gunzip(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const s = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

let LAT, LON, ELE, NEAR, FAR;

class Dem {
  constructor(cfg, head, raw) {
    Object.assign(this, cfg);
    const h = new Int32Array(head.buffer, 0, head.length >> 2), n = h[0], T = cfg.T, total = n * T * T;
    const data = new Int16Array(total);
    for (let i = 0; i < total; i++) { const z = raw[i] | (raw[total + i] << 8); data[i] = (z >>> 1) ^ -(z & 1); }
    this.map = new Map();
    for (let k = 0; k < n; k++) {
      const a = data.subarray(k * T * T, (k + 1) * T * T);
      for (let x = 1; x < T; x++) a[x] += a[x - 1];
      for (let y = 1; y < T; y++) {
        a[y * T] += a[(y - 1) * T];
        for (let x = 1; x < T; x++) a[y * T + x] += a[y * T + x - 1] + a[(y - 1) * T + x] - a[(y - 1) * T + x - 1];
      }
      this.map.set(h[1 + k * 2] * 100000 + h[2 + k * 2], a);
    }
  }
  cell(ix, iy) {
    const T = this.T, tx = Math.floor(ix / T), ty = Math.floor(iy / T);
    const a = this.map.get(tx * 100000 + ty);
    return a === undefined ? NaN : a[(iy - ty * T) * T + ix - tx * T] * this.q;
  }
  at(lat, lon) {
    const gx = lon / this.dlon, gy = lat / this.dlat, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y;
    const a = this.cell(x, y), b = this.cell(x + 1, y), c = this.cell(x, y + 1), d = this.cell(x + 1, y + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
}

export async function loadData(B) {
  const [path, nh, nd, fh, fd] = await Promise.all([B.path, B.nearHead, B.near, B.farHead, B.far].map(gunzip));
  // one point every META.step (5) metres: second differences of latitude, longitude (1e-6 degrees) and height (5 cm)
  const n = META.n; LAT = new Float64Array(n); LON = new Float64Array(n); ELE = new Float32Array(n);
  [LAT, LON, ELE].forEach((A, q) => { const o = q * 2 * n, k = q === 2 ? 20 : 1e6; let v = META.base[q], d = 0; for (let i = 0; i < n; i++) { const z = path[o + i] | (path[o + n + i] << 8); d += (z >>> 1) ^ -(z & 1); v += d; A[i] = v / k; } });
  // Damascus: the mapped line wobbles a few metres either side of the sidewalk it follows; draw it straight down Laurel Avenue
  { const i0 = Math.round(470.6 * MI / META.step), i1 = Math.round(471.02 * MI / META.step), n = Math.round(40 * (8 / META.step) ** 2); for (const A of [LAT, LON]) for (let k = 0; k < n; k++) { let p = A[i0]; for (let i = i0 + 1; i < i1; i++) { const c = A[i]; A[i] = (p + 2 * c + A[i + 1]) / 4; p = c; } }
    const j0 = i0 + Math.round(80 / META.step), j1 = i0 + Math.round(180 / META.step); for (const A of [LAT, LON]) { const d = (A[j1] - A[j0]) / (j1 - j0); for (let i = i0 + 1; i < j0; i++) A[i] += (A[j0] - d * (j0 - i) - A[i]) * (i === i0 + 1 ? 0.6 : 1); } }
  NEAR = new Dem(META.near, nh, nd);
  FAR = new Dem(META.far, fh, fd);
}

const idx = (s) => Math.max(0, Math.min(META.n - 1.001, s / META.step));
function cr(A, s) { // Catmull-Rom
  const x = idx(s), i = Math.floor(x), t = x - i, n = META.n - 1;
  const p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[Math.min(n, i + 1)], p3 = A[Math.min(n, i + 2)];
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
export const latAt = (s) => cr(LAT, s);
export const lonAt = (s) => cr(LON, s);
export const eleAt = (s) => cr(ELE, s);
// metres of real ground per metre of `s`, over s-r .. s+r. The line was smoothed after its points were laid, so they are not evenly spaced: in bends 10-60% too
// close, and at Springer 2.5 times too far apart. Anything that moves a body along the trail must divide by this, or it speeds up and slows down by itself.
export function stretchAt(s, r = 6) {
  const a = Math.max(0, s - r), b = Math.min((META.n - 1.001) * META.step, s + r), n = Math.max(2, Math.ceil((b - a) / 3)), ky = 110950, kx = 111320 * Math.cos(latAt(s) * Math.PI / 180);
  let L = 0, y = latAt(a), x = lonAt(a); for (let i = 1; i <= n; i++) { const q = a + (b - a) * i / n, y1 = latAt(q), x1 = lonAt(q); L += Math.hypot((y1 - y) * ky, (x1 - x) * kx); y = y1; x = x1; }
  return b - a < 1 ? 1 : Math.max(0.12, Math.min(3, L / (b - a)));
}
export const gradeAt = (s) => { const a = Math.max(0, s - 15), b = Math.min((META.n - 1.001) * META.step, s + 15); return (eleAt(b) - eleAt(a)) / Math.max(10, (b - a) * stretchAt((a + b) / 2, (b - a) / 2)); };

// Heights are drawn true to scale (VEX 1): with 1 m lidar the steep pitches are really in the ground. (Until December 2026 the ground came
// from 110 m cells that smoothed them away, and was drawn 1.6 times taller to make up for it.)
export const VEX = 1;
let datum = 0;
export const rY = (e) => datum + (e - datum) * VEX;        // true elevation -> scene height
export const trueY = (y) => datum + (y - datum) / VEX;     // scene height -> true elevation
const farRaw = (lat, lon) => { let h = LAND.farH(lat, lon); if (h === h) return h; h = FAR.at(lat, lon); if (h === h) return h; h = LAND.hzH(lat, lon); return h === h ? h : 200; };
export function demNear(lat, lon) {
  let h = LAND.midH(lat, lon); if (h !== h) h = NEAR.at(lat, lon);
  return rY(Number.isNaN(h) ? farRaw(lat, lon) : h);
}
// the 3 m lidar ground beside the trail (NaN away from it)
export const demFine = (lat, lon) => rY(LAND.fineH(lat, lon));
export function demFar(lat, lon) { return rY(farRaw(lat, lon)); }

// Local flat frame in metres: x east, z south, y elevation
export const frame = { lat0: 34.6, lon0: -84.2, kx: 91600, kz: 110950, id: 0 };
export function setFrame(s) {
  frame.lat0 = latAt(s); frame.lon0 = lonAt(s);
  frame.kx = 111320 * Math.cos(frame.lat0 * Math.PI / 180);
  datum = eleAt(s);
  frame.id++;
}
// a frame round a spot away from the trail (a bird that has flown off)
export function setFrameAt(s, lat, lon) { setFrame(s); frame.lat0 = lat; frame.lon0 = lon; frame.kx = 111320 * Math.cos(lat * Math.PI / 180); }
// the nearest point of the whole trail to any place on the map: [metres along it, metres away]
export function nearestS(lat, lon) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), kz = 110950, d2 = (i) => ((LON[i] - lon) * kx) ** 2 + ((LAT[i] - lat) * kz) ** 2; let b = 0, bd = 1e18; for (let i = 0; i < META.n; i += 40) { const d = d2(i); if (d < bd) { bd = d; b = i; } }
  for (let i = Math.max(0, b - 40), e = Math.min(META.n - 1, b + 40); i <= e; i++) { const d = d2(i); if (d < bd) { bd = d; b = i; } } return [b * META.step, Math.sqrt(bd)];
}
export const latOf = (z) => frame.lat0 - z / frame.kz;
export const lonOf = (x) => frame.lon0 + x / frame.kx;
// a footbridge is straight where the mapped line bends: while on it, everybody walks the deck (bridges.js). Without this the walker stepped off the side halfway (AT-30)
export const decks = [];
// where the way is only as wide as its boards (a boardwalk, a footbridge): [from, to, half the width], metres along the trail, filled by bridges.js.
// lane(s, off): how far to the side of the path somebody may really walk there. Everybody but you used to walk beside the boards, in the bog (AT-51)
export const narrow = [];
export function addNarrow(list) { narrow.length = 0; narrow.push(...list.filter((q) => q[2] < 1.3).sort((a, b) => a[0] - b[0])); }
export function lane(s, off) {
  let a = 0, b = narrow.length; while (a < b) { const c = (a + b) >> 1; if (narrow[c][0] < s + 4) a = c + 1; else b = c; }
  let room = Math.abs(off); for (let i = a - 1; i >= 0 && i > a - 5; i--) { const [s0, s1, half] = narrow[i]; room = Math.min(room, Math.max(0, half - 0.16) + Math.max(0, s0 - s - 1, s - s1 - 1) * 0.35); }
  return Math.sign(off) * room;
}
export function pathPos(s, out) {
  out.x = (lonAt(s) - frame.lon0) * frame.kx;
  out.z = -(latAt(s) - frame.lat0) * frame.kz;
  out.y = rY(eleAt(s));
  for (const k of decks) if (s > k.s0 && s < k.s1 && k.frame === frame.id) { const u = (s - k.s0) / (k.s1 - k.s0) * (k.P.length - 1), i = Math.floor(u), a = k.P[i], b = k.P[i + 1]; out.x = a.x + (b.x - a.x) * (u - i); out.z = a.z + (b.z - a.z) * (u - i); break; }
  return out;
}

export function stateAt(mi) {
  let s = 'GA';
  for (const [m, st] of META.states) if (mi >= m) s = st; else break;
  return s;
}
