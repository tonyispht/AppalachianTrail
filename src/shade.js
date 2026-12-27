// Sun shadows, a little at a time. The old way drew the whole shadow map again every 0.12 s, and each of those frames took about twice as long as the others.
// Here the shadow box stays where it is until you have moved a couple of metres. While it stays, one strip of the map is redrawn each frame, right in place, so leaves
// keep swaying at the old rate; every third frame it is the hiker's own patch, so his shadow keeps step with his feet. When the box has to move, a second map is
// filled strip by strip and then swapped in.
import * as THREE from 'three';
const FAR = 45, DRIFT = 2, HALF = 1.7;
export function makeShade(renderer, sun, world3d) {
  const shadow = sun.shadow, slim = new THREE.OrthographicCamera(), fr = new THREE.Frustum(), M = new THREE.Matrix4(), V = new THREE.Vector3(), own = shadow.getFrustum.bind(shadow);
  let front = null, back = null, re = null, k = 0, beat = 0, job = null, avg = 1 / 40;
  const mapOf = () => { const n = shadow.mapSize.x, t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.texture.name = 'shadow'; return { map: t, m: new THREE.Matrix4(), pose: null }; };
  const pose = (T, L) => { const rl = Math.hypot(L.z, L.x) || 1, r = [L.z / rl, 0, -L.x / rl], u = [L.y * r[2], L.z * r[0] - L.x * r[2], -L.y * r[0]], tex = 2 * shadow.camera.right / shadow.mapSize.x;      // snapped to whole texels, or shadow edges crawl
    const a = T.x * r[0] + T.z * r[2], b = T.x * u[0] + T.y * u[1] + T.z * u[2], da = Math.round(a / tex) * tex - a, db = Math.round(b / tex) * tex - b;
    return { T: new THREE.Vector3(T.x + r[0] * da + u[0] * db, T.y + u[1] * db, T.z + r[2] * da + u[2] * db), L: L.clone(), r, u }; };
  const flat = (p, x, y, z) => { const dx = x - p.T.x, dy = y - p.T.y, dz = z - p.T.z; return [dx * p.r[0] + dz * p.r[2], dx * p.u[0] + dy * p.u[1] + dz * p.u[2]]; };
  const strip = (i, n, e) => [-e + 2 * e * i / n, -e + 2 * e * (i + 1) / n, -e, e];
  // three.js draws the shadow map when its picture starts: put our own map, place and patch in for that moment
  const draw = renderer.shadowMap.render;
  const empty = new THREE.Scene();
  renderer.shadowMap.render = function (lights, scene, camera) {
    if (scene !== empty || !job) return draw.call(this, lights, scene, camera);
    const { to, box } = job, p = to.pose, e = shadow.camera.right, n = shadow.mapSize.x, S = sun.matrixWorld.clone(), T = sun.target.matrixWorld.clone(), R = to.map, px = (v) => Math.max(0, Math.min(n, Math.round((v + e) / (2 * e) * n)));
    sun.matrixWorld.makeTranslation(p.T.x + p.L.x * 70, p.T.y + p.L.y * 70, p.T.z + p.L.z * 70); sun.target.matrixWorld.makeTranslation(p.T.x, p.T.y, p.T.z);
    const x0 = px(box[0]), x1 = px(box[1]), y0 = px(box[2]), y1 = px(box[3]); R.scissorTest = true; R.scissor.set(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    shadow.map = R; shadow.getFrustum = () => { const c = shadow.camera; Object.assign(slim, { left: box[0], right: box[1], bottom: box[2], top: box[3], near: c.near, far: c.far }); slim.updateProjectionMatrix(); return fr.setFromProjectionMatrix(M.multiplyMatrices(slim.projectionMatrix, c.matrixWorldInverse)); };
    draw.call(this, [sun], world3d, camera);
    shadow.getFrustum = own; to.m.copy(shadow.matrix); sun.matrixWorld.copy(S); sun.target.matrixWorld.copy(T);
    if (re && to === back && re.k >= re.n) { [front, back] = [back, front]; re = null; }
    shadow.map = front.map; shadow.matrix.copy(front.m); job = null;
  };
  return {
    reset() { front?.map.dispose(); back?.map.dispose(); front = back = re = job = null; shadow.map = null; },
    // before anything else of the picture: going back and forth between the shadow map and the picture makes a phone copy the half-finished picture out and in again
    draw(camera) { if (!job) return; renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = true; renderer.render(empty, camera); renderer.shadowMap.needsUpdate = false; },
    get job() { return job; }, info: () => ({ box: front?.pose.T.toArray(), moving: !!re, n: re?.n }),
    // T = middle of the box wanted now, L = towards the sun or moon, him = middle of the hiker, or null
    tick(dt, T, L, him, now) {
      if (job && front?.pose) { if (re && job.to === back) { renderer.shadowMap.needsUpdate = true; return; } if (job.whole) now = true; }      // the last one was never drawn (a skipped picture): it is still owed
      if (!front) { front = mapOf(); back = mapOf(); }
      avg += (Math.min(dt, 0.1) - avg) * 0.05; const e = shadow.camera.right, whole = [-e, e, -e, e], gap = front.pose ? Math.hypot(...flat(front.pose, T.x, T.y, T.z)) : 1e9;
      if (now || gap > FAR) { re = null; front.pose = pose(T, L); job = { to: front, box: whole, whole: true }; }
      else {
        if (!re && (gap > DRIFT || front.pose.L.dot(L) < 0.999998)) { re = { k: 0, n: Math.max(2, Math.min(6, Math.round(0.1 / avg))) }; back.pose = pose(T, L); }
        if (re) job = { to: back, box: strip(re.k++, re.n, e) };
        else {
          const n = Math.max(2, Math.min(6, Math.round(0.17 / avg * (him ? 0.67 : 1)))); beat = (beat + 1) % 3;
          if (him && !beat) { const [a, b] = flat(front.pose, him.x, him.y, him.z); job = Math.max(Math.abs(a), Math.abs(b)) < e - HALF ? { to: front, box: [a - HALF, a + HALF, b - HALF, b + HALF] } : null; }
          if (!job) { k = (k + 1) % n; job = { to: front, box: strip(k, n, e) }; }
        }
      }
      sun.target.position.copy(front.pose.T); sun.position.copy(front.pose.T).addScaledVector(L, 70); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
    }
  };
}
