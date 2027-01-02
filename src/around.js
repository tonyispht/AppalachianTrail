// around.js (the same file in all four trail games): a way on foot from one spot to another round whatever stands between them.
// Report AT-42: the walk to a shelter's privy was one straight line, so from the wrong side the hiker went through the corner of the shelter like a ghost.
// Nothing is listed by hand: the models themselves are read. Whatever is knee to head high is a wall and never crossed; whatever is only low
// (a sleeping platform, a fire ring, a bench) is walked round when that costs little, and stepped over only when there is no other way.
import * as THREE from 'three';

const CELL = 0.15, BODY = 0.32, EDGE = 6, LOW = 0.14, TALL = 0.95, HIGH = 1.75, FAR = 45, STEP = 10;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), BOX = new THREE.Box3();

// wayRound(from, to, roots, o): from and to are { x, z }, roots the models that may be in the way, o.trunks = [{ x, z, r }], o.ground(x, z) = height.
// Gives [from, ..., to]; the straight line when nothing is in the way or no way round exists.
export function wayRound(from, to, roots = [], o = {}) {
  const straight = [from, to];
  try {
    const len = Math.hypot(to.x - from.x, to.z - from.z); if (!(len > 0.6) || len > FAR) return straight;
    const x0 = Math.min(from.x, to.x) - EDGE, z0 = Math.min(from.z, to.z) - EDGE, nx = Math.ceil((Math.abs(to.x - from.x) + EDGE * 2) / CELL), nz = Math.ceil((Math.abs(to.z - from.z) + EDGE * 2) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const raw = new Uint8Array(nx * nz), mark = (x, z, v) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); if (i >= 0 && j >= 0 && i < nx && j < nz && raw[j * nx + i] < v) raw[j * nx + i] = v; };
    let any = false; const floor = new Float32Array(nx * nz).fill(NaN);
    for (const root of roots) {
      if (!root) continue; root.updateWorldMatrix(true, true); const y0 = root.getWorldPosition(A).y, gy = o.ground ? (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); if (i < 0 || j < 0 || i >= nx || j >= nz) return 1e9; const c = j * nx + i; return floor[c] === floor[c] ? floor[c] : (floor[c] = o.ground(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL)); } : () => y0;      // heights are counted from the ground under each thing
      root.traverseVisible((m) => {
        const g = m.geometry, p = g?.attributes?.position, mt = m.material; if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !p || !mt || Array.isArray(mt) || (mt.transparent && !mt.depthWrite) || mt.blending === THREE.AdditiveBlending) return;
        if (!g.boundingBox) g.computeBoundingBox(); BOX.copy(g.boundingBox).applyMatrix4(m.matrixWorld); if (BOX.max.x < x0 || BOX.min.x > x1 || BOX.max.z < z0 || BOX.min.z > z1) return;
        const ix = g.index, n = ix ? ix.count : p.count, W = m.matrixWorld;
        for (let t = 0; t + 2 < n; t += 3) {
          A.fromBufferAttribute(p, ix ? ix.getX(t) : t).applyMatrix4(W); B.fromBufferAttribute(p, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(W); C.fromBufferAttribute(p, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(W);
          if (Math.max(A.x, B.x, C.x) < x0 || Math.min(A.x, B.x, C.x) > x1 || Math.max(A.z, B.z, C.z) < z0 || Math.min(A.z, B.z, C.z) > z1) continue;
          const k = Math.min(240, Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / (CELL * 0.7))));
          for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, v = j / k, w = 1 - u - v, x = A.x * u + B.x * v + C.x * w, z = A.z * u + B.z * v + C.z * w, y = A.y * u + B.y * v + C.y * w - gy(x, z); if (y < LOW || y > HIGH) continue; mark(x, z, y >= TALL ? 2 : 1); any = true; }
        }
      });
    }
    for (const q of o.trunks || []) { if (!(q.r > 0.04)) continue; any = true; for (let a = 0; a < 12; a++) for (let r = 0; r <= q.r; r += CELL * 0.6) mark(q.x + Math.sin(a * Math.PI / 6) * r, q.z + Math.cos(a * Math.PI / 6) * r, 2); }
    if (!any) return straight;
    // a person is wider than a dot: walls grow by half a body, low things by one cell
    const lv = new Uint8Array(nx * nz), R = Math.ceil(BODY / CELL);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = raw[j * nx + i]; if (!v) continue; const r = v === 2 ? R : 1; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (a * a + b * b > r * r + 1) continue; const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < nx && jj < nz && lv[jj * nx + ii] < v) lv[jj * nx + ii] = v; } }
    // where the walk begins and ends is free: the door of a privy is close to its wall, and a hiker may stand beside one
    const cell = (p) => [Math.min(nx - 1, Math.max(0, Math.floor((p.x - x0) / CELL))), Math.min(nz - 1, Math.max(0, Math.floor((p.z - z0) / CELL)))];
    for (const p of straight) { const [ci, cj] = cell(p), r = Math.ceil(0.5 / CELL); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const ii = ci + a, jj = cj + b; if (a * a + b * b <= r * r && ii >= 0 && jj >= 0 && ii < nx && jj < nz && raw[jj * nx + ii] < 2) lv[jj * nx + ii] = 0; } }
    const at = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? 2 : lv[j * nx + i]; };
    const worst = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / (CELL * 0.45))); let w = 0; for (let i = 0; i <= n && w < 2; i++) w = Math.max(w, at(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)); return w; };
    if (!worst(from, to)) return straight;
    // the cheapest way over the grid (A*), low things cost ten times their length
    const [si, sj] = cell(from), [ti, tj] = cell(to), s0 = sj * nx + si, t0 = tj * nx + ti; if (lv[s0] === 2 || lv[t0] === 2) return straight;
    const cost = new Float32Array(nx * nz).fill(Infinity), prev = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz), heap = [], h = (i, j) => Math.hypot(i - ti, j - tj);
    const push = (f, c) => { heap.push([f, c]); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    cost[s0] = 0; push(h(si, sj), s0); let found = false;
    while (heap.length) {
      const c = pop()[1]; if (done[c]) continue; done[c] = 1; if (c === t0) { found = true; break; } const i = c % nx, j = (c - i) / nx;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const d = jj * nx + ii; if (done[d] || lv[d] === 2) continue;
        if (a && b && (lv[j * nx + ii] === 2 || lv[jj * nx + i] === 2)) continue;                    // never squeeze past a corner
        const g = cost[c] + (a && b ? 1.4142 : 1) * (lv[d] ? STEP : 1); if (g < cost[d]) { cost[d] = g; prev[d] = c; push(g + h(ii, jj), d); }
      }
    }
    if (!found) return straight;
    const cells = []; for (let c = t0; c !== -1; c = prev[c]) cells.push(c); cells.reverse();
    const pts = cells.map((c) => ({ x: x0 + (c % nx + 0.5) * CELL, z: z0 + (Math.floor(c / nx) + 0.5) * CELL })); pts[0] = { x: from.x, z: from.z }; pts[pts.length - 1] = { x: to.x, z: to.z };
    // pull the string tight: from each corner straight to the farthest one in plain sight, never across anything worse than where the two stand
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; for (; j > i + 1; j--) if (worst(pts[i], pts[j]) <= Math.max(at(pts[i].x, pts[i].z), at(pts[j].x, pts[j].z))) break; out.push(pts[j]); i = j; }
    if (out.length < 3) return straight;
    const way = out.map((p) => ({ x: p.x, z: p.z, y: o.ground ? o.ground(p.x, p.z) : 0 })); way[0] = from; way[way.length - 1] = to; return way;
  } catch (e) { return straight; }
}
