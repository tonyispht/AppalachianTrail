// Creeks across the trail: a bed sunk into the ground, flowing water with foam and glints, stepping stones and boulders.
// Streams near a named waterfall run as white cascades with spray. Built when you are about 230 m away, removed after you pass.
import * as THREE from 'three';
import { ATM, SKY_GLSL, atmo } from './sky.js';
import { pads } from './world.js';
import { rng, clamp, smooth } from './util.js';

const WATER_FRAG = `${SKY_GLSL}
varying vec2 vUv; varying vec3 vW; uniform float uFlow, uFoam;
void main(){
  float across = vUv.x, edge = min(across, 1.0-across)*2.0;
  float t = uTime*uFlow, v = vUv.y;
  float n1 = cs_n(vec2(across*7.0, v*1.1 - t));
  float n2 = cs_n(vec2(across*15.0+3.0, v*2.4 - t*1.9));
  float n3 = cs_n(vec2(across*30.0+9.0, v*4.8 - t*3.1));
  vec2 g = vec2(cs_n(vec2(across*7.0+0.15, v*1.1 - t)) - n1, cs_n(vec2(across*7.0, v*1.1+0.15 - t)) - n1)*2.2 + vec2(n2-0.5, n3-0.5)*(0.35+uFoam*0.6);
  vec3 N = normalize(vec3(g.x, 1.0, g.y));
  vec3 V = normalize(cameraPosition - vW);
  float F = 0.04 + 0.96*pow(1.0 - max(dot(N,V), 0.0), 5.0);
  vec3 R = reflect(-V, N);
  float lightK = (0.3 + 0.7*(1.0-uNight))*(1.0 - 0.45*uRain);
  vec3 body = mix(vec3(0.16,0.2,0.16), vec3(0.05,0.085,0.075), smoothstep(0.0,0.6,edge))*lightK;
  vec3 col = mix(body, skyBase(vec3(R.x, abs(R.y)+0.02, R.z))*0.75, clamp(F*0.8 + 0.05, 0.0, 0.5));
  col += uSunCol*pow(max(dot(R, uSunDir), 0.0), 160.0)*5.0*(1.0-uNight);
  float ridge = smoothstep(0.72, 0.97, n2*0.55 + n1*0.5 + n3*0.2) * (0.08 + uFoam*0.9);
  float foam = clamp(ridge + (1.0 - smoothstep(0.0, 0.18, edge))*(0.12 + 0.45*uFoam), 0.0, 1.0);
  col = mix(col, vec3(0.8,0.84,0.86)*(0.25 + 0.6*(1.0-uNight)*(1.0-0.3*uRain)), foam*0.8);
  col = atmosphere(col, vW, cameraPosition);
  gl_FragColor = vec4(col, mix(0.86, 0.97, foam) * (0.45 + 0.55*smoothstep(0.0, 0.16, edge)));
}`;
const WATER_VERT = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }';

let rockGeo, rockMat, mistMat;
function sharedRock() {
  if (rockGeo) return;
  rockGeo = new THREE.IcosahedronGeometry(1, 1);
  const p = rockGeo.attributes.position, R = rng(77);
  for (let i = 0; i < p.count; i++) { const k = 0.8 + R() * 0.38; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  rockGeo.computeVertexNormals();
  rockMat = atmo(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), 'creekrock');
}

export function makeCreeks({ scene, D, groundH, world, getS, getDir, points, falls, dotTex }) {
  const live = new Map(), L = 44, N = 36;
  const cascade = (e) => /falls|cascade/i.test(e.name || '') || falls.some(([m]) => Math.abs(m - e.m) < 0.7);
  sharedRock();

  function build(e) {
    const R = rng(Math.floor(e.m * 100) + 5), P0 = D.pathPos(e.s, {}), a = D.pathPos(Math.max(0, e.s - 3), {}), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 3), {});
    const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl;
    for (const q of pads) if (!q.shape && !q.carve && !q.clear && Math.hypot(q.x - P0.x, q.z - P0.z) < q.r + 26) return null;   // shelters and roads keep their ground
    // the stream runs down the fall line where there is one, otherwise straight across the trail
    const gx = groundH(P0.x + 6, P0.z) - groundH(P0.x - 6, P0.z), gz = groundH(P0.x, P0.z + 6) - groundH(P0.x, P0.z - 6), gl = Math.hypot(gx, gz);
    let fx = tz, fz = -tx;
    if (R() < 0.5) { fx = -fx; fz = -fz; }
    if (gl > 0.5) {
      const dx = -gx / gl, dz = -gz / gl;
      if (Math.abs(dx * tx + dz * tz) < 0.7) { fx = dx; fz = dz; } else { const s = (-tz * -gx + tx * -gz) >= 0 ? 1 : -1; fx = -tz * s; fz = tx * s; }
    }
    const nx = -fz, nz = fx, cas = cascade(e), A = 1.8 + R() * 2, ph = R() * 6.28, baseW = (cas ? 1.5 : 0.95) + R() * 0.9;
    const cx = [], cz = [], g = [], hw = [], wy = [];
    for (let i = 0; i <= N; i++) {
      const u = -L / 2 + (L * i) / N, m = A * (Math.sin(0.17 * u + ph) - Math.sin(ph));
      cx.push(P0.x + fx * u + nx * m); cz.push(P0.z + fz * u + nz * m);
      g.push(groundH(cx[i], cz[i])); hw.push(baseW * (1 + 0.28 * Math.sin(i * 0.7 + ph)));
    }
    let drop = 0;
    for (let i = 0; i <= N; i++) {
      const target = g[i] - 0.22;
      wy.push(i === 0 ? target : Math.min(target, wy[i - 1] - 0.006));
      if (i) drop += Math.max(0, g[i - 1] - g[i]);
    }
    const slope = clamp(drop / L, 0, 0.5), flow = clamp(0.9 + slope * 5, 0.9, 3.6) * (cas ? 1.5 : 1), foamK = clamp(slope * 3.5 + (cas ? 0.55 : 0.05), 0.05, 1);
    const minX = Math.min(...cx) - 6, maxX = Math.max(...cx) + 6, minZ = Math.min(...cz) - 6, maxZ = Math.max(...cz) + 6;
    const pad = {
      x: P0.x, z: P0.z, r: 0, shape(x, z, h) {
        if (x < minX || x > maxX || z < minZ || z > maxZ) return h;
        let best = 1e9, bw = 0, bh = 1;
        for (let i = 0; i < N; i++) {
          const ax = cx[i], az = cz[i], bx = cx[i + 1] - ax, bz = cz[i + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1);
          const d2 = (x - ax - bx * t) ** 2 + (z - az - bz * t) ** 2;
          if (d2 < best) { best = d2; bw = wy[i] + (wy[i + 1] - wy[i]) * t; bh = hw[i] + (hw[i + 1] - hw[i]) * t; }
        }
        const d = Math.sqrt(best);
        if (d > bh + 1.9) return h;
        const bed = d < bh ? bw - 0.26 * (1 - smooth(0, bh, d)) : bw + 0.1 * smooth(bh, bh + 1.9, d);
        return h + (bed - h) * (1 - smooth(bh * 0.85, bh + 1.9, d));
      }
    };
    pads.push(pad);
    const added = [pad];
    for (let i = 0; i <= N; i += 3) { const q = { x: cx[i], z: cz[i], y: wy[i], r: hw[i] + 0.7, clear: true }; pads.push(q); added.push(q); }
    world.reset();
    const PP = D.pathPos(getS(), {}); world.update(PP.x, PP.z, getS(), 1); world.update(PP.x, PP.z, getS(), 25); world.compose(PP.x, PP.z);

    // the water: a ribbon whose uv runs across (0..1) and along the flow
    const pos = [], uv = [], idx = []; let run = 0;
    for (let i = 0; i <= N; i++) {
      const j0 = Math.max(0, i - 1), j1 = Math.min(N, i + 1);
      let ux = cx[j1] - cx[j0], uz = cz[j1] - cz[j0]; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      if (i) run += Math.hypot(cx[i] - cx[i - 1], cz[i] - cz[i - 1]);
      for (const side of [-1, 1]) { pos.push(cx[i] - uz * hw[i] * 1.12 * side, wy[i], cz[i] + ux * hw[i] * 1.12 * side); uv.push(side < 0 ? 0 : 1, run * 0.35); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...ATM, uFlow: { value: flow }, uFoam: { value: foamK } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 4; mesh.frustumCulled = false; scene.add(mesh);

    // boulders in and beside the water, and stepping stones where the trail crosses
    const stones = [], cols = [0x5f5d58, 0x55554f, 0x6a665c, 0x4b5a42, 0x5c5b56];
    for (let i = 0; i < 18; i++) {
      const k = Math.floor(R() * (N + 1)), side = (R() - 0.5) * 2.4 * hw[k];
      const jx = cx[Math.min(N, k + 1)] - cx[Math.max(0, k - 1)], jz = cz[Math.min(N, k + 1)] - cz[Math.max(0, k - 1)], jl = Math.hypot(jx, jz) || 1;
      const rx = cx[k] - jz / jl * side, rz = cz[k] + jx / jl * side, s = 0.12 + R() * R() * 0.5;
      stones.push({ x: rx, y: Math.max(groundH(rx, rz), wy[k] - 0.05) + s * 0.1, z: rz, s, c: cols[Math.floor(R() * cols.length)], ry: R() * 6.28 });
    }
    let bestI = 0, bd = 1e9;
    for (let i = 0; i <= N; i++) { const d = Math.hypot(cx[i] - P0.x, cz[i] - P0.z); if (d < bd) { bd = d; bestI = i; } }
    for (let k = -3; k <= 3; k++) {
      const x = P0.x + tx * k * 0.85, z = P0.z + tz * k * 0.85;
      const dd = Math.hypot(x - cx[bestI], z - cz[bestI]);
      if (dd < hw[bestI] * 1.2) stones.push({ x, y: wy[bestI] + 0.03, z, s: 0.3 + R() * 0.08, c: 0x66655f, ry: R() * 6.28, flat: true });
    }
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, stones.length); rocks.castShadow = rocks.receiveShadow = true; rocks.frustumCulled = false;
    const o = new THREE.Object3D(), col = new THREE.Color();
    stones.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.ry, 0); o.scale.set(s.s * (s.flat ? 1.1 : 1), s.s * (s.flat ? 0.28 : 0.8), s.s); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); rocks.setColorAt(i, col.set(s.c)); });
    scene.add(rocks);

    // spray over a cascade
    const mist = [];
    if (cas) for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex || null, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); sp.userData = { i: Math.floor(R() * N), a: R(), s: 1.8 + R() * 1.6 }; scene.add(sp); mist.push(sp);
    }
    return { mesh, rocks, added, mist, cx, cz, wy, hw, cas, P0, mat };
  }
  function drop(o) {
    scene.remove(o.mesh, o.rocks); o.mesh.geometry.dispose(); o.mat.dispose(); o.rocks.dispose();
    for (const s of o.mist) { scene.remove(s); s.material.dispose(); }
    for (const q of o.added) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
  }
  function reset() { for (const o of live.values()) if (o) drop(o); live.clear(); }

  return {
    reset,
    // how close the nearest live creek is (0 far .. 1 at the water) and whether it is a cascade
    nearest(x, z) {
      let best = 1e9, cas = false;
      for (const o of live.values()) if (o) for (let i = 0; i <= N; i += 2) { const d = Math.hypot(o.cx[i] - x, o.cz[i] - z); if (d < best) { best = d; cas = o.cas; } }
      return { level: clamp(1 - (best - 1.5) / 32, 0, 1) ** 1.5 * (cas ? 1.6 : 1), dist: best, cas };
    },
    tick(dt, t, frozen) {
      const s = getS(), d = getDir();
      for (const e of points) {
        const ahead = (e.s - s) * d, o = live.get(e);
        if (o === undefined && ahead < 230 && ahead > -40 && !frozen) live.set(e, build(e));
        else if (o !== undefined && (ahead > 330 || ahead < -90)) { if (o) drop(o); live.delete(e); }
      }
      for (const o of live.values()) {
        if (!o) continue;
        for (const m of o.mist) {
          const u = m.userData; u.a += dt * 0.22; if (u.a > 1) { u.a = 0; u.i = Math.floor(Math.random() * N); }
          m.position.set(o.cx[u.i] + Math.sin(t + u.i) * 0.5, o.wy[u.i] + 0.3 + u.a * 2.2, o.cz[u.i]);
          m.scale.setScalar(u.s * (0.6 + u.a)); m.material.opacity = Math.sin(u.a * Math.PI) * 0.2 * (1 - ATM.uNight.value * 0.7);
        }
      }
    }
  };
}
