// Lean-tos and huts, built at the real trail mileage, with sign, fire ring and table.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { groundH, pads } from './world.js';
import { rng } from './util.js';

export const isHut = (n) => /(Hut|Lodge|Cabin|Center|Hostel|Byrds Nest|Gray Knob|Crag Camp|The Place|State Park)/i.test(n);

function box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) * 0.5, uv.getY(i) * Math.max(h, 0.3) * 0.6);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
  return m;
}
function logM(mat, len, r, x, y, z, rz = 0, ry = 0, rx = 0) {
  const g = new THREE.CylinderGeometry(r, r, len, 9), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
  return m;
}
function sign(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#4b321d'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(20,10,0,${Math.random() * 0.25})`; g.fillRect(Math.random() * 512, Math.random() * 256, 40 + Math.random() * 120, 2); }
  g.strokeStyle = '#2a1a0c'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 244);
  g.textAlign = 'center'; g.fillStyle = '#f0e2bd';
  lines.forEach(([text, size, y]) => {
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(text).width > 470 && size > 20) g.font = `bold ${--size}px Georgia, serif`;
    g.fillText(text, 256, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildShelter(scene, W, sh) {
  const M = W.M, s = sh.m * D.MI, sc = Math.min(Math.max(s, 6), D.TOTAL_M - 6);
  const p = D.pathPos(sc, {}), a = D.pathPos(sc - 5, {}), b = D.pathPos(sc + 5, {});
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / L, fz = (b.z - a.z) / L;
  // put it on the flatter side of the trail
  const flat = (side) => { const x = p.x - fz * side * 12, z = p.z + fx * side * 12; return Math.abs(D.demNear(D.latOf(z), D.lonOf(x)) - p.y); };
  const side = flat(1) <= flat(-1) ? 1 : -1;
  const off = sh.off ? 15 : 9.5, nx = -fz * side, nz = fx * side;
  const cx = p.x + nx * off, cz = p.z + nz * off, y = p.y + 0.05;
  pads.push({ x: cx, z: cz, y, r: 6 });
  W.reset();

  const G = new THREE.Group(); G.position.set(cx, y, cz);
  G.rotation.y = Math.atan2(-nx, -nz);             // local +z faces the trail
  const R = rng(Math.round(sh.m * 10) + 5), hut = isHut(sh.n);
  const plank = M.plank, wood = M.bark, stone = M.rock;
  const W2 = hut ? 7 : 5, Dp = hut ? 5 : 3.2, H = 2.5;
  // foundation stones and floor
  for (const x of [-W2 / 2 + 0.3, 0, W2 / 2 - 0.3]) for (const z of [-Dp / 2 + 0.3, Dp / 2 - 0.3]) G.add(box(stone, 0.55, 0.7, 0.55, x, 0.05, z, 0, R()));
  G.add(box(plank, W2, 0.12, Dp, 0, 0.48, 0));
  // log walls
  const rows = 8;
  for (let i = 0; i < rows; i++) {
    const yy = 0.66 + i * 0.25;
    G.add(logM(wood, W2 + 0.3, 0.13, 0, yy, -Dp / 2, Math.PI / 2));
    for (const sx of [-1, 1]) G.add(logM(wood, Dp + 0.3, 0.13, sx * W2 / 2, yy + 0.12, 0, 0, 0, Math.PI / 2));
    if (hut) {                                       // front wall with door and two windows
      const gap = i < 7;
      for (const [x0, x1] of gap ? [[-W2 / 2, -2.4], [-1.3, -0.55], [0.55, 1.3], [2.4, W2 / 2]] : [[-W2 / 2, W2 / 2]]) G.add(logM(wood, x1 - x0, 0.13, (x0 + x1) / 2, yy, Dp / 2, Math.PI / 2));
      if (i < 3 || i > 5) for (const x of [-1.85, 1.85]) G.add(logM(wood, 1.1, 0.13, x, yy, Dp / 2, Math.PI / 2));
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.add(logM(wood, H + 0.3, 0.16, sx * W2 / 2, 0.48 + H / 2, sz * Dp / 2));
  const glow = new THREE.MeshStandardMaterial({ color: 0x20150a, emissive: 0xffb050, emissiveIntensity: 0.0, roughness: 0.4 });
  if (hut) for (const x of [-1.85, 1.85]) { const win = box(atmo(glow.clone(), 'win'), 1.1, 0.75, 0.05, x, 1.65, Dp / 2 - 0.02); G.add(win); (G.userData.windows ||= []).push(win.material); }
  // shed roof with a front overhang, or a gable for huts
  const roofMat = atmo(new THREE.MeshStandardMaterial({ map: M.plank.map, normalMap: M.plank.normalMap, color: [0x6b7d5a, 0x8a5640, 0x6e6a62][Math.floor(R() * 3)], roughness: 0.8, vertexColors: true }), 'roof' + 0);
  if (hut) {
    for (const sz of [-1, 1]) G.add(box(roofMat, W2 + 0.8, 0.12, Dp * 0.72, 0, H + 1.15, sz * Dp * 0.3, sz * 0.55));
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) G.add(box(plank, 0.1, 0.24, Dp * (1 - i * 0.26), sx * W2 / 2, H + 0.6 + i * 0.24, 0));
    G.add(box(stone, 0.7, 1.6, 0.7, W2 / 2 - 0.9, H + 1.3, -0.8));
  } else {
    const run = Dp + 2.0;
    G.add(box(roofMat, W2 + 0.8, 0.12, run, 0, H + 0.72, 0.45, -0.13));
    for (let x = -W2 / 2; x <= W2 / 2 + 0.01; x += W2 / 4) G.add(logM(wood, run, 0.08, x, H + 0.58, 0.45, 0, 0, Math.PI / 2 - 0.13));
    for (const sx of [-1, 1]) { G.add(logM(wood, H + 0.6, 0.11, sx * W2 / 2, 0.48 + H / 2 + 0.2, Dp / 2 + 1.0)); }
    G.add(logM(wood, W2 + 0.4, 0.12, 0, H + 0.75, Dp / 2 + 1.0, Math.PI / 2));
    // bunk platform with sleeping bags
    G.add(box(plank, W2 - 0.3, 0.08, 1.9, 0, 0.82, -Dp / 2 + 1.05));
    const bag = (c, x) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.25, 4, 10), atmo(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }), 'bag' + c)); m.rotation.x = Math.PI / 2; m.scale.z = 0.55; m.position.set(x, 1.02, -Dp / 2 + 1.05); m.castShadow = true; G.add(m); };
    bag(0x2f6f8f, -1.4); if (R() < 0.6) bag(0xa8502c, 0.9);
  }
  // picnic table
  const tx = -W2 / 2 - 1.7, tz = 2.4;
  G.add(box(plank, 1.9, 0.09, 0.95, tx, 0.78, tz));
  for (const dz of [-0.75, 0.75]) G.add(box(plank, 1.9, 0.08, 0.3, tx, 0.46, tz + dz));
  for (const dx of [-0.7, 0.7]) G.add(box(plank, 0.1, 0.78, 1.6, tx + dx, 0.39, tz));
  // privy
  G.add(box(plank, 1.2, 2.2, 1.2, W2 / 2 + 1.6, 1.0, -2.6, 0, 0.3));
  G.add(box(roofMat, 1.5, 0.1, 1.5, W2 / 2 + 1.6, 2.18, -2.6, -0.15, 0.3));
  // fire ring
  const fire = new THREE.Group(); fire.position.set(0.3, 0.05, Dp / 2 + 2.6); G.add(fire);
  for (let i = 0; i < 11; i++) fire.add(box(stone, 0.24, 0.2, 0.2, Math.cos(i / 11 * 6.283) * 0.55, 0.08, Math.sin(i / 11 * 6.283) * 0.55, 0, i + R()));
  for (let i = 0; i < 4; i++) fire.add(logM(wood, 0.75, 0.06, 0, 0.13, 0, Math.PI / 2 - 0.25, i * 0.8));
  const flames = new THREE.Group(); fire.add(flames);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.dot, color: i < 3 ? 0xffe08a : i < 6 ? 0xff8a20 : 0xe03c08, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    m.userData = { p: R() * 7, i }; flames.add(m);
  }
  const light = new THREE.PointLight(0xff8a30, 0, 14, 1.6); light.position.set(0, 0.8, 0); fire.add(light);
  flames.visible = false;
  scene.add(G);

  // trailside sign, facing the hiker
  const sp = D.pathPos(Math.max(2, sc - 7), {});
  const post = new THREE.Group();
  const sx = sp.x + nx * 1.7, sz = sp.z + nz * 1.7;
  post.position.set(sx, groundH(sx, sz), sz);
  post.rotation.y = Math.atan2(-fx, -fz) - side * 0.35;
  post.add(logM(wood, 1.7, 0.08, 0, 0.7, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), atmo(new THREE.MeshStandardMaterial({ map: sign([[sh.n, 46, 86], [`Mile ${sh.m.toFixed(1)}  ·  ${sh.e.toLocaleString()} ft`, 34, 150], [sh.off ? 'side trail →' : 'Appalachian Trail', 30, 206]]), roughness: 0.8 }), 'sign'));
  face.position.set(0, 1.45, 0.1); post.add(face);
  post.add(box(wood, 1.3, 0.66, 0.06, 0, 1.45, 0.06));
  scene.add(post);

  const world = (x, yy, z) => G.localToWorld(new THREE.Vector3(x, yy, z));
  G.updateMatrixWorld(true);
  return {
    data: sh, s: sc, G, post, fire, flames, light, hut,
    views: {
      arrive: { at: world(0, 1.4, 0) },
      sleep: { eye: world(-0.9, hut ? 1.75 : 1.75, hut ? Dp / 2 + 1.3 : -0.55), at: world(0.6, 0.6, Dp / 2 + 3.2) },
      eat: { eye: world(tx + 0.2, 1.5, tz + 1.15), at: world(0.4, 0.9, 0.4) }
    },
    tick(t, night) {
      if (this.lit) {
        flames.visible = true;
        for (const m of flames.children) {
          const { p, i } = m.userData, k = (t * (1.1 + (i % 3) * 0.35) + p) % 1;
          m.position.set(Math.sin(p * 5 + t * 3) * 0.13 * (1 - k), 0.18 + k * (0.45 + (i % 3) * 0.1), Math.cos(p * 3 + t * 2.3) * 0.13 * (1 - k));
          m.scale.set(0.34 * (1 - k * 0.75), 0.55 * (1 - k * 0.6), 1);
          m.material.opacity = 0.75 * (1 - k);
        }
        light.intensity = 9 + Math.sin(t * 11) * 1.2 + Math.sin(t * 23) * 0.8;
      } else { flames.visible = false; light.intensity = 0; }
      for (const m of G.userData.windows || []) m.emissiveIntensity = night * 1.6;
    },
    dispose(sc_) {
      scene.remove(G, post);
      G.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      const i = pads.findIndex((q) => q.x === cx && q.z === cz); if (i >= 0) pads.splice(i, 1);
    }
  };
}
