// The wardrobe: hair, beards, brows, clothes, hats and shoes made by the MakeHuman community (names and licences in wardrobe.json),
// tied to the same body this game uses. tools/wardrobe/ turns the originals into assets/people/*.
// Every vertex of an item follows up to four body vertices plus an offset, so one mesh fits every body, face and age.
// Items load on demand. The game runs without them: person.js then falls back to clothes cut from the body itself.
import * as THREE from 'three';
import CAT from './wardrobe.json';
import { people } from './body.js';
import { file } from '../util.js';
import { wantsSculpt, sculptReady, fetchSculpt } from './sculpt.js';
import { fineReady, fetchFine } from './fineskin.js';

// made out of another item: the same mesh, trimmed or stretched (see dress.js)
const FROM = {
  't-crop': ['t-tee', { label: 'Short tee', hem: 0.1, like: 'crop' }],
  'p-capri': ['p-trek', { label: 'Capris', leg: 0.58, like: 'capri' }],
  'p-cutoffs': ['p-jeans', { label: 'Cut-off jeans', leg: -0.52, like: 'shorts' }],
  'b-long': ['b-scruffy', { label: 'Long beard', long: 1.7 }],
  'b-wizard': ['b-scruffy', { label: 'Wizard beard', long: 3.1 }]
};
for (const id of ['t-work', 't-field', 'c-bowler', 'c-ranger', 'c-tophat', 'c-trilby']) if (CAT[id]) CAT[id].zoned = 1;      // has a part that takes the second colour
if (CAT['t-work']) CAT['t-work'].hem = -0.05;                          // its long shirt tail, cut level
for (const [id, [base, o]] of Object.entries(FROM)) if (CAT[base]) CAT[id] = { ...CAT[base], ...o, base };
for (const e of Object.values(CAT)) if (e.born) e.photo = 1;             // these have colours of their own too
export const ITEMS = CAT;
const got = new Map(), wait = new Map(), texs = new Map(), failed = new Map();
export const known = (id) => !!id && Object.prototype.hasOwnProperty.call(CAT, id);
export const item = (id) => got.get(id) || null;
export const labels = (slot, pre) => Object.fromEntries(Object.entries(CAT).filter(([, e]) => e.slot === slot).map(([k, e]) => [k.slice(pre.length), e.label]));

/* ---------- what a look needs ---------- */
const PRE = { hair: 'h-', beard: 'b-', top: 't-', bottom: 'p-', shoes: 's-', hat: 'c-', glasses: 'g-', ears: 'j-', pierce: 'j-', neck: 'j-', wrist: 'j-', mask: 'j-', hip: 'j-', nails: 'n-' };
// close-fitting and short things are made for grown-ups; under 18 the plainer cousin is worn instead
export const GROWN = { 't-tank': 't-tee', 't-gym': 't-tee', 't-singlet': 't-tee', 't-crop': 't-tee', 't-ruffle': 't-tee', 't-paisley': 't-tee', 't-blouse': 't-long', 'p-tights': 'p-trek', 'p-skinny': 'p-faded', 'p-run': 'p-trail', 'p-denim': 'p-walk', 'p-cutoffs': 'p-walk', 'p-frayed': 'p-walk' };
// the same for everything that came from Born To Live: grown-up clothes, except the plain ones named here
const PLAIN = 't-longsleevetee t-vnecktee t-stripedtee t-raglantee t-henley t-flannelshirt t-sweatshirt t-basic t-bike t-rider p-straightjeans p-chinos p-joggers p-trackpants p-camotrousers p-gymshorts p-chinoshorts p-boardshorts p-cargos'.split(' ');
for (const [k, e] of Object.entries(CAT)) if ((e.born || e.fine) && !PLAIN.includes(k) && (e.slot === 'top' || e.slot === 'bottom')) GROWN[k] = e.slot === 'top' ? 't-tee' : 'p-walk';
// lips parted far enough to see teeth
export const mouthOpen = (look) => { const s = look.sculpt; return !!s && ['x-mouth-open', 'x-mouth-part-later', 'x-mouth-corner-puller', 'x-mouth-depression', 'mouth-lowerlip-middle', 'chin-jaw-drop'].reduce((a, k) => a + (s[k] || 0), 0) > 0.04; };
export function wants(look) {
  const kid = (look.age ?? 30) < 18, o = {}, put = (slot, key) => { let id = key && PRE[slot] + key; if (kid && GROWN[id]) id = GROWN[id]; if (known(id) && CAT[id].slot === slot) o[slot] = id; };
  const bare = (k) => !k || k === 'none', head = CAT['c-' + look.hat?.kind]?.cover || CAT['t-' + look.top?.kind]?.cover;
  if (!head) put('hair', look.hair?.style); if (look.sex !== 'f' && head !== 2) put('beard', look.beard?.style);
  // nobody hikes undressed: a bare chest is for grown men, and there is always something below the waist
  put('top', bare(look.top?.kind) ? (kid ? 'tee' : look.sex === 'f' ? 'sporty' : null) : look.top.kind); if (!CAT[o.top]?.whole) put('bottom', bare(look.bottom?.kind) ? (kid ? 'walk' : look.sex === 'f' ? 'sporty' : 'boxerbriefs') : look.bottom.kind);
  if (!bare(look.shoes?.kind)) put('shoes', look.shoes.kind); if (look.nails && look.nails.kind !== 'none' && !kid && !look.gloves) put('nails', look.nails.kind); if (mouthOpen(look) && !kid) { o.teeth = 'x-teeth'; o.tongue = 'x-tongue'; } put('hat', look.hat?.kind); put('glasses', look.glasses?.style);
  put('ears', look.earrings); for (const s of ['pierce', 'neck', 'wrist', 'mask', 'hip']) put(s, look[s]);
  if (look.brows !== 'none' && known('e-' + look.brows)) o.brows = 'e-' + look.brows;
  if (look.sk?.brow && look.brows !== 'none' && known('e-s' + look.sk.brow)) o.fbrows = 'e-s' + look.sk.brow;
  if (look.sk?.stache && look.sex !== 'f' && known('b-walrus') && look.beard?.style !== 'walrus' && !kid) o.stache = 'b-walrus';
  if (look.lashes !== 'none' && known('l-' + (look.lashes || 1))) o.lashes = 'l-' + (look.lashes || 1);
  return o;
}
// which photo skins this person mixes: a base by sex and tone, and the two ages either side
export function skinFiles(look) {
  const c = new THREE.Color(look.skin || '#d9a07c'), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, dark = l < 0.15, age = look.age ?? 30, base = `skin-${look.sex === 'f' ? 'f' : 'm'}${dark ? 'dark' : 'light'}`;
  const a = age < 30 ? [1, 1, 0] : age < 50 ? [1, 2, (age - 30) / 20] : age < 72 ? [2, 3, (age - 50) / 22] : [3, 3, 0];
  return { a: `${base}${a[0]}.webp`, b: `${base}${a[1]}.webp`, mix: a[2], k: dark ? 0.2 : 0.45 };
}
const SKIN_BITS = ['skin-mask.webp', 'skin-lips.webp', 'skin-n.webp', 'eye.webp'];
const pictures = (look) => { const s = skinFiles(look); return [...new Set([s.a, s.b, ...SKIN_BITS])]; };
export const ready = (look) => Object.values(wants(look)).every((id) => got.has(id) || gone(id)) && pictures(look).every((f) => texs.get(f)?.tex || gone(f)) && (!wantsSculpt(look) || sculptReady()) && (!look.sk || fineReady(look));
export const prepare = (look) => Promise.all([...Object.values(wants(look)).map(load), ...pictures(look).map(picture), ...(wantsSculpt(look) ? [fetchSculpt()] : []), ...(look.sk ? [fetchFine(look)] : [])]);
const gone = (k) => { const n = failed.get(k); return n && performance.now() - n < 60000; };          // could not be had a moment ago: do not wait for it

/* ---------- loading ---------- */
function parse(raw) {
  const n = new DataView(raw.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), at = 4 + n;
  const T = { u2: Uint16Array, i2: Int16Array, u1: Uint8Array, u4: Uint32Array }, A = {};
  for (const [k, [o, len, t]] of Object.entries(H.a)) A[k] = new T[t](raw.buffer, at + o, len);
  const uv = new Float32Array(H.nr * 2), q = A.uv; for (let i = 0; i < H.nr; i++) { uv[i * 2] = H.uv[0] + q[i * 2] / 65535 * H.uv[2]; uv[i * 2 + 1] = H.uv[1] + q[i * 2 + 1] / 65535 * H.uv[3]; }
  const w = new Float32Array(A.w.length); for (let i = 0; i < w.length; i++) w[i] = A.w[i] / 8192;
  const off = new Float32Array(A.off.length); for (let i = 0; i < off.length; i++) off[i] = A.off[i] * H.os;
  const NB = people().NB, hide = new Uint8Array(NB); for (let k = 0; k < (H.hide || []).length; k += 2) hide.fill(1, H.hide[k], H.hide[k + 1] + 1);
  if (H.hide?.length) {                                               // no pinholes: a few bare points with cover all round them are covered too
    const { adj, adjStart } = people(), seen = Uint8Array.from(hide);
    for (let b = 0; b < NB; b++) if (!seen[b]) { const isle = [b]; seen[b] = 1; for (let i = 0; i < isle.length; i++) for (let k = adjStart[isle[i]]; k < adjStart[isle[i] + 1]; k++) if (!seen[adj[k]]) { seen[adj[k]] = 1; isle.push(adj[k]); } if (isle.length < 90) for (const q of isle) hide[q] = 1; }
  }
  const it = { ...CAT[H.id], id: H.id, nv: H.nv, nr: H.nr, sc: H.sc, z: H.z || [[0, A.tri.length]], line: H.line, ltop: H.ltop, idx: A.idx, w, off, map: A.map, uv, tri: A.tri, ao: A.ao, ci: A.ci || new Uint16Array(0), hide };
  if (it.z.length > 1) {                                              // a vertex shared by two zones becomes two, so each can carry its zone
    const own = new Int8Array(it.nr).fill(-1), tri = Uint32Array.from(it.tri), map = [], uvs = [], extra = []; let at = 0;
    for (const [z, len] of it.z) { const twin = new Map(); for (let t = at; t < at + len; t++) { const r = tri[t]; if (own[r] < 0) own[r] = z; else if (own[r] !== z) { if (!twin.has(r)) { twin.set(r, it.nr + map.length); map.push(it.map[r]); uvs.push(it.uv[r * 2], it.uv[r * 2 + 1]); extra.push(z); } tri[t] = twin.get(r); } } at += len; }
    const n = it.nr + map.length, M = new Uint16Array(n), V = new Float32Array(n * 2); M.set(it.map); M.set(map, it.nr); V.set(it.uv); V.set(uvs, it.nr * 2); it.zone = new Int8Array(n); it.zone.set(own); it.zone.set(extra, it.nr); it.map = M; it.uv = V; it.nr = n; it.tri = n > 65535 ? tri : Uint16Array.from(tri);
  }
  if (A.re) { it.re = new Float32Array(H.nv * 4); it.ten = new Float32Array(H.nv); for (let v = 0; v < H.nv; v++) { for (let c = 0; c < 3; c++) it.re[v * 4 + c] = A.re[v * 3 + c] / 32767 * 9; it.re[v * 4 + 3] = A.sd[v] / 65535 * 4; it.ten[v] = A.tn[v] === 255 ? 0 : A.tn[v] / 254; } it.lip = []; for (let v = 0; v < H.nv; v++) if (A.tn[v] === 255) it.lip.push(v); }
  it.rest = place(it, people().neutral);                             // where it sits on the neutral body: for painting, hat lines and trimming
  // neighbours of every vertex, for smoothing
  const nb = Array.from({ length: it.nv }, () => new Set()), m = it.map, t = it.tri; for (let i = 0; i < t.length; i += 3) { const a = m[t[i]], b = m[t[i + 1]], c = m[t[i + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  it.adjS = new Uint32Array(it.nv + 1); let k = 0; for (let i = 0; i < it.nv; i++) { it.adjS[i] = k; k += nb[i].size; } it.adjS[it.nv] = k; it.adj = new Uint32Array(k); k = 0; for (const s of nb) for (const j of s) it.adj[k++] = j;
  if (it.slot === 'hair') {                                           // each separate lock gets a number of its own, for streaks
    it.lock = new Float32Array(it.nv).fill(-1); let n = 0; for (let v = 0; v < it.nv; v++) if (it.lock[v] < 0) { const id = (n++ * 0.618034) % 1, q = [v]; it.lock[v] = id; for (let i = 0; i < q.length; i++) for (const j of nb[q[i]]) if (it.lock[j] < 0) { it.lock[j] = id; q.push(j); } } it.locks = n;
  }
  return it;
}
// fetch an item and its pictures once; resolves to null when it cannot be had (offline without a copy), and the game carries on
export function load(id) {
  if (!known(id)) return Promise.resolve(null);
  if (got.has(id)) return Promise.resolve(got.get(id));
  if (CAT[id].base) return load(CAT[id].base).then((it) => { if (it) got.set(id, { ...it, ...CAT[id], id }); else failed.set(id, performance.now()); return got.get(id) || null; });
  if (wait.has(id)) return wait.get(id);
  const p = (async () => {
    try {
      const pics = Promise.all(Object.values(CAT[id].tex || {}).map(picture)), r = await fetch(file(`assets/people/${id}.bin`)); if (!r.ok) throw new Error(r.status);
      const raw = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), it = parse(raw);
      if ((await pics).some((t) => !t)) throw new Error('picture');
      got.set(id, it); failed.delete(id); return it;
    } catch (e) { failed.set(id, performance.now()); console.warn('wardrobe item missing', id, e?.message || e); return null; } finally { wait.delete(id); }
  })();
  wait.set(id, p); return p;
}
export function picture(f) {
  if (texs.has(f)) return texs.get(f).p;
  const e = { tex: null }; texs.set(f, e);
  e.p = new Promise((res) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      const t = new THREE.Texture(im), hair = !/-[cno]\.webp$/.test(f); t.colorSpace = /-c\.webp$|^skin-[fm](light|dark)/.test(f) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = hair ? 8 : 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.userData.shared = true; t.needsUpdate = true; e.tex = t; failed.delete(f); res(t);
    };
    im.onerror = () => { texs.delete(f); failed.set(f, performance.now()); res(null); };
    im.src = file(`assets/people/${f}`);
  });
  return e.p;
}
// div 2 or 4: a smaller copy, for people who are only ever seen from a few metres away
export function texture(f, div = 1) {
  const e = f && texs.get(f); if (!e || !e.tex) return null; if (div <= 1) return e.tex;
  const small = (e.small ||= {}); if (small[div]) return small[div];
  const im = e.tex.image, c = document.createElement('canvas'); c.width = Math.max(4, Math.round(im.width / div)); c.height = Math.max(4, Math.round(im.height / div)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
  const t = new THREE.Texture(c); t.colorSpace = e.tex.colorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.shared = true; t.needsUpdate = true; return (small[div] = t);
}

/* ---------- fitting ---------- */
export function place(it, P) {
  const s = [1, 1, 1]; it.sc?.forEach((r, i) => { if (r) s[i] = Math.min(1.12, Math.max(0.6, Math.abs(P[r[0] * 3 + i] - P[r[1] * 3 + i]) / r[2])); });
  const out = new Float32Array(it.nv * 3), { idx, w, off } = it;
  for (let v = 0; v < it.nv; v++) {
    let x = off[v * 3] * s[0], y = off[v * 3 + 1] * s[1], z = off[v * 3 + 2] * s[2];
    for (let j = 0; j < 4; j++) { const k = w[v * 4 + j]; if (!k) continue; const b = idx[v * 4 + j] * 3; x += P[b] * k; y += P[b + 1] * k; z += P[b + 2] * k; }
    out[v * 3] = x; out[v * 3 + 1] = y; out[v * 3 + 2] = z;
  }
  return out;
}
export function normals(it, pos, out = new Float32Array(pos.length)) {
  const { tri, map } = it; out.fill(0);
  for (let t = 0; t < tri.length; t += 3) {
    const a = map[tri[t]] * 3, b = map[tri[t + 1]] * 3, c = map[tri[t + 2]] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { out[k] += nx; out[k + 1] += ny; out[k + 2] += nz; }
  }
  let flat = 0;
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]); if (l < 1e-14) { flat++; out[i] = out[i + 1] = out[i + 2] = 0; continue; } out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
  // a point whose triangles are squeezed flat has no direction of its own: it takes its neighbours'. Left at zero it draws a broken pixel, which glow turns into a black square
  for (let pass = 0; flat && pass < 3; pass++) {
    const add = new Map(), none = (k) => !out[k] && !out[k + 1] && !out[k + 2];
    for (let t = 0; t < tri.length; t += 3) for (let e = 0; e < 3; e++) { const k = map[tri[t + e]] * 3; if (!none(k)) continue; const v = add.get(k) || add.set(k, [0, 0, 0]).get(k); for (let o = 1; o < 3; o++) { const j = map[tri[t + (e + o) % 3]] * 3; for (let c = 0; c < 3; c++) v[c] += out[j + c]; } }
    for (const [k, v] of add) { const l = Math.hypot(...v); if (l > 1e-6) { flat--; for (let c = 0; c < 3; c++) out[k + c] = v[c] / l; } }
  }
  if (flat) for (let i = 0; i < out.length; i += 3) if (!out[i] && !out[i + 1] && !out[i + 2]) out[i + 2] = 1;
  return out;
}
// the four body vertices under each vertex, on the neutral body: what it lies on, whatever it was tied to (worked out once per item)
let grid = null;
export function near(it) {
  if (it.ni) return it;
  const D = people(), NP = D.neutral, C = 0.025, key = (x, y, z) => (Math.floor(x / C) + 512) * 1048576 + (Math.floor(y / C) + 512) * 1024 + Math.floor(z / C) + 512;
  if (!grid) { grid = new Map(); for (let b = 0; b < D.NB; b++) { const k = key(NP[b * 3], NP[b * 3 + 1], NP[b * 3 + 2]); const l = grid.get(k); if (l) l.push(b); else grid.set(k, [b]); } }
  const n = it.nv, R = it.rest, ch = D.feat.chain, ni = new Uint16Array(n * 4), nw = new Float32Array(n * 4);
  const K = 12, bd = new Float64Array(K), bb = new Int32Array(K);
  for (let v = 0; v < n; v++) {
    const x = R[v * 3], y = R[v * 3 + 1], z = R[v * 3 + 2], gx = Math.floor(x / C) + 512, gy = Math.floor(y / C) + 512, gz = Math.floor(z / C) + 512; let m = 0;
    for (let r = 0; r < 9; r++) {                                     // shell by shell outwards, until nothing nearer can turn up
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue; const c = grid.get((gx + i) * 1048576 + (gy + j) * 1024 + gz + k); if (!c) continue;
        for (const b of c) { const d = (NP[b * 3] - x) ** 2 + (NP[b * 3 + 1] - y) ** 2 + (NP[b * 3 + 2] - z) ** 2; if (m === K && d >= bd[K - 1]) continue; let q = m < K ? m++ : K - 1; while (q > 0 && bd[q - 1] > d) { bd[q] = bd[q - 1]; bb[q] = bb[q - 1]; q--; } bd[q] = d; bb[q] = b; }
      }
      if (m >= 4 && Math.sqrt(bd[3]) <= r * C) break;
    }
    if (!m) { bd[0] = 1; bb[0] = it.idx[v * 4]; m = 1; }
    const c0 = ch[bb[0]], lim = (Math.sqrt(bd[0]) + 0.03) ** 2; let k = 0, t = 0;
    for (let q = 0; q < m && k < 4; q++) { if (bd[q] > lim) break; const b = bb[q]; if (ch[b] !== c0 && !(ch[b] === 0 || c0 === 0)) continue; const w = 1 / (bd[q] + 2e-5); ni[v * 4 + k] = b; nw[v * 4 + k] = w; t += w; k++; }
    for (let j = 0; j < 4; j++) nw[v * 4 + j] /= t;
  }
  it.ni = ni; it.nw = nw; return it;
}
// the point of the skin under each vertex, which way is out there, and how far out the vertex sits
export function surface(it, P, N, pos) {
  const { ni, nw } = near(it), S = new Float32Array(it.nv * 3), O = new Float32Array(it.nv * 3), d = new Float32Array(it.nv), coh = new Float32Array(it.nv);
  for (let v = 0; v < it.nv; v++) {
    let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
    for (let j = 0; j < 4; j++) { const k = nw[v * 4 + j]; if (!k) continue; const b = ni[v * 4 + j] * 3; x += P[b] * k; y += P[b + 1] * k; z += P[b + 2] * k; nx += N[b] * k; ny += N[b + 1] * k; nz += N[b + 2] * k; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; coh[v] = l;      // coh: how far the skin round here agrees on which way is out
    S[v * 3] = x; S[v * 3 + 1] = y; S[v * 3 + 2] = z; O[v * 3] = nx; O[v * 3 + 1] = ny; O[v * 3 + 2] = nz;
    d[v] = (pos[v * 3] - x) * nx + (pos[v * 3 + 1] - y) * ny + (pos[v * 3 + 2] - z) * nz;
  }
  return { S, O, d, coh };
}
// read a value kept per body vertex at every garment vertex, and the other way round (gaps filled from the neighbours)
export function gather(it, field) { const { ni, nw } = near(it), o = new Float32Array(it.nv); for (let v = 0; v < it.nv; v++) { let s = 0; for (let j = 0; j < 4; j++) if (nw[v * 4 + j]) s += field[ni[v * 4 + j]] * nw[v * 4 + j]; o[v] = s; } return o; }
// hi: the outermost cloth over each body vertex, lo: the layer next to the body (without hoods and flaps lying on it); -1 where there is none
export function spread(it, d, D) {
  const { ni, nw } = near(it), hi = new Float32Array(D.NB).fill(-1), mn = new Float32Array(D.NB).fill(9), lo = new Float32Array(D.NB).fill(-1), each = (f) => { for (let v = 0; v < it.nv; v++) for (let j = 0; j < 4; j++) if (nw[v * 4 + j] > 0.15) f(ni[v * 4 + j], d[v]); };
  each((b, x) => { if (x > hi[b]) hi[b] = x; if (x < mn[b]) mn[b] = x; }); each((b, x) => { if (x > lo[b] && x < Math.max(0, mn[b]) + 0.02) lo[b] = x; });
  for (const o of [hi, lo]) for (let r = 0; r < 8; r++) { let left = 0; const c = o.slice(); for (const b of it.ci) if (o[b] < 0) { let n = 0, s = 0; for (let k = D.adjStart[b]; k < D.adjStart[b + 1]; k++) { const j = D.adj[k]; if (o[j] >= 0) { s += o[j]; n++; } } if (n) c[b] = s / n; else left++; } o.set(c); if (!left) break; }
  return { hi, lo };
}
// skin weights: what the body under each point follows, or one bone for things fixed to the head
export function skinning(it, D, bone) {
  const si = new Uint16Array(it.nv * 4), sw = new Float32Array(it.nv * 4), acc = new Float32Array(D.bones.length);
  if (bone !== undefined) { for (let v = 0; v < it.nv; v++) { si[v * 4] = bone; sw[v * 4] = 1; } return { si, sw }; }
  const { ni, nw } = near(it);
  for (let v = 0; v < it.nv; v++) {
    acc.fill(0);
    for (let j = 0; j < 4; j++) { const k = nw[v * 4 + j]; if (k <= 0) continue; const b = ni[v * 4 + j]; for (let q = 0; q < 4; q++) acc[D.skinI[b * 4 + q]] += D.skinW[b * 4 + q] / 255 * k; }
    let tot = 0; for (let q = 0; q < 4; q++) { let m = 0; for (let b = 1; b < acc.length; b++) if (acc[b] > acc[m]) m = b; si[v * 4 + q] = m; const a = Math.max(0, acc[m]); sw[v * 4 + q] = a; tot += a; acc[m] = -1; }
    for (let q = 0; q < 4; q++) sw[v * 4 + q] /= tot || 1;
  }
  if (it.skirt) {                                                     // one cloth over two legs: it swings with both, more with the nearer one, and does not bend at the knee
    const B = D.boneIndex, y0 = D.feat.L.hips.y, st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let v = 0; v < it.nv; v++) { const c = D.feat.chain[ni[v * 4]], k = st(y0 + 0.02, y0 - 0.12, it.rest[v * 3 + 1]); if (!k || c === 2 || c === 3) continue; const l = st(-0.13, 0.13, it.rest[v * 3]), m = new Map([[B.hips, 0.42 * k], [B['thigh.L'], 0.58 * k * l], [B['thigh.R'], 0.58 * k * (1 - l)]]); for (let q = 0; q < 4; q++) { const b = si[v * 4 + q]; m.set(b, (m.get(b) || 0) + sw[v * 4 + q] * (1 - k)); } const a = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), t = a.reduce((x, y) => x + y[1], 0); for (let q = 0; q < 4; q++) { si[v * 4 + q] = a[q]?.[0] || 0; sw[v * 4 + q] = (a[q]?.[1] || 0) / t; } }
  }
  return { si, sw };
}
// render geometry from fitted positions; extra: { name: [size, per-vertex array] }, keep(a, b, c): which triangles stay (by vertex)
export function geometry(it, pos, nor, skin, extra = {}, keep = null) {
  const g = new THREE.BufferGeometry(), n = it.nr, m = it.map, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = m[i] * 3; P[i * 3] = pos[k]; P[i * 3 + 1] = pos[k + 1]; P[i * 3 + 2] = pos[k + 2]; N[i * 3] = nor[k]; N[i * 3 + 1] = nor[k + 1]; N[i * 3 + 2] = nor[k + 2]; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(it.uv, 2));
  const out = (a, s, norm) => { const o = new a.constructor(n * s); for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) o[i * s + c] = a[m[i] * s + c]; return new THREE.BufferAttribute(o, s, norm); };
  if (skin) { g.setAttribute('skinIndex', out(skin.si, 4)); g.setAttribute('skinWeight', out(skin.sw, 4)); }
  if (it.ao) g.setAttribute('aAO', out(it.ao, 1, true));
  if (it.re) g.setAttribute('aRE', out(it.re, 4)); else if (it.slot === 'top' || it.slot === 'bottom' || it.fine) { const R = it.reN ||= (() => { const a = new Float32Array(it.nv * 4); for (let v = 0; v < it.nv; v++) { for (let c = 0; c < 3; c++) a[v * 4 + c] = it.rest[v * 3 + c] * 10; a[v * 4 + 3] = 9; } return a; })(); g.setAttribute('aRE', out(R, 4)); }
  if (it.zone) g.setAttribute('aZone', new THREE.BufferAttribute(Float32Array.from(it.zone), 1));
  for (const [k, [s, a]] of Object.entries(extra)) g.setAttribute(k, out(a, s));
  let tri = it.tri, zs = it.z;
  if (keep) {
    const T = []; let at = 0; zs = [];
    for (const [z, len] of it.z) { const n0 = T.length; for (let t = at; t < at + len; t += 3) if (keep(m[it.tri[t]], m[it.tri[t + 1]], m[it.tri[t + 2]])) T.push(it.tri[t], it.tri[t + 1], it.tri[t + 2]); zs.push([z, T.length - n0]); at += len; }
    tri = new it.tri.constructor(T);
  }
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  const glass = zs.find((z) => z[0] === 3); if (glass) { const len = tri.length - glass[1]; g.addGroup(0, len, 0); g.addGroup(len, glass[1], 1); }     // glass is always the last zone
  return g;
}
