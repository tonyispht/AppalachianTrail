// Many small stiff parts become a few (the same file in all four trail games). A backpack was some 40 meshes and a pair of poles 16, and every one of them cost the processor a drawing
// call in every frame, for every hiker in sight. `still(group)` bakes the parts of a group that never move against each other: the plain ones (`gear`, which differ only in colour,
// roughness and metal) into ONE mesh that carries those three per corner, and the others into one mesh per material. It looks exactly the same.
import * as THREE from 'three';
import { atmo } from '../sky.js';
let one = null;
const gear = () => {
  if (one) return one;
  one = atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), 'gearset', (sh) => {
    sh.vertexShader = 'attribute vec2 aRM; varying vec2 vRM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRM = aRM;');
    sh.fragmentShader = 'varying vec2 vRM;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= vRM.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= vRM.y;');
  });
  one.shadowSide = THREE.BackSide; one.userData.shared = true; return one;
};
const V = new THREE.Vector3(), N3 = new THREE.Matrix3();
function bake(list, plain) {
  let nv = 0, ni = 0; for (const [o] of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = plain ? null : new Float32Array(nv * 2), C = plain ? new Float32Array(nv * 3) : null, R = plain ? new Float32Array(nv * 2) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
  for (const [o, M] of list) {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, m = o.material, flip = M.determinant() < 0; N3.getNormalMatrix(M);
    const c = plain && (m.userData.base?.c || m.color), r = plain && (m.userData.base?.r ?? m.roughness);
    for (let i = 0; i < p.count; i++) {
      const a = (v0 + i) * 3, b = (v0 + i) * 2; V.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, a); V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize().toArray(N, a);
      if (plain) { C[a] = c.r; C[a + 1] = c.g; C[a + 2] = c.b; R[b] = r; R[b + 1] = m.metalness; } else if (u) { U[b] = u.getX(i); U[b + 1] = u.getY(i); }
    }
    const k = g.index ? g.index.count : p.count, at = (i) => v0 + (g.index ? g.index.getX(i) : i); for (let i = 0; i < k; i += 3) { I[i0++] = at(i); I[i0++] = at(i + (flip ? 2 : 1)); I[i0++] = at(i + (flip ? 1 : 2)); } v0 += p.count;
  }
  const g = new THREE.BufferGeometry(), set = (k, a, s) => a && g.setAttribute(k, new THREE.BufferAttribute(a, s)); set('position', P, 3); set('normal', N, 3); set('uv', U, 2); set('color', C, 3); set('aRM', R, 2); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
export function still(root) {
  const sets = new Map(), inv = new THREE.Matrix4(); root.updateWorldMatrix(false, true); inv.copy(root.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || !o.visible) return; const m = o.material, g = o.geometry; if (Array.isArray(m) || !g.attributes.normal || g.morphAttributes.position || g.groups.length > 1 && Array.isArray(m) || g.drawRange.count !== Infinity) return;
    const plain = m.customProgramCacheKey?.() === 'gear' && !m.map && !m.normalMap && !m.transparent && m.side === THREE.FrontSide; if (!plain && Object.keys(g.attributes).some((k) => !/^(position|normal|uv)$/.test(k))) return;
    const k = plain ? 'gear' : m.uuid + o.receiveShadow; if (!sets.has(k)) sets.set(k, { m, plain, list: [] }); sets.get(k).list.push([o, inv.clone().multiply(o.matrixWorld)]);
  });
  for (const { m, plain, list } of sets.values()) {
    if (list.length < 2) continue; const q = new THREE.Mesh(bake(list, plain), plain ? gear() : m); q.name = 'still'; q.castShadow = list.some(([o]) => o.castShadow); q.receiveShadow = list.some(([o]) => o.receiveShadow);
    for (const [o] of list) { o.removeFromParent(); o.geometry.dispose(); } root.add(q);
  }
  return root;
}
