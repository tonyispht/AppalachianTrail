// Real lakes and ponds from OpenStreetMap, drawn as water sheets so they show up from vistas and from the road.
import * as THREE from 'three';
import { atmo } from './sky.js';
import { lakesAt } from './osm.js';
export function makeLakes({ scene, D, groundH }) {
  const group = new THREE.Group(); scene.add(group);
  let at = -1e9, token = 0, lastFrame = -1;
  const mat = atmo(new THREE.MeshStandardMaterial({ color: 0x3d6f86, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'lake');
  function clear() { for (const m of [...group.children]) { group.remove(m); m.geometry.dispose(); } }
  function draw(list) {
    clear(); const F = D.frame;
    for (const L of list) {
      const w = L.p.map(([la, lo]) => new THREE.Vector2((lo - F.lon0) * F.kx, -(la - F.lat0) * F.kz));
      if (w.length < 4) continue;
      // lake level: the lowest shore height, because a lake lies in the bottom of its valley
      const hs = w.map((q) => groundH(q.x, q.y)).sort((a, b) => a - b), y = hs[Math.floor(hs.length * 0.2)] - 0.15;
      const tri = THREE.ShapeUtils.triangulateShape(w.slice(0, -1), []); if (!tri.length) continue;
      const pos = []; for (const q of w) pos.push(q.x, y, q.y);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(tri.flat()); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; group.add(m);
    }
  }
  return {
    reset() { clear(); at = -1e9; lastFrame = -1; },
    tick(s) {
      if (Math.abs(s - at) < 2500 && lastFrame === D.frame.id) return;
      at = s; lastFrame = D.frame.id; const my = ++token, la = D.latAt(s), lo = D.lonAt(s);
      lakesAt(Math.round(la * 50) / 50, Math.round(lo * 50) / 50).then((v) => { if (v && my === token) draw(v); });
    },
    get count() { return group.children.length; }
  };
}
