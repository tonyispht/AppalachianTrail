// Living water: a small wave simulation that travels with the hiker. Legs, animals, raindrops and splashes push on it; waves run out, slow down in the
// shallows, and break up against trunks and banks. Duckweed is dragged and parted by the current that moving things leave behind, and leaves, sprigs and twigs
// float on top: they ride the waves, drift, get shoved aside and come to rest. Everything is real metres and seconds, worked out on the processor (a fraction
// of a millisecond), then handed to the water shader (materials.js), the lily pads and the reflections (post.js) as two small textures.
import * as THREE from 'three';
import { atmo } from './sky.js';
import { clamp, lerp, smooth, rng } from './util.js';

const px = (n, type, f) => { const t = new THREE.DataTexture(type === THREE.HalfFloatType ? new Uint16Array(n * n * 4) : new Uint8Array(n * n * 4).fill(127), n, n, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };
// shared with every shader that shows water. uWin: the simulated square (corner x, corner z, 1 / its size, 0 = switched off)
export const RIP = { tRip: { value: px(4, THREE.UnsignedByteType) }, tWeed: { value: px(4, THREE.HalfFloatType) }, uWin: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const RIP_GLSL = `uniform sampler2D tRip, tWeed; uniform vec4 uWin;
  float ripIn(vec2 w, out vec2 u){ u = (w-uWin.xy)*uWin.z; vec2 e = min(u, 1.0-u); return uWin.w*smoothstep(0.0,0.07,min(e.x,e.y)); }
  vec4 ripAt(vec2 u){ vec4 r = (texture2D(tRip,u)*255.0-127.0)/127.0; return vec4(sign(r.xy)*r.xy*r.xy*0.8, r.z*0.5+0.5, sign(r.w)*r.w*r.w*0.16); }      // slope towards +x, +z; foam; height in metres
`;
const M = 64, LV = { low: 112, med: 144, high: 176, ultra: 224 }, SIZE = 13.5, DT = 1 / 60, DROPS = 340, G = 9.81;

// X: { scene, waterAt, trunks(x, z, r) -> [{ x, z, r }], sound(strength, distance), level }
export function makeWater(X) {
  const N = LV[X.level] || 144, dx = SIZE / N, mx = SIZE / M; let h = new Float32Array(N * N), v = new Float32Array(N * N), k = new Float32Array(N * N), tmp = new Float32Array(N * N), on = false, x0 = 0, z0 = 0, acc = 0, calm = 0, solids = [];
  let Dx = new Float32Array(M * M), Dz = new Float32Array(M * M), Vx = new Float32Array(M * M), Vz = new Float32Array(M * M), foam = new Float32Array(M * M), T1 = new Float32Array(M * M), T2 = new Float32Array(M * M), T3 = new Float32Array(M * M);
  const tr = px(N, THREE.UnsignedByteType), tw = px(M, THREE.HalfFloatType); RIP.tRip.value = tr; RIP.tWeed.value = tw; const half = THREE.DataUtils.toHalfFloat, sponge = new Float32Array(N); for (let i = 0; i < N; i++) sponge[i] = 1 - 0.16 * (1 - smooth(0, 9, Math.min(i, N - 1 - i)));

  /* ---------- the moving square ---------- */
  const DN = 44, depA = new Float32Array(DN * DN), depB = new Float32Array(DN * DN); let job = null, wetN = 0;
  function begin(cx, cz) { job = { x: Math.round((cx - SIZE / 2) / mx) * mx, z: Math.round((cz - SIZE / 2) / mx) * mx, i: 0, wet: 0 }; }
  function work(n) { const J = job, s = SIZE / (DN - 1); for (; n-- > 0 && J.i < DN * DN; J.i++) { const d = X.waterAt(J.x + (J.i % DN) * s, J.z + (J.i / DN | 0) * s).depth; depB[J.i] = d; if (d > 0.02) J.wet++; } return J.i >= DN * DN; }
  const shift = (A, n, sx, sz, B) => { B.fill(0); for (let j = 0; j < n; j++) { const q = j + sz; if (q < 0 || q >= n) continue; const a = Math.max(0, -sx), b = Math.min(n, n - sx); if (b > a) B.set(A.subarray(q * n + a + sx, q * n + b + sx), j * n + a); } return B; };
  function land() {                                                             // the new square is measured: slide everything over
    const J = job; job = null; const was = on, sx = (J.x - x0) / dx, sz = (J.z - z0) / dx, far = !was || Math.abs(sx) > N || Math.abs(sz) > N; wetN = J.wet; on = J.wet > 0; depA.set(depB);
    if (far) { h.fill(0); v.fill(0); for (const A of [Dx, Dz, Vx, Vz, foam]) A.fill(0); }
    else { const ax = Math.round(sx), az = Math.round(sz), mx1 = Math.round((J.x - x0) / mx), mz1 = Math.round((J.z - z0) / mx); let t = shift(h, N, ax, az, tmp); tmp = h; h = t; t = shift(v, N, ax, az, tmp); tmp = v; v = t; Dx = swap(Dx, mx1, mz1); Dz = swap(Dz, mx1, mz1); Vx = swap(Vx, mx1, mz1); Vz = swap(Vz, mx1, mz1); foam = swap(foam, mx1, mz1); }
    x0 = J.x; z0 = J.z; if (!on) { RIP.uWin.value.w = 0; return; }
    const c = DT * DT / (dx * dx), f = (DN - 1) / N; for (let j = 0; j < N; j++) { const v0 = (j + 0.5) * f, a = v0 | 0, q = v0 - a; for (let i = 0; i < N; i++) { const u0 = (i + 0.5) * f, b = u0 | 0, p = u0 - b, o = a * DN + b, d = (depA[o] * (1 - p) + depA[o + 1] * p) * (1 - q) + (depA[o + DN] * (1 - p) + depA[o + DN + 1] * p) * q; k[j * N + i] = d > 0.012 ? c * clamp(G * d, 0.25, 2.1) : 0; } }      // waves run at the square root of g times depth
    solids = X.trunks(x0 + SIZE / 2, z0 + SIZE / 2, SIZE * 0.72); for (const s of solids) each(s.x, s.z, s.r, (o, d) => { if (d < 1) k[o] = 0; });
    for (let o = 0; o < N * N; o++) if (!k[o]) h[o] = v[o] = 0; RIP.uWin.value.set(x0, z0, 1 / SIZE, 1);
  }
  let spare = new Float32Array(M * M); const swap = (A, a, b) => { const B = shift(A, M, a, b, spare); spare = A; return B; };
  function each(x, z, r, f) { const cx = (x - x0) / dx - 0.5, cz = (z - z0) / dx - 0.5, R = Math.max(r / dx, 0.8), a = Math.max(1, Math.ceil(cx - R)), b = Math.min(N - 2, cx + R), c = Math.max(1, Math.ceil(cz - R)), d = Math.min(N - 2, cz + R); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const ex = (i - cx) / R, ez = (j - cz) / R, q = ex * ex + ez * ez; if (q <= 1) f(j * N + i, q, ex, ez); } }
  const eachM = (x, z, r, f) => { const cx = (x - x0) / mx - 0.5, cz = (z - z0) / mx - 0.5, R = Math.max(r / mx, 1.1), a = Math.max(1, Math.ceil(cx - R)), b = Math.min(M - 2, cx + R), c = Math.max(1, Math.ceil(cz - R)), d = Math.min(M - 2, cz + R); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const ex = (i - cx) / R, ez = (j - cz) / R, q = ex * ex + ez * ez; if (q <= 1) f(j * M + i, 1 - q, ex, ez); } };
  const inside = (x, z) => on && x > x0 + 0.3 && z > z0 + 0.3 && x < x0 + SIZE - 0.3 && z < z0 + SIZE - 0.3, cell = (x, z) => ((z - z0) / dx | 0) * N + ((x - x0) / dx | 0);

  /* ---------- things in the water ---------- */
  const seen = new Map(); let frame = 0, list = [];
  // a round body of radius r, half under water at x, z. Its speed is worked out from where it was last time. power: how hard it pushes
  function body(key, x, z, r, power = 1, y = null) {
    let b = seen.get(key); if (!b) seen.set(key, (b = { x, z, vx: 0, vz: 0, wet: false, n: 0 })); b.n = frame; b.r = r; b.p = power; b.nx = x; b.nz = z; b.y = y; list.push(b); return b;
  }
  function push(b, dt) {
    const mv = Math.hypot(b.nx - b.x, b.nz - b.z), jump = mv > 2.5; const vx = jump ? 0 : (b.nx - b.x) / dt, vz = jump ? 0 : (b.nz - b.z) / dt, q = Math.min(1, dt * 18); b.vx += (vx - b.vx) * q; b.vz += (vz - b.vz) * q; b.x = b.nx; b.z = b.nz;
    const wet = inside(b.x, b.z) && k[cell(b.x, b.z)] > 0, s = Math.hypot(b.vx, b.vz); if (wet && !b.wet && s > 1.4 && !jump && b.p > 0.3) splash(b.x, b.z, clamp(s * 0.09, 0.08, 0.4), b.vx * 0.3, b.vz * 0.3); b.wet = wet; if (!wet || s < 0.02) return;
    const sp = Math.min(s, 3.2), nx = b.vx / s, nz = b.vz / s, K = sp * (0.35 + 0.65 * Math.min(1, sp)) * b.p * 0.62 * dt; calm = 0;
    each(b.x, b.z, b.r * 2.3, (o, d, ex, ez) => { if (k[o]) v[o] += (ex * nx + ez * nz) * (1 - d) * (1 - d) * K * 0.32; });         // water heaps up in front and drops away behind
    eachM(b.x, b.z, b.r * 2.6 + 0.1, (o, w, ex, ez) => { const g = Math.min(1, w * dt * 9 * b.p); Vx[o] += (Math.min(sp, 1.7) * (nx * 0.75 + ex * 0.65) - Vx[o]) * g; Vz[o] += (Math.min(sp, 1.7) * (nz * 0.75 + ez * 0.65) - Vz[o]) * g; if (sp > 0.9) foam[o] = Math.min(1, foam[o] + w * dt * (sp - 0.9) * b.p * 1.3); });
  }
  // something hits the surface: a crater, a ring, and drops thrown up and out
  function splash(x, z, e, vx = 0, vz = 0, spray = 1) {
    if (!inside(x, z) || !k[cell(x, z)]) return false; calm = 0; const r = 0.1 + 0.3 * e, a = 0.014 + 0.17 * e; each(x, z, r * 2.6, (o, d) => { if (k[o]) { const q = d * 6.8 * 0.5; h[o] -= a * (1 - q) * Math.exp(-q); } });
    eachM(x, z, 0.25 + 0.75 * e, (o, w, ex, ez) => { Vx[o] += ex * w * e * 2.6; Vz[o] += ez * w * e * 2.6; foam[o] = Math.min(1, foam[o] + w * e * 0.9); });
    if (spray > 0 && e > 0.05) { const n = Math.round((4 + 130 * e) * spray), y = X.waterAt(x, z).y; for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, o = Math.sqrt(Math.random()), up = (0.9 + 3.6 * e) * (0.35 + 0.75 * Math.random()), out = (0.25 + 1.5 * e) * o; drop(x + Math.cos(t) * r * 0.6, y + 0.02, z + Math.sin(t) * r * 0.6, Math.cos(t) * out + vx * 0.5, up, Math.sin(t) * out + vz * 0.5, y, 0.6 + Math.random() * 0.8); } }
    return true;
  }

  /* ---------- drops in the air ---------- */
  const P = new Float32Array(DROPS * 3), S = Array.from({ length: DROPS }, () => ({ on: 0 })), pg = new THREE.BufferGeometry(), pc = document.createElement('canvas'); pc.width = pc.height = 32; { const g = pc.getContext('2d'), q = g.createRadialGradient(13, 11, 1, 16, 16, 15); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(226,236,240,.75)'); q.addColorStop(1, 'rgba(180,196,204,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }
  pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pm = new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, opacity: 0.85, color: 0xcfdadd }), pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.visible = false; X.scene.add(pts); let pi = 0, flying = 0;
  function drop(x, y, z, vx, vy, vz, wy, m) { const s = S[pi = (pi + 1) % DROPS]; s.on = 1; s.x = x; s.y = y; s.z = z; s.vx = vx; s.vy = vy; s.vz = vz; s.w = wy; s.m = m; }
  function air(dt) {
    flying = 0; for (const s of S) { if (!s.on) continue; s.vy -= G * dt; const f = 1 - 0.5 * dt / s.m; s.vx *= f; s.vz *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < s.w && s.vy < 0) { s.on = 0; if (inside(s.x, s.z)) { const o = cell(s.x, s.z), a = 0.0028 * s.m * Math.min(2, -s.vy); if (o > N && o < N * N - N - 1 && k[o]) { h[o] -= a; h[o - 1] += a / 4; h[o + 1] += a / 4; h[o - N] += a / 4; h[o + N] += a / 4; calm = 0; } } continue; } P[flying * 3] = s.x; P[flying * 3 + 1] = s.y; P[flying * 3 + 2] = s.z; flying++; }
    pts.visible = flying > 0; if (flying) { pg.setDrawRange(0, flying); pg.attributes.position.needsUpdate = true; }
  }

  /* ---------- the waves themselves ---------- */
  function wave() {
    for (let j = 1; j < N - 1; j++) { const e = sponge[j]; for (let i = 1, o = j * N + 1; i < N - 1; i++, o++) { const c = k[o]; if (c) v[o] = (v[o] + (h[o - 1] + h[o + 1] + h[o - N] + h[o + N] - 4 * h[o]) * c) * 0.9925 * e * sponge[i]; } }
    let m = 0; for (let o = N; o < N * N - N; o++) { const q = (h[o] = (h[o] + v[o]) * 0.9985); if (q > m) m = q; else if (-q > m) m = -q; } return m;
  }
  const bil = (A, u, w) => { u = clamp(u, 0, M - 1.001); w = clamp(w, 0, M - 1.001); const i = u | 0, j = w | 0, p = u - i, q = w - j, o = j * M + i; return (A[o] * (1 - p) + A[o + 1] * p) * (1 - q) + (A[o + M] * (1 - p) + A[o + M + 1] * p) * q; };
  function drift(dt) {                                                          // the current carries the duckweed with it, and dies away
    const a = Math.exp(-1.5 * dt), b = Math.exp(-dt / 34), f = Math.exp(-dt / 1.7), s = dt / mx; for (let j = 0, o = 0; j < M; j++) for (let i = 0; i < M; i++, o++) { const x = Vx[o], z = Vz[o]; if (x * x + z * z < 1e-6) { T1[o] = Dx[o] * b; T2[o] = Dz[o] * b; T3[o] = foam[o] * f; continue; } const u = i - x * s, w = j - z * s; T1[o] = clamp((bil(Dx, u, w) + x * dt) * b, -1.2, 1.2); T2[o] = clamp((bil(Dz, u, w) + z * dt) * b, -1.2, 1.2); T3[o] = bil(foam, u, w) * f; }
    let t = Dx; Dx = T1; T1 = t; t = Dz; Dz = T2; T2 = t; t = foam; foam = T3; T3 = t; for (let o = 0; o < M * M; o++) { Vx[o] *= a; Vz[o] *= a; }
  }
  const enc = (q) => { const s = Math.sqrt(Math.min(1, Math.abs(q))) * 127; return 127.5 + (q < 0 ? -s : s) | 0; };
  function upload() {
    const A = tr.image.data, i2 = 1 / (2 * dx * 0.8); for (let j = 1; j < N - 1; j++) for (let i = 1, o = j * N + 1; i < N - 1; i++, o++) { const q = o * 4, c = h[o]; if (!k[o]) { A[q] = A[q + 1] = A[q + 3] = 127; continue; } A[q] = enc((h[o - 1] - h[o + 1]) * i2); A[q + 1] = enc((h[o - N] - h[o + N]) * i2); A[q + 3] = enc(c * 6.25); } tr.needsUpdate = true;
    const B = tw.image.data; for (let j = 0, o = 0; j < M; j++) for (let i = 0; i < M; i++, o++) { const e = i > 0 && i < M - 1 && j > 0 && j < M - 1 ? (Dx[o + 1] - Dx[o - 1] + Dz[o + M] - Dz[o - M]) / (2 * mx) : 0, q = o * 4; B[q] = half(Dx[o]); B[q + 1] = half(Dz[o]); B[q + 2] = half(e); B[q + 3] = half(foam[o]); } tw.needsUpdate = true;
  }

  /* ---------- leaves, sprigs and twigs afloat ---------- */
  const F = { low: 46, med: 80, high: 120, ultra: 170 }[X.level] || 80, fl = new Map(), KIND = []; const mat = atmo(new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, vertexColors: true }), 'float');
  const leafShape = (n, lob, w) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283 - 1.571, r = 1 - lob * (0.5 - 0.5 * Math.cos(a * 5 + 7.85)); const x = Math.cos(a) * r * w, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } return s; };
  const flat = (g, fold, tint) => { g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + Math.abs(x) * fold + z * z * fold * 0.4); const q = 0.72 + 0.35 * Math.min(1, Math.abs(x) * 2) + tint * z; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = q; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const sprig = () => { const s = new THREE.Shape(); s.moveTo(-0.02, -1); for (let i = 0; i < 13; i++) { const y = -0.9 + i * 0.14, w = 0.42 * Math.sin((i + 1.4) / 14 * 3.1); s.lineTo(0.02, y); s.lineTo(w, y + 0.11); s.lineTo(0.03, y + 0.07); } s.lineTo(0, 1); for (let i = 12; i >= 0; i--) { const y = -0.9 + i * 0.14, w = 0.42 * Math.sin((i + 1.4) / 14 * 3.1); s.lineTo(-0.03, y + 0.07); s.lineTo(-w, y + 0.11); s.lineTo(-0.02, y); } return s; };
  for (const [geo, size, cols, mass] of [[flat(new THREE.ShapeGeometry(leafShape(40, 0.42, 0.9)), 0.12, 0.05), 0.045, [0x9c2f1c, 0xb8452a, 0x7a3a22, 0xa86a2a], 1], [flat(new THREE.ShapeGeometry(leafShape(22, 0, 0.42)), 0.2, 0.1), 0.05, [0x6d4a26, 0x8a6430, 0x5c6a2c, 0x7a5a34], 1], [flat(new THREE.ShapeGeometry(sprig()), 0.02, 0), 0.085, [0x9a5524, 0x84451e, 0xa8692f], 0.8], [flat(new THREE.CylinderGeometry(0.035, 0.05, 2, 6).rotateX(Math.PI / 2).rotateX(Math.PI / 2), 0, 0), 0.13, [0x4a3d30, 0x5c4a38], 2.4]]) { const m = new THREE.InstancedMesh(geo, mat, F); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); X.scene.add(m); KIND.push({ m, size, cols: cols.map((c) => new THREE.Color(c)), mass }); }
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), U = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), MT = new THREE.Matrix4(), PV = new THREE.Vector3(), SV = new THREE.Vector3(); let sow = 0;
  function float(dt, cx, cz, wind) {
    if ((sow -= dt) <= 0) {                                                     // each square metre of still water has its own litter, the same every time you come by
      sow = 0.4; for (const [id, f] of fl) if (Math.abs(f.x - cx) > 7.6 || Math.abs(f.z - cz) > 7.6 || !inside(f.x, f.z)) fl.delete(id);
      const R = 6, a = Math.floor(cx) - R, b = Math.floor(cz) - R; for (let j = 0; j <= 2 * R; j++) for (let i = 0; i <= 2 * R; i++) { if (fl.size >= F) break; const gx = a + i, gz = b + j, id = gx * 73856093 ^ gz * 19349663; if (fl.has(id)) continue; const r = rng((id >>> 0) || 1); if (r() > 0.62) continue; const x = gx + r(), z = gz + r(); if (!inside(x, z) || !k[cell(x, z)]) continue; const w = X.waterAt(x, z); if (w.depth < 0.05 || w.sd < -9) continue; const kind = [0, 1, 1, 2, 2, 2, 3][r() * 7 | 0], K = KIND[kind]; fl.set(id, { x, z, y: w.y, vx: 0, vz: 0, a: r() * 6.283, w: 0, kind, s: K.size * (0.7 + r() * 0.7), c: K.cols[r() * K.cols.length | 0], ph: r() * 9, tx: 0, tz: 0, chk: 0 }); }
    }
    const n = [0, 0, 0, 0]; for (const [id, f] of fl) {
      if (!inside(f.x, f.z)) { fl.delete(id); continue; } const K = KIND[f.kind], o = cell(f.x, f.z), sx = (h[o - 1] - h[o + 1]) / (2 * dx), sz = (h[o - N] - h[o + N]) / (2 * dx), u = (f.x - x0) / mx - 0.5, w = (f.z - z0) / mx - 0.5, cur = 3.4 / K.mass;
      f.vx += (sx * G * 0.8 + (bil(Vx, u, w) + wind[0] * 0.02 - f.vx) * cur) * dt; f.vz += (sz * G * 0.8 + (bil(Vz, u, w) + wind[1] * 0.02 - f.vz) * cur) * dt; const cu = (bil(Vz, u + 1, w) - bil(Vz, u - 1, w) - bil(Vx, u, w + 1) + bil(Vx, u, w - 1)) / (2 * mx); f.w += (-cu * 0.9 - f.w) * Math.min(1, dt * 2.2);
      for (const b of list) { const ex = f.x - b.x, ez = f.z - b.z, d = Math.hypot(ex, ez), R = b.r + f.s * 0.8; if (d < R && d > 1e-4) { f.x += ex / d * (R - d); f.z += ez / d * (R - d); f.vx = f.vx * 0.4 + b.vx * 0.5 + ex / d * 0.15; f.vz = f.vz * 0.4 + b.vz * 0.5 + ez / d * 0.15; f.w += (ex * b.vz - ez * b.vx) * 6; } }
      const X1 = f.x + f.vx * dt, Z1 = f.z + f.vz * dt; if (inside(X1, Z1) && k[cell(X1, Z1)]) { f.x = X1; f.z = Z1; } else { f.vx *= -0.35; f.vz *= -0.35; }       // nudges up against a trunk or the bank
      f.a += f.w * dt; if ((f.chk -= dt) < 0) { f.chk = 1; f.y = X.waterAt(f.x, f.z).y; } const e = Math.min(1, dt * 14); f.tx += (sx - f.tx) * e; f.tz += (sz - f.tz) * e; U.set(clamp(f.tx * 1.2, -0.7, 0.7), 1, clamp(f.tz * 1.2, -0.7, 0.7)).normalize(); Q.setFromUnitVectors(Y, U).multiply(Q2.setFromAxisAngle(Y, f.a));
      if (n[f.kind] >= F) continue; K.m.setMatrixAt(n[f.kind], MT.compose(PV.set(f.x, f.y + h[o] + 0.006, f.z), Q, SV.setScalar(f.s))); K.m.setColorAt(n[f.kind], f.c); n[f.kind]++;
    }
    KIND.forEach((K, i) => { K.m.count = n[i]; K.m.visible = n[i] > 0; if (n[i]) { K.m.instanceMatrix.needsUpdate = true; K.m.instanceColor.needsUpdate = true; } });
  }

  return {
    body, splash, drop, get on() { return on; }, get count() { return fl.size; }, get peak() { let m = 0; for (const q of h) m = Math.max(m, Math.abs(q)); return m; }, get info() { return { N, wetN, flying, bodies: list.length, solids: solids.length, x0, z0, calm }; }, height: (x, z) => (inside(x, z) ? h[cell(x, z)] : 0), floats: fl,
    clear() { on = false; job = null; fl.clear(); seen.clear(); RIP.uWin.value.w = 0; for (const K of KIND) { K.m.count = 0; K.m.visible = false; } for (const s of S) s.on = 0; pts.visible = false; h.fill(0); v.fill(0); },
    // cx, cz: the hiker. o: { rain 0..1, wind [x, z], light 0..1 }
    update(dt, cx, cz, o) {
      dt = Math.min(dt, 0.06); if (dt <= 0) return; frame++; const off = Math.hypot(cx - x0 - SIZE / 2, cz - z0 - SIZE / 2);
      if (!job && (off > 1.5 || !(frame % 240))) { begin(cx, cz); if (off > 5) work(1e9); } if (job && work(DN * DN / 7 | 0)) land();
      if (!on) { list = []; for (const [key, b] of seen) if (b.n < frame - 90) seen.delete(key); if (fl.size) { fl.clear(); for (const K of KIND) K.m.visible = false; } if (flying) air(dt); return; }
      for (const b of list) push(b, dt); if (o.rain > 0.03) { const n = o.rain * dt * 95; for (let i = n + Math.random() | 0; i > 0; i--) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 5.6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (inside(x, z)) { splash(x, z, 0.004 + Math.random() * 0.012, 0, 0, 0); if (Math.random() < 0.3 && k[cell(x, z)]) { const y = X.waterAt(x, z).y; drop(x, y + 0.01, z, 0, 0.7 + Math.random() * 0.6, 0, y, 0.5); } } } }
      air(dt); acc = Math.min(acc + dt, 0.05); let m = 0; while (acc >= DT) { acc -= DT; if (calm < 90) m = Math.max(m, wave()); } if (m > 4e-4) calm = 0; else calm++;      // a mirror needs no work
      drift(dt); float(dt, cx, cz, o.wind || [0, 0]); if (calm < 92 || !(frame % 6)) upload(); pm.color.setScalar(lerp(0.12, 0.88, o.light ?? 1)); list = []; if (!(frame % 200)) for (const [key, b] of seen) if (b.n < frame - 90) seen.delete(key);
    }
  };
}
