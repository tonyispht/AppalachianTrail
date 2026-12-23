// Real lakes and ponds from OpenStreetMap, drawn as water sheets so they show up from vistas and from the road.
import * as THREE from 'three';
import { lakeMaterial } from './fontana.js';
import { lakesAt } from './osm.js';
import * as LAND from './land.js';
export function makeLakes({ scene, D, groundH }) {
  const group = new THREE.Group(); scene.add(group);
  let at = -1e9, token = 0, lastFrame = -1;
  const mat = lakeMaterial(0.9, [1.6, 0.62, 0.42]), cut = lakeMaterial(0.9, [1.6, 0.62, 0.42]); cut.uniforms.uClip.value = 2; let loads = -1;
  // a lake that the survey measured too is drawn by water.js near you, and only from there on by this sheet
  const pick = () => { loads = LAND.land.count; for (const m of group.children) m.material = m.userData.ps.some(([x, z]) => LAND.waterK(D.latOf(z), D.lonOf(x)) > 0.5) ? cut : mat; };
  function clear() { for (const m of [...group.children]) { group.remove(m); m.geometry.dispose(); } }
  function draw(list) {
    clear(); const F = D.frame;
    // the trail near here: no lake may lie across it or hang above it
    const way = []; for (let s = Math.max(0, at - 9000); s <= Math.min(D.TOTAL_M, at + 9000); s += 25) { const q = D.pathPos(s, {}); way.push([q.x, q.z, groundH(q.x, q.z)]); }
    const nearDam = Math.abs(at - 166.98 * D.MI) < 26000;
    const inside = (w, x, z) => { let c = false; for (let i = 0, j = w.length - 1; i < w.length; j = i++) { const a = w[i], b = w[j]; if ((a.y > z) !== (b.y > z) && x < (b.x - a.x) * (z - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
    for (const L of list) {
      if (/fontana|cheoah/i.test(L.n || '')) continue;                 // src/fontana.js draws these two
      const w = L.p.map(([la, lo]) => new THREE.Vector2((lo - F.lon0) * F.kx, -(la - F.lat0) * F.kz));
      if (w.length < 4) continue;
      // lake level: the lowest shore height, because a lake lies in the bottom of its valley
      const hs = w.map((q) => groundH(q.x, q.y)).sort((a, b) => a - b), lvl = hs[Math.floor(hs.length * 0.2)] - 0.15;
      if (nearDam) { const e = D.trueY(lvl); if ((e > 490 && e < 522) || e < 400) continue; }                 // Fontana Lake and Cheoah Lake again, when the map gives no name
      if (way.some((q) => q[2] < lvl + 0.3 && inside(w, q[0], q[1]))) continue;                              // the trail would run under it
      let y = lvl; for (const q of way) if (q[2] < y + 0.5) for (const v of w) if (Math.hypot(v.x - q[0], v.y - q[1]) < 60) { y = Math.min(y, q[2] - 0.5); break; }
      const tri = THREE.ShapeUtils.triangulateShape(w.slice(0, -1), []); if (!tri.length) continue;
      const pos = []; for (const q of w) pos.push(q.x, y, q.y);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(tri.flat()); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; m.userData.ps = []; for (let i = 0; i < tri.length; i += Math.ceil(tri.length / 60)) { const q = tri[i]; m.userData.ps.push([(w[q[0]].x + w[q[1]].x + w[q[2]].x) / 3, (w[q[0]].y + w[q[1]].y + w[q[2]].y) / 3]); } group.add(m);
    }
    pick();
  }
  return {
    reset() { clear(); at = -1e9; lastFrame = -1; },
    tick(s, box) {
      if (loads !== LAND.land.count) pick(); if (box) cut.uniforms.uBox.value.set(box[0] - box[2], box[1] - box[2], box[0] + box[2], box[1] + box[2]); else cut.uniforms.uBox.value.set(0, 0, 0, 0);
      if (Math.abs(s - at) < 2500 && lastFrame === D.frame.id) return;
      at = s; lastFrame = D.frame.id; const my = ++token, la = D.latAt(s), lo = D.lonAt(s);
      lakesAt(Math.round(la * 50) / 50, Math.round(lo * 50) / 50).then((v) => { if (v && my === token) draw(v); });
    },
    get count() { return group.children.length; }
  };
}
