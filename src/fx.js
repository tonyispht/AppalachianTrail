// Small living details: falling leaves and petals, butterflies, birds crossing, canopy drips, breath in the cold,
// footprints, lightning and rainbows. Everything is cheap (a few instanced quads and sprites).
import { makeBolt } from './bolt.js';
import * as THREE from 'three';
import { ATM } from './sky.js';
import { clamp, lerp, noise2, rng } from './util.js';

const _o = new THREE.Object3D(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _c = new THREE.Color();
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

// a flock of two-winged flyers drawn as flapping quads
function flyers(scene, max, wing, flapRate) {
  const g = new THREE.PlaneGeometry(wing[0], wing[1]); g.translate(wing[0] / 2, 0, 0); g.rotateX(-Math.PI / 2);   // hinged on the body line, lying flat
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false });
  const im = new THREE.InstancedMesh(g, m, max * 2); im.frustumCulled = false; im.count = 0; im.visible = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < max * 2; i++) im.setColorAt(i, _c.set(0xffffff));
  scene.add(im);
  const items = [];
  return {
    im, items, mat: m,
    write(night) {
      im.count = items.length * 2; im.visible = items.length > 0;
      for (let i = 0; i < items.length; i++) {
        const b = items[i], flap = Math.sin(b.ph) * 0.95 + 0.2;
        for (let s = 0; s < 2; s++) {
          _q.setFromAxisAngle(Y, b.yaw); _q2.setFromAxisAngle(Z, (s ? -1 : 1) * flap); _q.multiply(_q2);
          _o.position.copy(b.p); _o.quaternion.copy(_q); _o.scale.set(s ? -b.sz : b.sz, b.sz, b.sz); _o.updateMatrix();
          im.setMatrixAt(i * 2 + s, _o.matrix); im.setColorAt(i * 2 + s, b.col);
        }
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      m.color.setScalar(0.42 * (1 - night * 0.85));
    }
  };
}

export function makeFx({ scene, camera, groundH, audio, dotTex }) {
  /* ---------- falling leaves and blossom petals ---------- */
  const LEAVES = 160;
  const lg = new THREE.CircleGeometry(0.034, 7).scale(1.25, 0.8, 1), lm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(lg, lm, LEAVES); leaves.frustumCulled = false; leaves.count = 0; leaves.visible = false;
  const ld = Array.from({ length: LEAVES }, (_, i) => ({ x: Math.random() * 20 - 10, y: Math.random() * 12 - 3, z: Math.random() * 20 - 10, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 0.8, hue: Math.random() }));
  scene.add(leaves);
  const AUTUMN = [0xd2491b, 0xe08a1c, 0xd9b52a, 0xa8421a, 0x8d5a24], PETAL = [0xffffff, 0xfbe3ee, 0xf6c7da, 0xfff5d6];

  /* ---------- butterflies and birds ---------- */
  const fly = flyers(scene, 8, [0.055, 0.045], 12);
  const birds = flyers(scene, 5, [0.3, 0.1], 7);
  birds.mat.opacity = 1; birds.mat.depthWrite = true;
  let birdNext = 20, flockCount = 0;
  const FLY_COLS = [0xe8892b, 0xf0d34a, 0x6aa7e8, 0xf4f1e6, 0xd96a2b];

  /* ---------- drips off the canopy after rain ---------- */
  const DR = 40, dpos = new Float32Array(DR * 3), dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dm = new THREE.PointsMaterial({ size: 0.05, color: 0xd4e6f5, transparent: true, opacity: 0.8, depthWrite: false, map: dotTex || null });
  const drips = new THREE.Points(dgeo, dm); drips.frustumCulled = false; drips.visible = false; scene.add(drips);
  const dd = Array.from({ length: DR }, () => ({ x: 0, y: -99, z: 0, v: 0 }));
  let dripT = 0;

  /* ---------- breath in the cold ---------- */
  const puffs = [];
  const pm = () => new THREE.SpriteMaterial({ map: dotTex || null, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(pm()); s.visible = false; s.userData = { a: 0 }; scene.add(s); puffs.push(s); }
  let breathT = 2;

  /* ---------- footprints ---------- */
  const PR = 96;
  // a hiking boot's sole, drawn once: outline, lugs, arch and heel pressed dark into the ground, with a soft rim of pushed-up dirt on one side
  const sole = (() => {
    const W = 96, HH = 224, c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d');
    const shape = (o = 0) => { g.beginPath(); g.moveTo(50, 12 - o); g.bezierCurveTo(74 + o, 12 - o, 85 + o, 40, 83 + o, 70); g.bezierCurveTo(82 + o, 96, 72 + o, 112, 70 + o, 138); g.bezierCurveTo(70 + o, 156, 76 + o, 168, 74 + o, 188); g.bezierCurveTo(72 + o, 206 + o, 60, 212 + o, 48, 212 + o); g.bezierCurveTo(34, 212 + o, 24 - o, 205 + o, 23 - o, 186); g.bezierCurveTo(22 - o, 166, 30 - o, 152, 28 - o, 132); g.bezierCurveTo(26 - o, 110, 15 - o, 92, 14 - o, 64); g.bezierCurveTo(13 - o, 34, 28 - o, 12 - o, 50, 12 - o); g.closePath(); };
    g.save(); g.filter = 'blur(4px)'; g.translate(5, 5); shape(4); g.fillStyle = 'rgba(255,240,214,.34)'; g.fill(); g.restore();             // the rim
    g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(1.5px)'; shape(0); g.fillStyle = '#000'; g.fill(); g.filter = 'none'; g.globalCompositeOperation = 'source-over';
    g.save(); g.filter = 'blur(2.2px)'; shape(0); g.fillStyle = 'rgba(40,30,22,.42)'; g.fill(); g.filter = 'none'; shape(-2); g.clip();
    g.filter = 'blur(.9px)'; g.strokeStyle = g.fillStyle = 'rgba(16,11,7,.78)'; g.lineWidth = 6.5; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 6; i++) { const y = 28 + i * 17; g.beginPath(); g.moveTo(25, y + 7); g.lineTo(41, y - 3); g.lineTo(49, y + 5); g.lineTo(58, y - 3); g.lineTo(75, y + 7); g.stroke(); }      // chevrons under the ball of the foot
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(33, 162 + i * 13); g.lineTo(43, 162 + i * 13); g.moveTo(55, 162 + i * 13); g.lineTo(66, 162 + i * 13); g.stroke(); }                          // heel blocks
    g.lineWidth = 5; shape(-3); g.strokeStyle = 'rgba(16,11,7,.5)'; g.stroke(); g.restore();
    const r = rng(5), im = g.getImageData(0, 0, W, HH); for (let i = 3; i < im.data.length; i += 4) if (im.data[i]) im.data[i] *= 0.66 + r() * 0.42;                                       // crumbs: no print is perfect
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const fg = new THREE.PlaneGeometry(0.135, 0.315); fg.rotateX(-Math.PI / 2); const fade = new THREE.InstancedBufferAttribute(new Float32Array(PR).fill(1), 1); fg.setAttribute('aFade', fade);
  const fm = new THREE.MeshBasicMaterial({ map: sole, side: THREE.DoubleSide, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  fm.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aFade; varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade = aFade;'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vFade;'); };      // old prints soften away
  const prints = new THREE.InstancedMesh(fg, fm, PR); prints.frustumCulled = false; prints.count = 0;
  prints.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < PR; i++) prints.setColorAt(i, _c.set(0xffffff));
  scene.add(prints);
  let pIdx = 0, pCount = 0, lastS = null, foot = 0, fpx = 1e9, fpz = 1e9;
  const nrm = new THREE.Vector3();

  /* ---------- lightning and rainbows ---------- */
  let strikeT = 12, flashSeq = [], flashT = 0, rainPrev = 0, rbT = 0, thunderAt = [];

  const bolt = makeBolt({ scene, camera, groundH }); let near = 1;
  function strike(yaw, dist) {
    const d = bolt.strike(yaw, dist); near = Math.max(0.35, 1.25 - d / 3200); flashSeq = [1, 0.12, 0.8, 0.3, 0.6, 0.15, 0.35, 0.1]; flashT = 0;
    thunderAt.push({ t: d / 343 });      // light first, then the sound of it
  }

  function clear() { pCount = 0; pIdx = 0; lastS = null; prints.count = 0; fly.items.length = 0; birds.items.length = 0; }

  function update(dt, t, c) {
    const { rainA, storms = true, night, wet, tempF, fog, season, walking, speed, headPos, headDir, third, S, heading, sunUp, open, bio, hasWater } = c;
    const wd = ATM.uWindDir.value, windA = ATM.uWind.value, cam = camera.position;

    // leaves and petals
    const autumn = clamp(season.autumn * 1.2, 0, 1), bloom = season.bloom > 0.4 && !season.snow ? clamp((season.bloom - 0.4) * 1.6, 0, 1) : 0;
    const gustLeaf = windA > 0.55 ? (windA - 0.55) * 1.2 : 0;
    const nLeaf = Math.floor(LEAVES * clamp(Math.max(autumn * 0.9, bloom * 0.55, gustLeaf * 0.3), 0, 1)) * (rainA > 0.6 ? 0.4 : 1) | 0;
    leaves.count = nLeaf; leaves.visible = nLeaf > 0 && !season.snow;
    if (leaves.visible) {
      const pal = bloom > autumn ? PETAL : AUTUMN, k = bloom > autumn ? 0.75 : 1;
      for (let i = 0; i < nLeaf; i++) {
        const d = ld[i];
        const drift = 0.35 + windA * 1.6;
        d.x += (wd.x * drift + Math.sin(t * 0.9 + d.ph) * 0.5) * dt; d.z += (wd.y * drift + Math.cos(t * 0.7 + d.ph) * 0.5) * dt; d.y -= d.sp * dt * (0.55 + 0.4 * Math.sin(t * 1.3 + d.ph));
        if (d.y < -3.2) { d.y += 12; }
        const x = cam.x + ((d.x - cam.x + 10) % 20 + 20) % 20 - 10, z = cam.z + ((d.z - cam.z + 10) % 20 + 20) % 20 - 10, y = cam.y + d.y;
        d.x = x; d.z = z;
        _o.position.set(x, y, z); _o.rotation.set(t * 1.5 * d.sp + d.ph, t * 1.1 + d.ph * 2, t * 0.8); _o.scale.setScalar(k); _o.updateMatrix();
        leaves.setMatrixAt(i, _o.matrix); leaves.setColorAt(i, _c.set(pal[Math.floor(d.hue * pal.length) % pal.length]));
      }
      leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      lm.color.setScalar(0.34 * (1 - night * 0.9));
    }

    // butterflies: warm, dry daylight only
    const warm = clamp((tempF - 55) / 12, 0, 1) * (1 - night * 2 > 0 ? 1 : 0) * (1 - rainA * 3 > 0 ? 1 : 0) * (1 - fog) * (1 - season.snow) * (1 - season.bare * 0.9);
    const want = Math.round(8 * warm * (bio === 'sprucefir' || bio === 'snow' ? 0.3 : 1)), pg = Math.PI * 2;
    while (fly.items.length < want && Math.random() < dt * 0.8) {
      const a = heading + (Math.random() - 0.5) * 2.2, r = 4 + Math.random() * 10;
      const x = cam.x - Math.sin(a) * r, z = cam.z - Math.cos(a) * r;
      fly.items.push({ p: new THREE.Vector3(x, groundH(x, z) + 0.5 + Math.random() * 1.4, z), yaw: Math.random() * pg, ph: Math.random() * pg, turn: 0, sp: 0.5 + Math.random() * 0.7, sz: 0.8 + Math.random() * 0.5, col: new THREE.Color(FLY_COLS[Math.floor(Math.random() * FLY_COLS.length)]), h: 0.5 + Math.random() * 1.6 });
    }
    for (let i = fly.items.length - 1; i >= 0; i--) {
      const b = fly.items[i];
      b.ph += dt * (13 + Math.sin(t * 2 + i) * 4); b.turn += (Math.random() - 0.5) * dt * 14; b.turn *= 1 - Math.min(1, dt * 2);
      b.yaw += b.turn * dt; const sp = b.sp * (0.6 + 0.6 * Math.abs(Math.sin(t * 1.7 + i)));
      b.p.x += Math.sin(b.yaw) * sp * dt + wd.x * windA * 0.4 * dt; b.p.z += Math.cos(b.yaw) * sp * dt + wd.y * windA * 0.4 * dt;
      const gy = groundH(b.p.x, b.p.z) + b.h + Math.sin(t * 1.3 + i * 2) * 0.35; b.p.y += (gy - b.p.y) * Math.min(1, dt * 1.5);
      if (Math.hypot(b.p.x - cam.x, b.p.z - cam.z) > 22 || (i >= want && Math.random() < dt)) fly.items.splice(i, 1);
    }
    fly.write(night);

    // a few birds cross the sky in daylight
    birdNext -= dt;
    if (birdNext <= 0) {
      birdNext = 25 + Math.random() * 50;
      if (night < 0.2 && rainA < 0.3 && !season.snow) {
        const side = Math.random() < 0.5 ? -1 : 1, a = heading + (Math.random() - 0.5) * 1.2, r = 18 + Math.random() * 30;
        const n = 1 + (Math.random() * 4 | 0), cx = cam.x - Math.sin(a) * r, cz = cam.z - Math.cos(a) * r, cy = cam.y + 4 + Math.random() * 9;
        const px = Math.cos(a) * side, pz = -Math.sin(a) * side;
        for (let i = 0; i < n; i++) birds.items.push({ p: new THREE.Vector3(cx - px * 25 + Math.random() * 3, cy + Math.random() * 2, cz - pz * 25 + Math.random() * 3), yaw: Math.atan2(px, pz), ph: Math.random() * 6.28, sz: 0.9 + Math.random() * 0.3, col: new THREE.Color(0x1d1f22), vx: px * (7 + Math.random() * 2), vz: pz * (7 + Math.random() * 2) });
      }
    }
    for (let i = birds.items.length - 1; i >= 0; i--) {
      const b = birds.items[i]; b.ph += dt * 15; b.p.x += b.vx * dt; b.p.z += b.vz * dt; b.p.y += Math.sin(t * 2 + i) * dt * 0.3;
      if (Math.hypot(b.p.x - cam.x, b.p.z - cam.z) > 70) birds.items.splice(i, 1);
    }
    birds.write(Math.min(night, 0.3));

    // drips falling through the forest after the rain has stopped
    const dripAmt = rainA < 0.15 && wet > 0.25 && !open && bio !== 'snow' ? wet : 0;
    const nd = Math.floor(DR * dripAmt);
    drips.visible = nd > 0; dgeo.setDrawRange(0, nd);
    if (nd > 0) {
      for (let i = 0; i < nd; i++) {
        const d = dd[i];
        d.v += 9.8 * dt; d.y -= d.v * dt;
        const gy = groundH(d.x, d.z);
        if (d.y < gy || d.y < -50) {
          if (d.y > -50 && Math.hypot(d.x - cam.x, d.z - cam.z) < 4 && dripT <= 0 && Math.random() < 0.35) { audio?.drip(); dripT = 0.25; }
          d.x = cam.x + (Math.random() - 0.5) * 12; d.z = cam.z + (Math.random() - 0.5) * 12; d.y = groundH(d.x, d.z) + 3 + Math.random() * 4; d.v = Math.random();
        }
        dpos[i * 3] = d.x; dpos[i * 3 + 1] = d.y; dpos[i * 3 + 2] = d.z;
      }
      dgeo.attributes.position.needsUpdate = true; dm.opacity = 0.35 + 0.5 * wet;
    }
    dripT -= dt;

    // breath puffs when it is cold
    const cold = clamp((48 - tempF) / 14, 0, 1);
    breathT -= dt * (walking ? 0.55 + Math.min(1, speed * 0.25) : 0.32);
    if (breathT <= 0 && cold > 0 && night < 1.1) {
      breathT = 2.4 + Math.random() * 0.8;
      const s = puffs.find((p) => !p.visible);
      if (s && headPos) { s.position.copy(headPos).addScaledVector(headDir, 0.14); s.position.y -= 0.06; s.userData = { a: 1, v: new THREE.Vector3(headDir.x * 0.35, 0.18, headDir.z * 0.35), cold }; s.visible = true; }
    }
    for (const s of puffs) {
      if (!s.visible) continue;
      const u = s.userData; u.a -= dt * 0.5;
      if (u.a <= 0) { s.visible = false; continue; }
      s.position.addScaledVector(u.v, dt); s.position.x += wd.x * windA * 0.5 * dt; s.position.z += wd.y * windA * 0.5 * dt;
      const k = 1 - u.a; s.scale.setScalar(third ? 0.1 + k * 0.55 : 0.05 + k * 0.4); s.material.opacity = Math.sin(clamp(u.a, 0, 1) * Math.PI * 0.5) * 0.3 * u.cold * (third ? 1 : 0.7);
    }

    // footprints: one at every step, darker and clearer in mud and snow
    if (S && lastS !== null && Math.abs(S.s - lastS) > 40) { prints.count = 0; pCount = 0; pIdx = 0; lastS = S.s; }
    if (walking && S && !S.visit?.beast && !S.visit?.watch) {                  // measured over the ground, so they follow you off the trail too
      if (lastS === null) lastS = S.s; const px = headPos ? headPos.x : cam.x, pz = headPos ? headPos.z : cam.z, gone = Math.hypot(px - fpx, pz - fpz); if (gone > 4) { fpx = px; fpz = pz; }
      if (gone >= 0.76 && gone <= 4) {
        lastS = S.s; fpx = px; fpz = pz; foot ^= 1;
        const side = foot ? 0.11 : -0.11, rx = Math.cos(heading), rz = -Math.sin(heading);
        const x = px + rx * side, z = pz + rz * side, y = groundH(x, z) + 0.012, e = 0.25;
        nrm.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize();
        _q.setFromUnitVectors(Y, nrm); _q2.setFromAxisAngle(Y, heading + (foot ? -0.1 : 0.1) + (Math.random() - 0.5) * 0.1); _q.multiply(_q2);
        _o.position.set(x, y, z); _o.quaternion.copy(_q); _o.scale.set((foot ? 1 : -1) * (0.95 + Math.random() * 0.1), 1, 0.95 + Math.random() * 0.1); _o.updateMatrix();       // left and right are mirror images
        prints.setMatrixAt(pIdx, _o.matrix); for (let i = 0; i < PR; i++) fade.array[i] = Math.min(1, 1.25 * (1 - ((pIdx - i + PR) % PR) / PR)); fade.needsUpdate = true;
        pIdx = (pIdx + 1) % PR; pCount = Math.min(PR, pCount + 1); prints.count = pCount; prints.instanceMatrix.needsUpdate = true;
      }
    }
    const snowy = season.snow > 0.3, mud = Math.max(wet, ATM.uPool.value);
    fm.color.set(snowy ? 0xb8c8e0 : mud > 0.3 ? 0x8a7258 : 0xffffff).multiplyScalar(1 - 0.88 * (night || 0));
    fm.opacity = snowy ? 0.8 : 0.62 + 0.36 * mud;
    fm.visible = true;

    // lightning
    if (rainA > 0.55 && storms) {      // only real thunderstorms (weather.js), not every rain
      strikeT -= dt;
      if (strikeT <= 0) { strikeT = 7 + Math.random() * 26; if (Math.random() < 0.8) strike(); }
    }
    if (flashSeq.length) {
      flashT += dt; const i = Math.floor(flashT / 0.07);
      ATM.uFlash.value = i < flashSeq.length ? flashSeq[i] * near * (1 - ATM.uNight.value * 0.1) : 0; bolt.show(i < flashSeq.length ? flashSeq[i] : 0);
      if (i >= flashSeq.length) flashSeq = [];
    } else ATM.uFlash.value = 0;
    for (let i = thunderAt.length - 1; i >= 0; i--) { thunderAt[i].t -= dt; if (thunderAt[i].t <= 0) { audio?.thunder(); thunderAt.splice(i, 1); } }

    // a rainbow after a shower, when the sun is low enough and out
    if (rainPrev > 0.45 && rainA <= 0.45 && night < 0.1 && sunUp > 0.05 && sunUp < 0.62 && fog < 0.5 && Math.random() < 0.7) rbT = 1;
    rainPrev = rainA;
    if (rbT > 0) { rbT += dt; }
    const life = rbT === 0 ? 0 : Math.min(rbT / 8, 1) * (1 - clamp((rbT - 100) / 40, 0, 1));
    if (rbT > 140 || rainA > 0.5 || night > 0.3) rbT = 0;
    ATM.uRainbow.value = rbT === 0 ? lerp(ATM.uRainbow.value, 0, Math.min(1, dt * 2)) : life;
  }

  return { update, strike, clear, rainbow(v = 1) { rbT = 10; }, get flyers() { return fly.items.length; }, get flies() { return fly.items; } };
}

// wet and sweaty clothes: darken and gloss every material a little, only when the amount changes
export function dress(person, wet, sweat) {
  if (!person?.group) return;
  const k = Math.round(clamp(wet * 0.3 + sweat * 0.17, 0, 0.42) * 40), ud = person.group.userData;
  if (ud._dressK === k) return; ud._dressK = k;
  const f = 1 - k / 40;
  person.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of [].concat(o.material)) {
      if (!m.color) continue;
      m.userData.base = m.userData.base || { c: m.color.clone(), r: m.roughness };
      m.color.copy(m.userData.base.c).multiplyScalar(f);
      if (m.roughness !== undefined) m.roughness = m.userData.base.r * (1 - 0.35 * (k / 17));
    }
  });
}
