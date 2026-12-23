// Rivers, lakes and ponds near by: a water sheet wherever the satellite land cover says water, at the level the survey measured (lidar maps
// show the water surface, not the bed). groundH sinks the bed under it (LAND.waterK), so the bank itself draws the shoreline.
import * as THREE from 'three';
import { lakeMaterial } from './fontana.js';
import * as LAND from './land.js';

const R = 840, C = 14, N = Math.round(R * 2 / C) + 1;                 // half width, cell and vertices a side
export function makeWater({ scene, D }) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), lakeMaterial(0.9, [1.6, 0.62, 0.42])); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; scene.add(mesh);
  let cx = 1e9, cz = 1e9, id = -1, loads = -1;
  // level of the water round a point: the mean over the water cells beside it, NaN on dry land
  function level(x, z) {
    const la = D.latOf(z), lo = D.lonOf(x), a = LAND.MLA, o = LAND.MLO, i = Math.floor(lo / o), j = Math.floor(la / a); let s = 0, w = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const lo1 = (i + u + 0.5) * o, la1 = (j + v + 0.5) * a; if (LAND.cover(la1, lo1) !== 80) continue; let h = D.demFine(la1, lo1); if (h !== h) h = D.demNear(la1, lo1); if (h !== h) continue; const k = 1 / (0.3 + Math.hypot((lo1 - lo) / o, (la1 - la) / a)); s += h * k; w += k; }
    return w ? s / w : NaN;
  }
  function draw(px, pz) {
    cx = Math.round(px / C) * C; cz = Math.round(pz / C) * C; const Y = new Float32Array(N * N), at = new Int32Array(N * N).fill(-1), P = [], I = [], x0 = cx - (N - 1) / 2 * C, z0 = cz - (N - 1) / 2 * C;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Y[j * N + i] = level(x0 + i * C, z0 + j * C);
    const v = (i, j) => { const k = j * N + i; if (at[k] < 0) { at[k] = P.length / 3; P.push(x0 + i * C, Y[k] - 0.12, z0 + j * C); } return at[k]; };
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const k = j * N + i, q = [Y[k], Y[k + 1], Y[k + N], Y[k + N + 1]], lo = Math.min(...q), hi = Math.max(...q); if (!(hi - lo < 2.5)) continue;      // dry corner, or a step at a dam
      const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d);
    }
    mesh.geometry.dispose(); const g = mesh.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); mesh.visible = I.length > 0; mesh.userData.cells = I.length / 6;
  }
  return {
    mesh, reset() { id = -1; mesh.visible = false; },
    tick(px, pz, mi) {
      if ((mi > 160 && mi < 173)) { mesh.visible = false; id = -1; return; }         // Fontana Lake is built by hand
      if (id === D.frame.id && loads === LAND.land.count && Math.hypot(px - cx, pz - cz) < 170) return;
      id = D.frame.id; loads = LAND.land.count; draw(px, pz);
    }
  };
}
