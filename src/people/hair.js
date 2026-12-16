// Hair that hangs below the scalp: long hair, ponytails, braids and buns. Built hanging in the rest pose,
// draped over the head, shoulders and pack, and carried by the head.
import * as THREE from 'three';
import { point } from './body.js';
import { hairColor } from './wear.js';
import { atmo } from '../sky.js';

const strandCache = new Map();
function strandMat(look, braid) {
  const col = hairColor(look), key = col.map(Math.round).join() + braid;
  if (strandCache.has(key)) return strandCache.get(key);
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lum = Array.from({ length: W }, () => 0.45 + rnd() * 0.75), tip = Array.from({ length: W }, () => 0.7 + rnd() * 0.3), ph = Array.from({ length: W }, () => rnd() * 6.28), hi = Array.from({ length: W }, () => (rnd() > 0.9 ? 1 : 0));
  for (let x = 1; x < W - 1; x++) lum[x] = (lum[x - 1] + lum[x] * 2 + lum[x + 1]) / 4 * 0.5 + lum[x] * 0.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4, v = y / H, root = 0.6 + 0.4 * Math.min(1, v * 6), l = lum[x] * root * (0.85 + 0.15 * Math.sin(v * 38 + ph[x])) * (1 + hi[x] * 0.35 * Math.sin(v * 9 + ph[x]) ** 2);
    const b = braid ? 0.75 + 0.25 * Math.abs(Math.sin((v * 22 + (x / W) * 2) * Math.PI)) : 1;
    d[k] = Math.min(255, col[0] * l * b); d[k + 1] = Math.min(255, col[1] * l * b); d[k + 2] = Math.min(255, col[2] * l * b);
    const edge = x % 3 === 0 ? 0.6 : 1;                                                           // fine gaps between strands
    d[k + 3] = (v > tip[x] ? 0 : v > tip[x] - 0.1 ? 255 * (tip[x] - v) / 0.1 : 255) * edge;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = atmo(new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.74, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color(`rgb(${col.map((x) => Math.min(255, Math.round(x * 0.5 + 90))).join(',')})`), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }), 'strands');
  strandCache.set(key, m); return m;
}

// things the hair must lie on top of: the body (measured round the skull above the jaw, round the neck below) and the pack
function collider(P, D, piv, box, skullZ, jawY) {
  const F = D.feat, Y0 = piv.hips.y, BIN = 64, rows = 100, prof = new Float32Array(rows * BIN);
  const cz = (y) => y > jawY ? skullZ : y < jawY - 0.04 ? piv.neck.z : piv.neck.z + (skullZ - piv.neck.z) * (y - jawY + 0.04) / 0.04;
  for (let i = 0; i < D.NB; i++) {
    const c = F.chain[i]; if (c > 1) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - cz(y), r = Math.hypot(x, z), row = Math.floor((y - Y0) / 0.01);
    if (row < 0 || row >= rows) continue;
    const b = ((Math.floor((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * BIN)) % BIN + BIN) % BIN;
    prof[row * BIN + b] = Math.max(prof[row * BIN + b], r);
  }
  const out = Float32Array.from(prof);
  for (let r = 0; r < rows; r++) for (let b = 0; b < BIN; b++) { let m = 0; for (let dr = -1; dr <= 1; dr++) for (let db = -1; db <= 1; db++) { const rr = r + dr; if (rr < 0 || rr >= rows) continue; m = Math.max(m, prof[rr * BIN + (b + db + BIN) % BIN]); } out[r * BIN + b] = m; }
  const radius = (y, a) => { const row = Math.floor((y - Y0) / 0.01); if (row < 0 || row >= rows) return 0; return out[row * BIN + ((Math.floor((a + Math.PI) / (2 * Math.PI) * BIN)) % BIN + BIN) % BIN]; };
  const push = (p, margin) => {
    const c = cz(p.y), a = Math.atan2(p.x, p.z - c), R = radius(p.y, a) + margin, r = Math.hypot(p.x, p.z - c);
    if (R > margin && r < R) { const k = R / Math.max(r, 1e-4); p.x *= k; p.z = c + (p.z - c) * k; }
    if (box && p.x > box.min.x && p.x < box.max.x && p.y > box.min.y && p.y < box.max.y && p.z > box.min.z && p.z < box.max.z) {
      // out through the nearest face, but never between the pack and the back
      const opts = [[p.z - box.min.z, () => { p.z = box.min.z - 0.004; }], [p.x - box.min.x, () => { p.x = box.min.x - 0.004; }], [box.max.x - p.x, () => { p.x = box.max.x + 0.004; }],
        [box.max.y - p.y, () => { p.y = box.max.y + 0.004; }], [p.y - box.min.y, () => { p.y = box.min.y - 0.004; }]];
      opts.sort((a, b) => a[0] - b[0])[0][1]();
    }
    return p;
  };
  push.radius = radius; push.cz = cz;
  return push;
}
// a strand of points falling from root along dir, bending down under its own weight
function fall(root, dir, len, push, n, stiff = 0.82) {
  const pts = [root.clone()], step = len / n, d = dir.clone().normalize(), down = new THREE.Vector3(0, -1, 0);
  for (let i = 0; i < n; i++) {
    d.lerp(down, 1 - stiff).normalize();
    const p = pts[i].clone().addScaledVector(d, step);
    push(p);
    const seg = p.clone().sub(pts[i]); d.copy(seg).normalize(); pts.push(pts[i].clone().addScaledVector(d, step));
  }
  return pts;
}
function tube(pts, radius, seg, uvRepeat = 2) {
  const pos = [], uv = [], idx = [], N = pts.length, up = new THREE.Vector3(), t = new THREE.Vector3(), nrm = new THREE.Vector3(), bin = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    t.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    up.set(0, 0, 1); if (Math.abs(t.z) > 0.9) up.set(1, 0, 0);
    nrm.crossVectors(t, up).normalize(); bin.crossVectors(t, nrm);
    const r = radius(i / (N - 1));
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(pts[i].x + (nrm.x * c + bin.x * s) * r, pts[i].y + (nrm.y * c + bin.y * s) * r, pts[i].z + (nrm.z * c + bin.z * s) * r * 0.8);
      uv.push(j / seg * uvRepeat, 1 - i / (N - 1) * 0.97);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j; idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function buildHair(look, P, piv, box, D) {
  const style = look.hair?.style || 'short', len = look.hair?.len ?? 0.5, out = [];
  const longBeard = ['long', 'wizard'].includes(look.beard?.style) && look.sex !== 'f';
  if (!['medium', 'long', 'ponytail', 'braids', 'bun', 'bob', 'pigtails', 'dreads', 'topknot', 'mohawk'].includes(style) && !longBeard) return out;
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), top = point(P, 'top', new THREE.Vector3());
  const eyeY = (eL.y + eR.y) / 2, skull = new THREE.Vector3(0, eyeY + 0.025, eL.z - 0.075);
  const head = piv.head, hatted = look.hat?.kind && look.hat.kind !== 'none';
  const jawY = point(P, 'jaw', new THREE.Vector3()).y, coll = collider(P, D, piv, box, skull.z, jawY);
  const headR = (th, y) => Math.max(0.06, coll.radius(y, th) - 0.004);
  const push = (margin) => (p) => coll(p, margin);
  const local = (g) => { g.translate(-head.x, -head.y, -head.z); return g; };
  const mat = strandMat(look, false);
  if (style === 'medium' || style === 'long' || style === 'bob') {
    // a curtain of hair from ear to ear round the back of the head, in two layers
    const L = style === 'long' ? 0.14 + len * 0.36 : style === 'bob' ? 0.045 + len * 0.05 : 0.05 + len * 0.12, NC = 30, NK = Math.max(6, Math.round(L / 0.02));
    for (const [lay, inset] of [[0, 0], [1, 0.006]]) {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= NC; j++) {
        const th = Math.PI / 2 + 0.28 + (j / NC) * (Math.PI - 0.56), y0 = skull.y - 0.005 + (hatted ? -0.012 : 0);
        const r = headR(th, y0) + 0.008 - inset;
        const root = new THREE.Vector3(Math.sin(th) * r, y0, skull.z + Math.cos(th) * r);
        const dir = new THREE.Vector3(Math.sin(th) * 0.15, -1, Math.cos(th) * 0.15);
        const pts = fall(root, dir, L * (1 - lay * 0.08) * (0.88 + 0.12 * Math.sin(j * 1.7)), push(0.03 - inset), NK, 0.6);
        pts.forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(j / NC * 5 + lay * 0.37, 1 - k / NK * 0.97); });
      }
      for (let j = 0; j < NC; j++) for (let k = 0; k < NK; k++) { const a = j * (NK + 1) + k; idx.push(a, a + 1, a + NK + 1, a + 1, a + NK + 2, a + NK + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(local(g), mat); m.castShadow = true; m.name = 'hair-curtain'; out.push(m);
    }
  }
  if (style === 'ponytail') {
    const L = 0.1 + len * 0.3, y0 = hatted ? skull.y - 0.005 : skull.y + 0.025, r0 = headR(Math.PI, y0) + 0.006;
    const root = new THREE.Vector3(0, y0, skull.z - r0);
    const pts = fall(root, new THREE.Vector3(0, -0.6, -1), L, push(0.034), 14, 0.7);
    const g = tube(pts, (t) => 0.021 * (1 - t * 0.55) * (t < 0.1 ? 0.65 + t * 3.5 : 1) + 0.004, 12, 3);
    out.push(Object.assign(new THREE.Mesh(local(g), mat), { name: 'ponytail', castShadow: true }));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), atmo(new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.6 }), 'band'));
    band.position.copy(pts[1]).sub(head); band.lookAt(pts[2].clone().sub(head)); out.push(band);
  }
  if (style === 'braids') {
    const L = 0.12 + len * 0.3, bm = strandMat(look, true);
    for (const s of [-1, 1]) {
      const th = s * (Math.PI / 2 + 0.55), y0 = skull.y - 0.045, r = headR(th, y0) + 0.002;
      const root = new THREE.Vector3(Math.sin(th) * r, y0, skull.z + Math.cos(th) * r);
      const pts = fall(root, new THREE.Vector3(s * 0.08, -1, 0.12), L, push(0.034), 16, 0.7);
      const g = tube(pts, (t) => (0.0165 * (1 - t * 0.35)) * (1 + 0.2 * Math.abs(Math.sin(t * L / 0.024 * Math.PI))) * (t > 0.93 ? 0.6 : 1), 10, 2);
      out.push(Object.assign(new THREE.Mesh(local(g), bm), { name: 'braid', castShadow: true }));
      const tie = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), atmo(new THREE.MeshStandardMaterial({ color: 0x7a3a8a, roughness: 0.6 }), 'band'));
      tie.position.copy(pts[Math.floor(pts.length * 0.9)]).sub(head); out.push(tie);
    }
  }
  if (longBeard) {
    // a beard that hangs from the jaw and falls over the chest, in two layers, longest at the chin
    const wiz = look.beard.style === 'wizard', bl = look.beard.len ?? 0.5;
    const L = wiz ? 0.26 + bl * 0.4 : 0.1 + bl * 0.17, NC = 26, NK = Math.max(8, Math.round(L / 0.02)), jy = jawY + 0.012;
    const bmat = strandMat(look, false);
    const bpush = (p) => coll(p, p.y > jawY - 0.02 ? 0.01 : 0.01 + Math.min(0.032, (jawY - 0.02 - p.y) * 0.4));
    for (const [lay, inset] of [[0, 0], [1, 0.007]]) {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= NC; j++) {
        const th = -1.3 + (j / NC) * 2.6, front = Math.max(0, Math.cos(th * 1.15)), y0 = jy + (1 - front) * 0.05;
        const r = headR(th, y0) + 0.006 - inset, root = new THREE.Vector3(Math.sin(th) * r, y0, skull.z + Math.cos(th) * r);
        const dir = new THREE.Vector3(Math.sin(th) * 0.12, -1, 0.1 + Math.cos(th) * 0.2);
        const len = L * (0.22 + 0.78 * Math.pow(front, 1.4)) * (1 - lay * 0.06) * (0.9 + 0.1 * Math.sin(j * 2.3));
        const pts = fall(root, dir, len, bpush, NK, wiz ? 0.78 : 0.7);
        pts.forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(j / NC * 5 + lay * 0.41, 1 - k / NK * 0.97); });
      }
      for (let j = 0; j < NC; j++) for (let k = 0; k < NK; k++) { const a = j * (NK + 1) + k; idx.push(a, a + 1, a + NK + 1, a + 1, a + NK + 2, a + NK + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(local(g), bmat); m.castShadow = true; m.name = 'beard-hang'; out.push(m);
    }
  }
  if (style === 'pigtails') {
    const L = 0.08 + len * 0.22, bandM = atmo(new THREE.MeshStandardMaterial({ color: 0xc23b6a, roughness: 0.6 }), 'band');
    for (const sd of [-1, 1]) {
      const th = sd * 1.42, y0 = skull.y + 0.03, r = headR(th, y0) + 0.002, root = new THREE.Vector3(Math.sin(th) * r, y0, skull.z + Math.cos(th) * r);
      const pts = fall(root, new THREE.Vector3(sd * 0.7, -0.5, -0.15), L, push(0.034), 14, 0.7);
      const g = tube(pts, (t) => 0.02 * (1 - t * 0.5) * (t < 0.1 ? 0.65 + t * 3.5 : 1) + 0.004, 12, 3);
      out.push(Object.assign(new THREE.Mesh(local(g), mat), { name: 'pigtail', castShadow: true }));
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), bandM); band.position.copy(pts[1]).sub(head); band.lookAt(pts[2].clone().sub(head)); out.push(band);
    }
  }
  if (style === 'dreads') {
    const bm = strandMat(look, true), N = 26; let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) {
      const th = Math.PI / 2 - 0.15 + (i % 13) / 12 * (Math.PI + 0.3), row = i < 13 ? 0 : 1, y0 = skull.y + (row ? 0.045 : -0.005) + (hatted ? -0.012 : 0), r = headR(th, y0) + 0.003;
      const root = new THREE.Vector3(Math.sin(th) * r, y0, skull.z + Math.cos(th) * r);
      const L = (0.12 + len * 0.3) * (0.82 + rnd() * 0.3), pts = fall(root, new THREE.Vector3(Math.sin(th) * 0.35, -0.6, Math.cos(th) * 0.35), L, push(0.03), 14, 0.78);
      const g = tube(pts, (t) => 0.0085 * (1 + 0.18 * Math.sin(t * 40 + i)) * (t > 0.93 ? 0.5 : 1), 8, 2);
      out.push(Object.assign(new THREE.Mesh(local(g), bm), { name: 'dread', castShadow: true }));
    }
  }
  if (style === 'mohawk') {
    // a crest of spikes standing on the scalp from the hairline over to the nape
    const rz = headR(0, skull.y), ry = Math.max(0.07, top.y - skull.y + 0.004), N = 34, H = 0.03 + len * 0.06, hw = 0.021;
    let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), ph = 0.55 + t * 2.3, sy = Math.sin(ph), cz = Math.cos(ph);
      const bx = new THREE.Vector3(0, skull.y + sy * ry, skull.z + cz * rz), nrm = new THREE.Vector3(0, sy / ry, cz / rz).normalize();
      const prof = Math.min(1, Math.sin(t * Math.PI) * 1.5 + 0.18), h = H * prof * (0.8 + rnd() * 0.4) * (i % 2 ? 1 : 0.82);
      const tip = bx.clone().addScaledVector(nrm, h).addScaledVector(new THREE.Vector3(0, 0, -1), 0.012 * prof);
      const w = hw * (0.75 + 0.25 * prof);
      for (const v of [[-w, bx.y - 0.004, bx.z - nrm.z * 0.004, 0.95], [w, bx.y - 0.004, bx.z - nrm.z * 0.004, 0.95], [0, tip.y, tip.z, 0.08]]) { pos.push(v[0], v[1], v[2]); uv.push(i % 2 ? 0.1 + (v[0] > 0 ? 0.45 : 0) : 0.55 + (v[0] > 0 ? 0.4 : 0), v[3] + (v[3] > 0.5 ? 0.05 : 0)); }
      if (i) { const a = (i - 1) * 3, b = i * 3; idx.push(a, b, b + 2, a, b + 2, a + 2, a + 1, a + 2, b + 2, a + 1, b + 2, b + 1, a, a + 1, b + 1, a, b + 1, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(local(g), mat); m.castShadow = true; m.name = 'mohawk'; out.push(m);
  }
  if (style === 'topknot') {
    const y0 = skull.y + 0.082, g = new THREE.SphereGeometry(1, 18, 14); g.scale(0.034 + len * 0.012, 0.04 + len * 0.012, 0.034 + len * 0.012);
    g.translate(0, y0 + 0.02, skull.z + 0.005); const m = new THREE.Mesh(local(g), strandMat(look, true)); m.castShadow = true; m.name = 'topknot'; out.push(m);
  }
  if (style === 'bun') {
    const y0 = hatted ? skull.y : skull.y + 0.05, r0 = headR(Math.PI, y0);
    const g = new THREE.SphereGeometry(1, 18, 14); g.scale(0.042 + len * 0.012, 0.036 + len * 0.01, 0.034 + len * 0.01);
    g.translate(0, y0, skull.z - r0 - 0.022); const m = new THREE.Mesh(local(g), strandMat(look, true)); m.castShadow = true; m.name = 'bun'; out.push(m);
  }
  return out;
}
