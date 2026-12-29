// One braid that comes from behind the ear and lies over the shoulder, on the clothes and the pack strap. look.overBraid = { color, streak }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function overBraid(person, { color, streak }) {
  const bone = person.bones?.spine3; if (!bone) return; bone.getObjectByName('over-braid')?.removeFromParent();
  const g = person.group, up = g.parent, at = g.position.clone(), turn = g.rotation.clone(); g.removeFromParent(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  const h = person.height || 1.7, side = 1, ms = []; g.traverse((o) => { if (o.isMesh && o.visible) ms.push(o); });
  const ray = new THREE.Raycaster(), O = new THREE.Vector3(), D = new THREE.Vector3(0, 0, -1), front = (x, y) => { ray.set(O.set(x, y, 0.6), D); ray.far = 0.75; const q = ray.intersectObjects(ms, false)[0]; return q ? q.point.z : null; };
  const pts = [[0.05, 0.878, -0.01], [0.064, 0.856, 0.0]].map(([x, y, z]) => new THREE.Vector3(x * side * h / 1.7, y * h, z)); let z = 0.03;
  for (let i = 0; i < 8; i++) { const y = (0.832 - i * 0.021) * h, x = side * (0.074 + Math.sin(i / 7 * 2.4) * 0.012) * h / 1.7, f = Math.max(...[-0.015, 0, 0.015].map((d) => front(x + d, y) ?? -1)); if (f > -0.5) z = f + 0.014; pts.push(new THREE.Vector3(x, y, z)); }
  const curve = new THREE.CatmullRomCurve3(pts), N = 30, parts = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3();
  const lobe = (p, quat, sx, sy, sz, col) => { const b = new THREE.SphereGeometry(1, 14, 8); b.deleteAttribute('uv'); const n = b.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = 0.5 + 0.42 * Math.max(0, b.attributes.position.getZ(i)) + ((i % 15) % 2 ? 0 : -0.1); c.set(col).multiplyScalar(s); a.set([c.r, c.g, c.b], i * 3); } b.setAttribute('color', new THREE.BufferAttribute(a, 3)); b.applyMatrix4(m.compose(p, quat, e.set(sx, sy, sz))); parts.push(b); };
  const basis = new THREE.Matrix4(), tilt = new THREE.Quaternion(), frame = (t) => { curve.getTangentAt(t, T); T.negate(); X.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); Z.crossVectors(X, T).normalize(); return q.setFromRotationMatrix(basis.makeBasis(X, T, Z)); };
  for (let i = 0; i < N; i++) { const t = i / (N - 1), s = i % 2 ? 1 : -1, k = 1 - 0.35 * t, p = curve.getPointAt(t); frame(t); p.addScaledVector(X, s * 0.0098 * k); q.multiply(tilt.setFromAxisAngle(e.set(0, 0, 1), -s * 0.55)); lobe(p, q, 0.0165 * k, 0.027 * k, 0.0165 * k, i % 7 > 4 ? streak : color); }
  { const p = curve.getPointAt(1); frame(1); lobe(p.clone().addScaledVector(T, -0.012), q, 0.012, 0.007, 0.012, '#3a2c26'); lobe(p.addScaledVector(T, -0.04), q, 0.0145, 0.045, 0.011, streak); }
  const geo = mergeGeometries(parts), mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })); mesh.name = 'over-braid'; mesh.castShadow = true;
  geo.applyMatrix4(m.copy(bone.matrixWorld).invert()); bone.add(mesh);
  g.position.copy(at); g.rotation.copy(turn); if (up) up.add(g); g.updateMatrixWorld(true);
}
