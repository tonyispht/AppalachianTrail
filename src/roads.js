// Real roads at trail crossings: a paved road with gravel shoulders and painted lines that runs across the trail,
// a sign beside the trail, and the odd car going by. Built when you are about 250 m away, removed after you cross.
import * as THREE from 'three';
import { atmo, ATM } from './sky.js';
import { pads, nearest } from './world.js';
import { buildDepot, buildShop, janetVan } from './depot.js';
import { vanFolk } from './vanfolk.js';
import { carMesh, CAR, Kit, mats, win, doorway } from './build.js';
import { drive } from './traffic.js';
import { roadsAt, buildingsAt, cached } from './osm.js';
import { ambientAsphalt } from './textures.js';

let roadTex, plainTex, signCache = new Map();
// plain: drives, car parks and service roads are asphalt without painted lines
export function roadTexture(plain = false) {
  if (plain ? plainTex : roadTex) return plain ? plainTex : roadTex;
  const W = 128, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // the verge: only a thin strip of dark gravel that fades into the forest floor (the rest of the ribbon is clear, so no big pale apron)
  for (const [a, b, al] of [[0.07, 0.14, 0.8], [0.04, 0.07, 0.45], [0.02, 0.04, 0.2]]) { g.fillStyle = `rgba(84,77,66,${al})`; g.fillRect(W * a, 0, W * (b - a), H); g.fillRect(W * (1 - b), 0, W * (b - a), H); }
  g.fillStyle = '#3c3d40'; g.fillRect(W * 0.14, 0, W * 0.72, H);                    // asphalt
  const photo = ambientAsphalt();                                                    // real asphalt (ambientCG) on Medium and above
  if (photo) { g.save(); g.beginPath(); g.rect(W * 0.14, 0, W * 0.72, H); g.clip(); g.drawImage(photo, 0, 0, photo.width, photo.height, W * 0.14, 0, W * 0.72, H); g.restore(); }
  else for (let i = 0; i < 900; i++) { const v = 50 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  if (!plain) { g.fillStyle = '#e8e6df'; g.fillRect(W * 0.175, 0, 3, H); g.fillRect(W * 0.825 - 3, 0, 3, H);   // edge lines
  g.fillStyle = '#d9b32a'; g.fillRect(W * 0.5 - 3, 0, 2, H * 0.55); g.fillRect(W * 0.5 + 1, 0, 2, H * 0.55); }   // centre line, dashed
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
  return plain ? (plainTex = tex) : (roadTex = tex);
}
// forest roads and drives: two worn wheel tracks in gravel and dirt, grass between, no paint
let dirtTex; function dirtTexture() {
  if (dirtTex) return dirtTex; const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for (let x = 0; x < W; x++) { const u = x / W, e = Math.min(u, 1 - u), a = Math.min(1, Math.max(0, (e - 0.03) / 0.14)), mid = Math.exp(-(((u - 0.5) / 0.1) ** 2)); g.fillStyle = `rgba(${118 - mid * 38},${103 - mid * 14},${82 - mid * 34},${(a * (0.93 - mid * 0.4)).toFixed(3)})`; g.fillRect(x, 0, 1, H); }
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 2600; i++) { const v = 60 + Math.random() * 110, s = 1 + Math.random() * 2.4; g.fillStyle = `rgba(${v},${v * 0.92},${v * 0.8},${0.2 + Math.random() * 0.35})`; g.fillRect(Math.random() * W, Math.random() * H, s, s); }
  dirtTex = new THREE.CanvasTexture(c); dirtTex.colorSpace = THREE.SRGBColorSpace; dirtTex.wrapS = THREE.ClampToEdgeWrapping; dirtTex.wrapT = THREE.RepeatWrapping; dirtTex.anisotropy = 4; return dirtTex;
}
const WIDE = { motorway: 11, trunk: 10.5, primary: 10, secondary: 9, tertiary: 8, unclassified: 6.6, residential: 7.2, living_street: 6, service: 4.6, track: 3.6, unknown: 4 }, small = (e) => e.dirt || /^(track|service|unknown|living_street)$/.test(e.cls || '');
function signMat(text) {
  if (signCache.has(text)) return signCache.get(text);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#1f5a3a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f2efe6'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.font = 'bold 40px sans-serif'; g.fillText('ROAD CROSSING', 256, 80);
  g.font = 'bold 34px sans-serif';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).length > 22) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  lines.push(cur);
  lines.slice(0, 3).forEach((l, i) => g.fillText(l, 256, 140 + i * 42));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  signCache.set(text, m); return m;
}
export const car = carMesh;

// a real footprint from OpenStreetMap: a gabled house when it is close to a rectangle, otherwise a flat-roofed block; windows along every wall, a door on the road side
function realBuilding(K, q, y, h, seed, road) {
  let bi = 0, bl = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b.x - a.x, b.z - a.z); if (l > bl) { bl = l; bi = i; } });
  const a0 = q[bi], b0 = q[(bi + 1) % q.length], ux = (b0.x - a0.x) / bl, uz = (b0.z - a0.z) / bl; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, area = 0;
  q.forEach((p, i) => { const u = p.x * ux + p.z * uz, v = -p.x * uz + p.z * ux, n = q[(i + 1) % q.length]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); area += p.x * n.z - n.x * p.z; }); area = Math.abs(area / 2);
  const w = u1 - u0, d = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, cx = cu * ux - cv * uz, cz = cu * uz + cv * ux, home = area < 330 && area / (w * d) > 0.72 && Math.min(w, d) > 3, brick = seed % 5 === 3 || (!home && seed % 2), wall = brick ? 'brick' : 'siding';
  const col = brick ? [0xa85f48, 0x9a5a48, 0xb7795c][seed % 3] : [0xe8e2cc, 0xb9c8cc, 0xcfd8d0, 0xe9d9a8, 0xf0ede2, 0xc6cdd2, 0xb7c4a8][seed % 7], fl = Math.max(1, Math.round(h / 3.1)), H = fl * 2.8 + 0.5;
  let near = road[0], nd = 1e9; for (const p of road) { const e = Math.hypot(p.x - cx, p.z - cz); if (e < nd) { nd = e; near = p; } }
  const side = (ax, az, bx, bz, nx, nz, front) => { const l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 2.7), yaw = Math.atan2(nx, nz); for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t + nx * 0.02, z = az + (bz - az) * t + nz * 0.02; if (front && !f && i === n >> 1) doorway(K, x, y + 0.45, z, 0.95, 2.05, [0x7a2f28, 0x35624a, 0x2d4f8a, 0x4a3426][seed % 4], false, yaw); else win(K, x, y + 1.95 + f * 2.8, z, 0.9, 1.3, undefined, yaw); } };
  if (home) {
    const yaw = Math.atan2(-uz, ux), long = w >= d; K.at(cx, y, cz, yaw); K.box('conc', 0xa8a498, w + 0.06, 2.4, d + 0.06, 0, -0.8, 0); K.box(wall, col, w, H, d, 0, 0.4 + H / 2, 0);
    if (!long) K.frame.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); K.gable('roof', [0x5a5250, 0x6a3a30, 0x4c4f52, 0x55565a][seed % 4], Math.max(w, d), Math.min(w, d), Math.min(w, d) * 0.36, 0, 0.4 + H, 0, 0.45, wall, col); if (seed % 3) K.box('brick', 0x9a5a48, 0.7, Math.min(w, d) * 0.36 + 1.2, 0.6, Math.max(w, d) * 0.28, H + Math.min(w, d) * 0.24, 0.4); K.frame.identity();
    const P = (u, v) => [cx + (u * w / 2) * ux - (v * d / 2) * uz, cz + (u * w / 2) * uz + (v * d / 2) * ux]; let best = 0, bd = -9; const S = [[[-1, 1], [1, 1], -uz, ux], [[1, -1], [-1, -1], uz, -ux], [[1, 1], [1, -1], ux, uz], [[-1, -1], [-1, 1], -ux, -uz]]; S.forEach(([, , nx, nz], i) => { const k = nx * (near.x - cx) + nz * (near.z - cz); if (k > bd) { bd = k; best = i; } });
    S.forEach(([A, B, nx, nz], i) => side(...P(...A), ...P(...B), nx, nz, i === best)); return;
  }
  const sh = new THREE.Shape(q.map((a) => new THREE.Vector2(a.x, -a.z))), g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y + H + 0.3, 0); const cu2 = g.attributes.uv; for (let i = 0; i < cu2.count; i++) cu2.setXY(i, cu2.getX(i) / 3, cu2.getY(i) / 3); K.frame.identity(); K.add('conc', g, 0x77757a); let sg = 0; q.forEach((p, i) => { const n = q[(i + 1) % q.length]; sg += p.x * n.z - n.x * p.z; });
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.3) return; const s = sg > 0 ? 1 : -1, nx = s * (b.z - a.z) / l, nz = -s * (b.x - a.x) / l, yaw = Math.atan2(nx, nz); K.box(wall, col, l, H + 2.4, 0.25, (a.x + b.x) / 2 - nx * 0.125, y + (H + 2.4) / 2 - 1.6, (a.z + b.z) / 2 - nz * 0.125, yaw); K.box('paint', 0xe9e4d6, l + 0.2, 0.18, 0.4, (a.x + b.x) / 2 - nx * 0.1, y + H + 0.86, (a.z + b.z) / 2 - nz * 0.1, yaw); if (l > 2.4) side(a.x, a.z, b.x, b.z, nx, nz, nx * (near.x - cx) + nz * (near.z - cz) > nd * 0.7); });
}

export function makeRoads({ scene, D, groundH, world, getS, getDir, crossText, hasDepot, vanAt, you }) {
  const live = new Map(), STEP = 9, NSTEP = 20;      // each way: 20 steps of 9 m = 180 m of road
  const hash = (v) => Math.abs(Math.floor(v * 100000)) % 9973;
  const SMOOTH = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Follow the hillside like a real mountain road: at each step choose the heading that keeps the road level
  // (never climbing a slope head-on), with a gentle grade limit and a limit on how far it may wander off its first heading.
  // s0: where the trail crosses it; the road stays away from the rest of the trail
  function trace(px, pz, py, h0, s0) {
    const pts = [{ x: px, z: pz, y: py }]; let x = px, z = pz, y = py, h = h0, bad = 0;
    for (let i = 0; i < NSTEP; i++) {
      let best = null, bc = 1e9;
      for (const dh of [0, -0.1, 0.1, -0.2, 0.2, -0.32, 0.32]) {
        const hh = h + dh;
        if (Math.abs(hh - h0) > 1.1) continue;
        const nx = x + Math.sin(hh) * STEP, nz = z + Math.cos(hh) * STEP, g = groundH(nx, nz);
        // cost: height difference from the road, side slope under the road, and turning
        const sl = Math.abs(groundH(nx + Math.cos(hh) * 4, nz - Math.sin(hh) * 4) - groundH(nx - Math.cos(hh) * 4, nz + Math.sin(hh) * 4)) / 8;
        const c = Math.abs(g - y) * 1.0 + sl * 6 + Math.abs(dh) * 2.2 + Math.abs(hh - h0) * 0.6 + beside(nx, nz, s0) * 9;
        if (c < bc) { bc = c; best = { hh, nx, nz, g }; }
      }
      if (!best) break;
      h = best.hh; x = best.nx; z = best.nz;
      y += Math.max(-0.5, Math.min(0.5, best.g - y));         // grade at most ~5.5 %
      pts.push({ x, z, y });
    }
    return pts;
  }
  // 0..1: how close this point is to a part of the trail that is not the crossing itself
  const beside = (x, z, s0) => { const n = nearest(x, z, 34); return n && Math.abs(n.s - s0) > 40 ? 1 - n.d / 34 : 0; };
  // the real road from OpenStreetMap that the trail meets here (null while it has not loaded or if there is none)
  function realRoad(p, lat, lon, s0, cls) {
    const ways = cached('r', lat, lon, 260); if (!ways?.length) return null;
    const F = D.frame, tw = ([la, lo]) => ({ x: (lo - F.lon0) * F.kx, z: -(la - F.lat0) * F.kz });
    let best = null;
    for (const w of ways) {
      const q = w.p.map(tw); let bd = 1e9;
      for (let i = 0; i < q.length - 1; i++) {
        const dx = q[i + 1].x - q[i].x, dz = q[i + 1].z - q[i].z, l2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((p.x - q[i].x) * dx + (p.z - q[i].z) * dz) / l2));
        bd = Math.min(bd, Math.hypot(q[i].x + dx * t - p.x, q[i].z + dz * t - p.z));
      }
      const rank = bd + (cls && w.c === cls ? -12 : /^(service|living_street|track|unknown|path|footway)$/.test(w.c) ? 14 : 0);
      if (!best || rank < best.rank) best = { rank, d: bd, w, q };
    }
    if (!best || best.d > 45) return null;
    // resample every 4 m, then run the ends on straight so the road always reaches past the draw distance
    let q = best.q;
    // the map cuts one road into many pieces: carry on along whichever piece leaves the end most nearly straight ahead
    const used = new Set([best.w]), all = ways.filter((w) => !/^(service|living_street)$/.test(w.c) || /^(service|living_street)$/.test(best.w.c)).map((w) => [w, w.p.map(tw)]);
    for (let side = 0; side < 2; side++) {
      for (let n = 0; n < 6; n++) {
        const e = q[q.length - 1], b = q[q.length - 2], hx = e.x - b.x, hz = e.z - b.z, hl = Math.hypot(hx, hz) || 1; let go = null, gc = 0.3;
        for (const [w, r] of all) if (!used.has(w)) r.forEach((v, i) => { if (Math.hypot(v.x - e.x, v.z - e.z) > 1.5) return; for (const part of [r.slice(i), r.slice(0, i + 1).reverse()]) if (part.length > 1) { const l = Math.hypot(part[1].x - part[0].x, part[1].z - part[0].z) || 1, c = ((part[1].x - part[0].x) * hx + (part[1].z - part[0].z) * hz) / l / hl; if (c > gc) { gc = c; go = [w, part]; } } });
        if (!go) break; used.add(go[0]); q = q.concat(go[1].slice(1));
      }
      q = q.slice().reverse();
    }
    const pl = [q[0]]; let carry = 0;
    for (let i = 0; i < q.length - 1; i++) { const l = Math.hypot(q[i + 1].x - q[i].x, q[i + 1].z - q[i].z); let u = 4 - carry; while (u <= l) { const t = u / l; pl.push({ x: q[i].x + (q[i + 1].x - q[i].x) * t, z: q[i].z + (q[i + 1].z - q[i].z) * t }); u += 4; } carry = l - (u - 4); }
    pl.push(q[q.length - 1]);
    const ext = (a, b) => { const l = Math.hypot(a.x - b.x, a.z - b.z) || 1; return { x: a.x + (a.x - b.x) / l * 4, z: a.z + (a.z - b.z) / l * 4 }; };
    while (pl.length < 8) pl.push(ext(pl[pl.length - 1], pl[pl.length - 2]));
    let near = 0, nd = 1e9; pl.forEach((a, i) => { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < nd) { nd = d; near = i; } });
    // the map knows some roads for miles: keep the 400 m round the crossing, and on from there only as long as the trail stays beside it
    { let a = near, b = near; const on = (q) => Math.hypot(q.x - p.x, q.z - p.z) < 400 || !!nearest(q.x, q.z, 60); while (b < pl.length - 1 && b - near < 700 && on(pl[b + 1])) b++; while (a > 0 && near - a < 700 && on(pl[a - 1])) a--; pl.splice(b + 1); pl.splice(0, a); near -= a; }
    // where the map runs out, follow the hillside instead of driving straight into it
    const run = (a, b, n) => { const t = trace(a.x, a.z, groundH(a.x, a.z), Math.atan2(a.x - b.x, a.z - b.z), s0), o = []; for (let i = 1; i < t.length && o.length < n; i++) o.push({ x: (t[i - 1].x + t[i].x) / 2, z: (t[i - 1].z + t[i].z) / 2 }, { x: t[i].x, z: t[i].z }); return o; };
    if (pl.length - 1 - near < 30) pl.push(...run(pl[pl.length - 1], pl[pl.length - 2], 30 - (pl.length - 1 - near)));
    if (near < 30) { const o = run(pl[0], pl[1], 30 - near); pl.unshift(...o.reverse()); near += o.length; }
    // heights: start where the trail meets it and follow the ground at no more than about 15 % grade (forest roads are steep)
    const ys = new Array(pl.length); ys[near] = p.y;
    for (let dir = -1; dir <= 1; dir += 2) { let y = p.y; for (let i = near + dir; i >= 0 && i < pl.length; i += dir) { const g = groundH(pl[i].x, pl[i].z); y += Math.max(-0.6, Math.min(0.6, g - y)); ys[i] = y; } }
    return { chain: pl.map((a, i) => ({ x: a.x, z: a.z, y: ys[i] })), name: best.w.n };
  }
  // the nearest point of a road's middle line: how far, and its height there
  function across(sp, x, z) {
    let bd = 1e9, y = 0; for (let i = 0; i < sp.length - 1; i++) { const A = sp[i]; if (A.x - x > 45 || x - A.x > 45 || A.z - z > 45 || z - A.z > 45) continue; const B = sp[i + 1], dx = B.x - A.x, dz = B.z - A.z, t = Math.min(1, Math.max(0, ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz || 1))), ex = A.x + dx * t - x, ez = A.z + dz * t - z, d = ex * ex + ez * ez; if (d < bd) { bd = d; y = A.y + (B.y - A.y) * t; } }
    return { d: Math.sqrt(bd), y };
  }
  function build(e) {
    const W = e.dirt ? Math.min(4.6, WIDE[e.cls] || 4) : WIDE[e.cls] || 9;
    const a = D.pathPos(Math.max(0, e.s - 3), {}), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 3), {}), p = D.pathPos(e.s, {});
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / L, tz = (b.z - a.z) / L, rx = -tz, rz = tx;
    // which way does the ground run level here? (the contour), as close to square across the trail as it allows
    const gx = (groundH(p.x + 12, p.z) - groundH(p.x - 12, p.z)) / 24, gz = (groundH(p.x, p.z + 12) - groundH(p.x, p.z - 12)) / 24, gl = Math.hypot(gx, gz);
    let cx = rx, cz = rz;
    if (gl > 0.05) { cx = -gz / gl; cz = gx / gl; if (cx * rx + cz * rz < 0) { cx = -cx; cz = -cz; } }
    let ang = Math.atan2(cx, cz);                                                                 // heading of the road axis
    const cross = cx * tz - cz * tx;                                                              // sin of the angle between road and trail
    if (Math.abs(cross) < 0.64) { const base = Math.atan2(rx, rz), want = Math.sign(Math.sin(ang - base) || 1) * 0.69; ang = base + want; }
    const lat = D.latAt(e.s), lon = D.lonAt(e.s), real = realRoad(p, lat, lon, e.s, e.cls);
    let chain;
    if (real) chain = real.chain;
    else { const fwd = trace(p.x, p.z, p.y, ang, e.s), back = trace(p.x, p.z, p.y, ang + Math.PI, e.s); chain = [...back.slice(1).reverse(), ...fwd]; }
    const curve = new THREE.CatmullRomCurve3(chain.map((q) => new THREE.Vector3(q.x, q.y, q.z)), false, 'centripetal');
    const len = curve.getLength(), N = Math.max(8, Math.round(len / 4)), sp = curve.getSpacedPoints(N);
    for (let i = 1; i < sp.length - 1; i++) sp[i].y = (sp[i - 1].y + sp[i].y * 2 + sp[i + 1].y) / 4;
    let ci = 0, cd = 1e9; sp.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < cd) { cd = d; ci = i; } });
    // one height where things meet: along the trail the road has the trail's height, on a road that is drawn already that road's. The same road crosses the trail again and again in places,
    // and each crossing used to lay a road of its own over the last one, every one at another height (AT-35, 52, 53, 55)
    const elder = [...live.values()].filter((o) => o.sp).map((o) => ({ ...o, o, x0: Math.min(...o.sp.map((q) => q.x)) - 9, x1: Math.max(...o.sp.map((q) => q.x)) + 9, z0: Math.min(...o.sp.map((q) => q.z)) - 9, z1: Math.max(...o.sp.map((q) => q.z)) + 9 })), onElder = (x, z, m = 0) => { for (const o of elder) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; const r = across(o.sp, x, z); if (r.d < o.W / 2 + m) return r; } return null; };
    // the same road again, all of it under one that is drawn: nothing to build (near Damascus one road came seven times, and the game stood still for seconds)
    if (elder.length && !hasDepot?.(e) && !vanAt?.(e) && sp.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 300 || onElder(q.x, q.z, -0.15))) return { on: elder.map((q) => q.o), away: () => true, mesh: new THREE.Mesh(new THREE.BufferGeometry()), post: new THREE.Group(), bgroup: new THREE.Group(), added: [], depot: null, van: null, real: true, tried: true, cars: [], next: 1e9, p, curve, len, W, e };
    const pin = sp.map((q, i) => { const r = onElder(q.x, q.z, 0.6); if (r) return r.y - q.y; const n = nearest(q.x, q.z, W / 2 + 3); if (!n) return i === ci ? p.y - q.y : null; const g = D.pathPos(n.s, {}).y - q.y; return i === ci || Math.abs(g) < 5 ? g : null; }); if (pin[ci] === null) pin[ci] = p.y - sp[ci].y;
    { const L = [], R = []; let k = -1; pin.forEach((v, i) => { if (v !== null) k = i; L[i] = k; }); k = -1; for (let i = pin.length - 1; i >= 0; i--) { if (pin[i] !== null) k = i; R[i] = k; }
      sp.forEach((q, i) => { const a = L[i], b = R[i]; if (pin[i] !== null) { q.y += pin[i]; return; } const fa = a < 0 ? 0 : Math.exp(-(i - a) / 5), fb = b < 0 ? 0 : Math.exp(-(b - i) / 5); q.y += a < 0 ? pin[b] * fb : b < 0 ? pin[a] * fa : (pin[a] + (pin[b] - pin[a]) * (i - a) / (b - a)) * (b - a < 75 ? 1 : Math.max(fa, fb)); });
      for (let k = 0; k < 6; k++) for (let i = 1; i < sp.length - 1; i++) if (pin[i] === null) sp[i].y = (sp[i - 1].y + sp[i].y * 2 + sp[i + 1].y) / 4; }      // climbs spread over the whole stretch between two crossings
    // bench cut into the hillside: flat under the road, banks that slope away over a width that grows with the cut
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    for (const q of sp) { mnx = Math.min(mnx, q.x); mxx = Math.max(mxx, q.x); mnz = Math.min(mnz, q.z); mxz = Math.max(mxz, q.z); }
    const bench = { x: p.x, z: p.z, shape(x, z, h) {
      if (x < mnx - 30 || x > mxx + 30 || z < mnz - 30 || z > mxz + 30) return h;
      let bd = 1e9, by = h;
      for (let i = 0; i < sp.length - 1; i++) {
        const A = sp[i]; if (A.x - x > 45 || x - A.x > 45 || A.z - z > 45 || z - A.z > 45) continue; const B = sp[i + 1], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1;
        const t = Math.min(1, Math.max(0, ((x - A.x) * dx + (z - A.z) * dz) / l2)), ex = A.x + dx * t - x, ez = A.z + dz * t - z, d = ex * ex + ez * ez;
        if (d < bd) { bd = d; by = A.y + (B.y - A.y) * t; }
      }
      bd = Math.sqrt(bd);
      const edge = W / 2 + 0.7; if (bd >= edge + 22 || (bd > edge && onElder(x, z, 0.7))) return h;      // (its banks never climb onto another road)
      const wide = Math.min(20, Math.max(3.5, Math.abs(h - by) * 1.5));
      let g = by + (h - by) * SMOOTH(edge, edge + wide, bd);
      const n = nearest(x, z, 16); if (n) { const own = SMOOTH(12, 34, Math.abs(n.s - e.s)) * (1 - SMOOTH(2.5, 15, n.d)) * SMOOTH(edge - 0.2, edge + 2.5, bd); g += (h - g) * own; }      // away from the crossing the trail keeps its own ground, but never on the road itself: that was the "landslide" of AT-55
      return g;
    } };
    const added = [...(onElder(p.x, p.z) ? [] : [{ x: p.x, z: p.z, y: p.y, r: Math.min(6, W * 0.7), road: true }]), bench];
    for (let i = 0; i < sp.length; i += 2) added.push({ x: sp[i].x, z: sp[i].z, y: sp[i].y, r: W / 2 + 1.6, clear: true, road: true });   // no trees on the road
    const depot = hasDepot?.(e) === 'depot' ? buildDepot({ scene, sp, ci, groundH, pads, added }) : hasDepot?.(e) ? buildShop({ scene, sp, ci, groundH, pads, added, name: hasDepot(e) }) : null;     // the Troutdale Depot, or a storefront, stands beside this road
    // Miss Janet's van pulls off beside the road, a few steps from the trail, wherever the ground is most level
    let van = null; if (vanAt?.(e)) {
      let bc = 1e9; const lim = (u, i) => sp[Math.max(1, Math.min(sp.length - 2, ci + u * i))];
      for (const u of [-1, 1]) for (const i of [2, 3, 4]) for (const s of [-1, 1]) { const j = Math.max(1, Math.min(sp.length - 2, ci + u * i)), C = lim(u, i), A = sp[j - 1], B = sp[j + 1], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, ux = (B.x - A.x) / l, uz = (B.z - A.z) / l, nx = -uz * s, nz = ux * s, off = W / 2 + 1.5, x = C.x + nx * off, z = C.z + nz * off, n = nearest(x, z, 30), c = Math.abs(groundH(x + nx * 1.5, z + nz * 1.5) - C.y) + Math.max(0, 7 - (n ? n.d : 30)) * 3 + i * 0.25; if (c < bc) { bc = c; const f = (p.x - x) * ux + (p.z - z) * uz > 0 ? 1 : -1; van = { x, z, y: C.y, ux: ux * f, uz: uz * f, ox: -nx, oz: -nz }; } }
      const v = van; added.push({ x: v.x, z: v.z, y: 0, r: 5.5, clear: true, road: true }, { x: v.x, z: v.z, shape(x, z, h) { const q = Math.hypot(x - v.x, z - v.z); if (q > 16) return h; const wide = Math.min(11, Math.max(3, Math.abs(h - v.y) * 2)), n = nearest(x, z, 12), g = v.y + (h - v.y) * SMOOTH(4.6, 4.6 + wide, q); return n ? h + (g - h) * SMOOTH(2, 6, n.d) : g; },
        block(x, z, nx, nz) { const a = Math.abs((nx - v.x) * v.ux + (nz - v.z) * v.uz), b = Math.abs((nx - v.x) * v.uz - (nz - v.z) * v.ux); return a < 2.9 && b < 1.3 && Math.hypot(nx - v.x, nz - v.z) < Math.hypot(x - v.x, z - v.z) ? 'The van is in the way' : null; } });
    }
    added.splice(added.indexOf(bench), 1); added.push(bench);           // the road bed is applied last so nothing (depot lot, crossing pad) raises a bump on it
    // the town's real buildings (OpenStreetMap footprints), kept clear of the road, the trail and the hand-built storefront
    const bgroup = new THREE.Group(); const bl = cached('b', lat, lon, 320);
    if (bl?.length && real) {
      const F = D.frame, KB = new Kit(3); let nb = 0;
      for (const b of bl) {
        if (nb >= 40) break;
        const q = b.p.map(([la, lo]) => ({ x: (lo - F.lon0) * F.kx, z: -(la - F.lat0) * F.kz })), cx0 = q.reduce((s, a) => s + a.x, 0) / q.length, cz0 = q.reduce((s, a) => s + a.z, 0) / q.length;
        const rad = Math.max(...q.map((a) => Math.hypot(a.x - cx0, a.z - cz0)));
        if (rad > 40 || Math.hypot(cx0 - p.x, cz0 - p.z) > 170 || Math.hypot(cx0 - p.x, cz0 - p.z) < rad + 14) continue;
        if (depot && Math.hypot(cx0 - depot.stand.x, cz0 - depot.stand.z) < rad + 26) continue;
        let md = 1e9; for (let i = 0; i < sp.length; i += 2) md = Math.min(md, Math.hypot(sp[i].x - cx0, sp[i].z - cz0));
        if (md < rad + 8) continue;
        const gs = q.map((a) => groundH(a.x, a.z)), lo = Math.min(...gs), hi = Math.max(...gs), ht = (b.h ? b.h * 3 : 4.5 + (hash(b.p[0][0]) % 3)) + 1;
        realBuilding(KB, q.slice(0, -1), lo, ht - 1, hash(b.p[0][1]), sp);
        added.push({ x: cx0, z: cz0, y: 0, r: rad + 3, clear: true }); nb++;
      }
      if (nb) KB.build(mats(), bgroup); scene.add(bgroup);
    }
    for (const q of added) pads.push(q);
    world.refresh(added);
    const P = D.pathPos(getS(), {}); world.update(P.x, P.z, getS(), 1); world.update(P.x, P.z, getS(), 25); world.compose(P.x, P.z);
    // road surface: a ribbon along the curve that fades out at both far ends (it goes round a bend out of sight)
    const pos = [], uv = [], nor = [], col = [], idx = []; let run = 0;
    for (let i = 0; i < sp.length; i++) {
      const A = sp[Math.max(0, i - 1)], B = sp[Math.min(sp.length - 1, i + 1)], dl = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / dl, nz = (B.x - A.x) / dl;
      if (i) run += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].z - sp[i - 1].z);
      const k = Math.min(i, sp.length - 1 - i), alpha = SMOOTH(2, 11, k);
      for (let j = 0; j <= 4; j++) {                            // five points across, so the surface lies on the ground and not under its bumps
        const side = j / 2 - 1, x = sp[i].x + nx * side * W / 2, z = sp[i].z + nz * side * W / 2;
        pos.push(x, groundH(x, z) + 0.06, z); uv.push(j / 4, run / 9); nor.push(0, 1, 0); col.push(1, 1, 1, onElder(x, z, -0.15) ? 0 : alpha);      // another road is drawn here already
      }
      if (i) for (let j = 0; j < 4; j++) { const q = i * 5 + j; idx.push(q - 5, q - 4, q, q - 4, q + 1, q); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx);
    const mat = atmo(new THREE.MeshStandardMaterial({ map: e.dirt ? dirtTexture() : roadTexture(small(e)), roughness: 0.95, side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.renderOrder = 1; scene.add(mesh);
    // sign beside the trail, facing whoever walks up to it
    const d = getDir(), roadAt = (x, z, m) => across(sp, x, z).d < W / 2 + m || !!onElder(x, z, m); let sx = 0, sz = 0, clear = false;      // beside the trail, and never on a road: where the trail runs along one it stood in the middle of the lane (AT-34)
    for (const [u, v] of [[14, 2.2], [14, -2.2], [10, 2.2], [18, 2.2], [14, 4], [14, -4], [14, 6.5], [14, -6.5], [10, 8], [10, -8]]) { sx = p.x - tx * d * u - tz * d * v; sz = p.z - tz * d * u + tx * d * v; const n = nearest(sx, sz, 12); if (!roadAt(sx, sz, 0.8) && (!n || n.d > 1.5)) { clear = true; break; } }
    for (const o of elder) if (o.post && across(sp, o.post.position.x, o.post.position.z).d < W / 2 + 0.5) o.post.visible = false;
    const post = new THREE.Group(); post.position.set(sx, groundH(sx, sz), sz); post.rotation.y = Math.atan2(-tx * d, -tz * d);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), atmo(new THREE.MeshStandardMaterial({ color: 0x6b6f73, roughness: 0.6 }))); pole.position.y = 0.95; post.add(pole);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), signMat(e.kind === 'road' ? e.name || real?.name || 'Forest road' : real?.name || crossText(e))); face.position.set(0, 1.75, 0.05); post.add(face);
    if (!clear || (!e.name && !real?.name) || /^(appalachian|pacific crest|continental divide)( national scenic)? trail$/i.test(e.name || real?.name || '')) post.visible = false;                // no sign on a nameless track, nor one that calls the trail a road
    scene.add(post);
    if (depot) {                                                  // walk on the shoulder, on the same side as the business, never down the middle
      const nrm = (i) => { const A = sp[Math.max(0, i - 1)], B = sp[Math.min(sp.length - 1, i + 1)], l = Math.hypot(B.x - A.x, B.z - A.z) || 1; return [-(B.z - A.z) / l, (B.x - A.x) / l]; };
      const [kx, kz] = nrm(depot.at), side = Math.sign((depot.stand.x - sp[depot.at].x) * kx + (depot.stand.z - sp[depot.at].z) * kz) || 1;
      depot.path = sp.slice(ci, depot.at + 1).map((q, k) => { const [nx, nz] = nrm(ci + k), o = side * 3.7 * Math.min(1, k / 2.5); return { x: q.x + nx * o, z: q.z + nz * o, y: groundH(q.x + nx * o, q.z + nz * o) + 0.05 }; }).concat([{ x: depot.stand.x, z: depot.stand.z, y: depot.stand.y }]);   // the road walk from the crossing to the door
    }
    if (van) {             // nose towards the trail, the camp chairs in front of it
      const side = Math.sign(van.ox * van.uz - van.oz * van.ux) || 1; van.g = janetVan(side); van.g.position.set(van.x, groundH(van.x, van.z), van.z); van.g.rotation.y = Math.atan2(van.ux, van.uz);
      scene.add(van.g); van.g.updateMatrixWorld(true); van.folk = vanFolk(van.g, side); van.g.userData.you = you?.() || null;
    }
    const away = () => { const q = D.pathPos(getS(), {}), R = (world.q?.r || 100) + 40; for (let i = 0; i < sp.length; i += 3) if (Math.hypot(sp[i].x - q.x, sp[i].z - q.z) < R) return false; return true; };      // out of sight, so its banks can go
    return { away, mesh, post, added, depot, van, bgroup, real: !!real, tried: !!cached('r', lat, lon, 260)?.length, cars: [], next: 3 + Math.random() * 6, p, curve, len, sp, W, e };
  }
  function drop(o) {
    for (const [k, v] of live) if (v.on?.includes(o)) live.delete(k);      // whoever shared this road lays it anew
    o.depot?.dispose(); if (o.van) { o.van.folk.dispose(); scene.remove(o.van.g); o.van.g.traverse((m) => m.geometry?.dispose()); } scene.remove(o.bgroup); o.bgroup.traverse((m) => m.geometry?.dispose());
    scene.remove(o.mesh, o.post); o.mesh.geometry.dispose();
    for (const c of o.cars) scene.remove(c.g);
    for (const q of o.added) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
  }
  const asked = new Set();
  return {
    reset() { for (const o of live.values()) drop(o); live.clear(); },              // the ground is being laid again: roads are rebuilt on it
    live, depotOf: (e) => live.get(e)?.depot || null, vanOf: (e) => live.get(e)?.van || null,
    // how far to the left of the path the shoulder is, where the trail runs along a paved road here (q: the path, f: the way you walk). 0 where it only crosses one
    shoulder(q, fx, fz) {
      let b = null; for (const o of live.values()) { if (!o.sp || small(o.e)) continue; const n = o.sp; for (let i = 0; i < n.length - 1; i++) { const A = n[i], B = n[i + 1]; if (Math.abs(A.x - q.x) > 14 || Math.abs(A.z - q.z) > 14) continue; const dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((q.x - A.x) * dx + (q.z - A.z) * dz) / (l * l))), cx = A.x + dx * u, cz = A.z + dz * u, d = Math.hypot(q.x - cx, q.z - cz); if (d < o.W / 2 + 0.6 && (!b || d < b.d)) b = { d, cx, cz, c: Math.abs(dx * fx + dz * fz) / l, W: o.W }; } }
      return !b || b.c < 0.86 ? 0 : Math.max(0, Math.min(7, b.W / 2 + 0.5 - ((q.x - b.cx) * fz - (q.z - b.cz) * fx)));
    },
    hit(ray) { for (const [e, o] of live) { if (!o.depot) continue; o.depot.roots.forEach((g) => g.updateMatrixWorld(true)); const h = ray.intersectObjects(o.depot.roots, true); if (h.length && h[0].distance < 170) return e; } return null; },
    tick(dt, points) {
      const s = getS(), d = getDir();
      for (const e of points) {
        const ahead = (e.s - s) * d, o = live.get(e);
        if (ahead < 3500 && ahead > -400 && !asked.has(e)) { asked.add(e); const la = D.latAt(e.s), lo = D.lonAt(e.s); roadsAt(la, lo).then(() => { if (!small(e)) buildingsAt(la, lo); }); }
        if (o && !o.real && !o.tried && ahead > 150 && cached('r', D.latAt(e.s), D.lonAt(e.s), 260)?.length) { drop(o); live.delete(e); continue; }   // the real road arrived: rebuild it out of sight (once: when the map's road is too far off to use, trying again would rebuild it every frame)
        if (o && vanAt && ahead > 150 && !!o.van !== !!vanAt(e)) { drop(o); live.delete(e); continue; }      // the van has come or gone (morning, evening, hiking together with somebody): rebuilt out of sight, like the real road above
        if (!o && ahead < 250 && ahead > -40) {
          const wide = (q) => (q.dirt ? Math.min(4.6, WIDE[q.cls] || 4) : WIDE[q.cls] || 9), mine = wide(e);      // of roads close together the widest is laid first, and the others join it
          for (const q of points) { const a = (q.s - s) * d; if (q !== e && Math.abs(q.s - e.s) < 200 && a > -75 && a < 325 && !live.has(q) && (wide(q) > mine || (hasDepot?.(q) && !hasDepot?.(e)))) live.set(q, build(q)); }
          live.set(e, build(e));
        }
        else if (o && (ahead > 330 || ahead < -80) && (Math.abs(ahead) > 900 || o.away())) { drop(o); live.delete(e); }
      }
      for (const [e, o] of live) {
        const near = Math.abs((e.s - s) * d) < 14;
        o.depot?.tick(ATM.uNight.value); if (o.van) { o.van.g.userData.you = you?.() || null; o.van.folk.tick(dt); }
        o.next -= dt;
        if (o.next <= 0 && !near && o.cars.length < 3 && !small(e)) {
          const dirn = Math.random() < 0.5 ? 1 : -1, c = car(CAR[Math.floor(Math.random() * CAR.length)]);
          scene.add(c);
          o.cars.push({ g: c, u: dirn > 0 ? 6 : o.len - 6, dirn, lane: -1.6 * dirn, v: 11 + Math.random() * 6 });
          o.next = 7 + Math.random() * 14;
        }
        for (let i = o.cars.length - 1; i >= 0; i--) {
          const c = o.cars[i], at = (d) => { const t = Math.max(0, Math.min(1, (c.u + c.dirn * d) / o.len)), P = o.curve.getPointAt(t), T = o.curve.getTangentAt(t); return [P.x - T.z * (c.lane + (c.side || 0)), P.z + T.x * (c.lane + (c.side || 0))]; };
          let free = 1e9; for (const q of o.cars) if (q !== c && q.dirn === c.dirn && Math.abs(q.lane - c.lane) < 1) { const f = (q.u - c.u) * c.dirn; if (f > 0) free = Math.min(free, f); }
          c.u += c.dirn * drive(c, dt, at, free) * dt;                      // brakes for hikers and pets
          if (c.u < 3 || c.u > o.len - 3) { scene.remove(c.g); o.cars.splice(i, 1); continue; }
          const t = c.u / o.len, P = o.curve.getPointAt(t), T = o.curve.getTangentAt(t), x = P.x - T.z * (c.lane + (c.side || 0)), z = P.z + T.x * (c.lane + (c.side || 0));
          c.g.rotation.y = Math.atan2(T.x * c.dirn, T.z * c.dirn);
          c.g.position.set(x, groundH(x, z) + 0.05, z);
        }
      }
    }
  };
}
