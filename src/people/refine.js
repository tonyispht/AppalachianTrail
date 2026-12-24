// Rounds a mesh off for close-ups: every triangle becomes four, and the new points are lifted onto the curve that the normals on both sides describe
// (Phong tessellation). The two triangles at an edge see the same two ends, so nothing opens up between them. Works on indexed geometry with any attributes.
import * as THREE from 'three';
export function refine(g, bend = 0.72) {
  const idx = g.index.array, A = g.attributes, n0 = A.position.count, P = A.position.array, N = A.normal.array, mid = new Map(), ends = [], out = new Uint32Array(idx.length * 4); let o = 0;
  const at = (a, b) => { const k = a < b ? a * n0 + b : b * n0 + a; let i = mid.get(k); if (i === undefined) { i = n0 + ends.length / 2; ends.push(a, b); mid.set(k, i); } return i; };
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2], x = at(a, b), y = at(b, c), z = at(c, a); out.set([a, x, z, x, b, y, z, y, c, x, y, z], o); o += 12; }
  const m = ends.length / 2, n = n0 + m, r = new THREE.BufferGeometry();
  for (const [name, at0] of Object.entries(A)) {
    const s = at0.itemSize, src = at0.array, dst = new src.constructor(n * s); dst.set(src.subarray(0, n0 * s));
    if (name === 'skinIndex' || name === 'skinWeight') continue;
    for (let j = 0; j < m; j++) { const a = ends[j * 2], b = ends[j * 2 + 1], q = n0 + j; for (let c = 0; c < s; c++) dst[q * s + c] = (src[a * s + c] + src[b * s + c]) / 2;
      if (name === 'position') { let ka = 0, kb = 0; for (let c = 0; c < 3; c++) { ka += (dst[q * 3 + c] - P[a * 3 + c]) * N[a * 3 + c]; kb += (dst[q * 3 + c] - P[b * 3 + c]) * N[b * 3 + c]; } for (let c = 0; c < 3; c++) dst[q * 3 + c] -= (ka * N[a * 3 + c] + kb * N[b * 3 + c]) / 2 * bend; }
      else if (name === 'normal') { const l = Math.hypot(dst[q * 3], dst[q * 3 + 1], dst[q * 3 + 2]) || 1; for (let c = 0; c < 3; c++) dst[q * 3 + c] /= l; } }
    r.setAttribute(name, new THREE.BufferAttribute(dst, s, at0.normalized));
  }
  if (A.skinIndex) {
    const si = A.skinIndex.array, sw = A.skinWeight.array, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); I.set(si); W.set(sw);
    for (let j = 0; j < m; j++) { const sum = new Map(); for (const v of [ends[j * 2], ends[j * 2 + 1]]) for (let c = 0; c < 4; c++) { const w = sw[v * 4 + c]; if (w > 0) sum.set(si[v * 4 + c], (sum.get(si[v * 4 + c]) || 0) + w); } const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((a, b) => a + b[1], 0) || 1; top.forEach(([i, w], c) => { I[(n0 + j) * 4 + c] = i; W[(n0 + j) * 4 + c] = w / tot; }); }
    r.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); r.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  }
  r.setIndex(new THREE.BufferAttribute(n > 65535 ? out : Uint16Array.from(out), 1)); g.dispose(); return r;
}
