// Hair that hangs below the scalp: long hair, ponytails, braids and buns. Built hanging in the rest pose,
// draped over the head, shoulders and pack, and carried by the head.
import * as THREE from 'three';
import { point } from './body.js';
import { hairColor } from './wear.js';
import { atmo } from '../sky.js';

const strandCache = new Map();
export function strandMat(look, braid) {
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
export function collider(P, D, piv, box, skullZ, jawY) {
  const F = D.feat, Y0 = piv.hips.y, BIN = 64, rows = 100, prof = new Float32Array(rows * BIN);
  const cz = (y) => y > jawY ? skullZ : y < jawY - 0.04 ? piv.neck.z : piv.neck.z + (skullZ - piv.neck.z) * (y - jawY + 0.04) / 0.04;
  for (let i = 0; i < D.NB; i++) {
    const c = F.chain[i]; if (c > 1) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - cz(y), row = Math.floor((y - Y0) / 0.01);
    let r = Math.hypot(x, z);
    if (c === 1 && y > jawY && Math.abs(x) > 0.07 && Math.abs(z) < 0.05) r = Math.min(r, Math.hypot(0.074, z));   // ears: hair lies over them, not out on their tips
    if (row < 0 || row >= rows) continue;
    const b = ((Math.floor((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * BIN)) % BIN + BIN) % BIN;
    prof[row * BIN + b] = Math.max(prof[row * BIN + b], r);
  }
  const out = Float32Array.from(prof);
  for (let r = 0; r < rows; r++) for (let b = 0; b < BIN; b++) { let m = 0; for (let dr = -1; dr <= 1; dr++) for (let db = -1; db <= 1; db++) { const rr = r + dr; if (rr < 0 || rr >= rows) continue; m = Math.max(m, prof[rr * BIN + (b + db + BIN) % BIN]); } out[r * BIN + b] = m; }
  const radius = (y, a) => { const row = Math.floor((y - Y0) / 0.01); if (row < 0 || row >= rows) return 0; return out[row * BIN + ((Math.floor((a + Math.PI) / (2 * Math.PI) * BIN)) % BIN + BIN) % BIN]; };
  const push = (p, margin) => {
    const c = cz(p.y), a = Math.atan2(p.x, p.z - c), R = radius(p.y, a) + margin, r = Math.hypot(p.x, p.z - c);
    if (R > margin && r < R) {
      if (p.y < jawY - 0.05 && Math.abs(p.x) > 0.06) { const sz = p.z - c >= 0 ? 1 : -1; p.z = c + sz * Math.sqrt(Math.max(0, R * R - p.x * p.x)); }   // on the shoulders: slide off to the front or back, not out along them
      else { const k = R / Math.max(r, 1e-4); p.x *= k; p.z = c + (p.z - c) * k; }
    }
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
// how far the clothed body reaches forwards and backwards at each spot, seen from the front: z(x, y) on a 1 cm grid
function facing(P, D, piv) {
  const NX = 60, NY = 80, C = 0.01, x0 = -NX * C / 2, y0 = piv.hips.y - 0.05, F = new Float32Array(NX * NY).fill(-9), B = new Float32Array(NX * NY).fill(9), ch = D.feat.chain, v = [0, 1, 2].map(() => [0, 0, 0]);
  for (let t = 0; t < D.btri.length; t += 3) {
    if (ch[D.btri[t]] > 3) continue;
    for (let k = 0; k < 3; k++) { const i = D.btri[t + k] * 3; v[k][0] = (P[i] - x0) / C; v[k][1] = (P[i + 1] - y0) / C; v[k][2] = P[i + 2]; }
    const [a, b, c] = v, den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-6) continue;
    const xa = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))), xb = Math.min(NX - 1, Math.floor(Math.max(a[0], b[0], c[0]))), ya = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), yb = Math.min(NY - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const p = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den, q = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den; if (p < -0.01 || q < -0.01 || p + q > 1.01) continue;
      const z = p * a[2] + q * b[2] + (1 - p - q) * c[2], n = y * NX + x; if (z > F[n]) F[n] = z; if (z < B[n]) B[n] = z;
    }
  }
  return (x, y, side) => {                                                       // the outermost of the spots around, so thin strands never dip in
    const cx = Math.round((x - x0) / C), cy = Math.round((y - y0) / C); let z = side > 0 ? -9 : 9;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue; const n = Y * NX + X; z = side > 0 ? Math.max(z, F[n]) : Math.min(z, B[n]); }
    return z;
  };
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

export function buildHair(look, P, piv, box, D, over = P) {
  const style = look.hair?.style || 'short', len = look.hair?.len ?? 0.5, out = [];
  const longBeard = ['long', 'wizard'].includes(look.beard?.style) && look.sex !== 'f';
  if (!['medium', 'long', 'ponytail', 'braids', 'bun', 'bob', 'pigtails', 'dreads', 'topknot', 'mohawk', 'waves', 'shag', 'spiky'].includes(style) && !longBeard) return out;
  const eL = point(P, 'eye.L', new THREE.Vector3()), eR = point(P, 'eye.R', new THREE.Vector3()), top = point(P, 'top', new THREE.Vector3());
  const eyeY = (eL.y + eR.y) / 2, skull = new THREE.Vector3(0, eyeY + 0.025, eL.z - 0.075);
  const head = piv.head, hatted = look.hat?.kind && look.hat.kind !== 'none';
  const jawY = point(P, 'jaw', new THREE.Vector3()).y, coll = collider(over, D, piv, box, skull.z, jawY), body = facing(over, D, piv);
  const headR = (th, y) => Math.max(0.06, coll.radius(y, th) - 0.004);
  const push = (margin) => (p) => coll(p, margin);
  const local = (g) => { g.translate(-head.x, -head.y, -head.z); return g; };
  const mat = strandMat(look, false);
  // ---- draped hair: every strand starts near the crown, lies on the scalp down to the widest part of the head,
  // then falls under its own weight over the ears, neck, shoulders and pack. Nothing floats off the head.
  const ry = Math.max(0.07, top.y - skull.y + 0.004), capT = 0.014;
  const surf = (th, e, m) => {                                                  // a point on the skull at elevation e (0 = skull centre height, pi/2 = crown)
    const y = skull.y + Math.sin(e) * ry, Rell = Math.max(0.004, Math.cos(e) * headR(th, skull.y));
    let R = coll.radius(y, th); const k = Math.min(1, Math.max(0, (e - 1.25) / 0.25));             // the measured skull, rounding into an ellipsoid at the crown
    R = (R < 0.02 ? Rell : R + (Rell - R) * k) + k * 0.006;                                      // the crown is flatter than an ellipsoid: sit a little higher
    // stand off along the surface normal (not sideways), so the crown gets the same clearance as the sides
    const a = Math.max(0.05, headR(th, skull.y)), n = new THREE.Vector3(Math.sin(th) * Math.cos(e) / a, Math.sin(e) / ry, Math.cos(th) * Math.cos(e) / a).normalize();
    return new THREE.Vector3(Math.sin(th) * R, y, skull.z + Math.cos(th) * R).addScaledVector(n, m);
  };
  // just above the hat's edge, so the roots hide under it
  const eHat = (th) => { const qz = Math.cos(th) * 0.09, kd = look.hat?.kind, line = kd === 'beanie' ? -0.01 + 0.2 * qz : kd === 'headband' ? 0.005 + 0.2 * qz : kd === 'outdoor76' ? -0.028 + 0.2 * qz : kd === 'bucket' ? 0.022 + 0.1 * qz : 0.0245 + (qz > 0 ? 0.09 : 0.35) * qz; return Math.asin(Math.max(-0.9, Math.min(0.9, line / ry))); };
  const marginAt = (y, m0) => m0 + Math.min(1, Math.max(0, (jawY + 0.01 - y) / 0.07)) * ((box ? 0.026 : 0.014) - m0);  // close on the skull, clear of the collar below the jaw
  const grid = (cols, name, material, sway = true) => {                        // cols: arrays of points, all the same length -> one strand sheet
    const NC = cols.length - 1, NK = cols[0].length - 1, pos = [], uv = [], hw = [], idx = [];
    cols.forEach((pts, j) => {
      let tot = 0; const acc = [0]; for (let k = 1; k <= NK; k++) acc.push(tot += pts[k].distanceTo(pts[k - 1]));
      pts.forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(j / NC * (NC / 6), 1 - acc[k] / Math.max(tot, 1e-4) * 0.97); hw.push(pts.sw ? pts.sw[k] : 1 - acc[k] / tot); });
    });
    // wind every sheet so its normals face away from the head (mirrored sides would otherwise light up dark)
    const jm = Math.floor(NC / 2), km = Math.min(NK - 1, 3), P0 = cols[jm][km], Pk = cols[jm][km + 1], Pj = cols[jm + 1][km];
    const nrm = new THREE.Vector3().crossVectors(Pk.clone().sub(P0), Pj.clone().sub(P0)), outw = P0.clone().sub(new THREE.Vector3(0, skull.y, skull.z));
    const flip = nrm.dot(outw) < 0;
    for (let j = 0; j < NC; j++) for (let k = 0; k < NK; k++) { if (cols[j].side !== cols[j + 1].side && cols[j][k].y < jawY + 0.02) continue; const a = j * (NK + 1) + k; if (flip) idx.push(a, a + NK + 1, a + 1, a + 1, a + NK + 1, a + NK + 2); else idx.push(a, a + 1, a + NK + 1, a + 1, a + NK + 2, a + NK + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('hw', new THREE.Float32BufferAttribute(hw, 1)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(local(g), material || mat); m.castShadow = true; m.name = sway ? name : name + '-still'; out.push(m); return m;
  };
  // o: th0..th1 round the head (0 = face), NC columns, L(th,u) length below the skull line, e0(th,u) start on the scalp,
  // wave (cm of wave), tuck (tips curl under), flare (tips spread), stiff
  const drape = (o) => {
    for (const lay of [0, 1]) {
      const inset = lay * 0.005, NC = o.NC || 40, NE = 7, Lmax = o.Lmax, NK = Math.max(6, Math.round(Lmax / 0.018)), cols = [];
      for (let j = 0; j <= NC; j++) {
        const u = j / NC, th = o.th0 + u * (o.th1 - o.th0) + (lay ? 0.5 / NC * (o.th1 - o.th0) * (j < NC ? 1 : 0) : 0);
        const e0 = hatted ? Math.min(eHat(th), o.e0 ? o.e0(th, u) : 1.05) : o.e0 ? o.e0(th, u) : 1.05, eEnd = o.eEnd ? o.eEnd(th, u) : 0;
        const m0 = capT + (o.lift || 0) - inset, pts = [], sw = [];
        const [thR, eR] = o.root && !hatted ? o.root(u) : [th, e0];
        for (let k = 0; k <= NE; k++) {
          const t = k / NE, tt = 1 - (1 - t) * (1 - t);                                              // leave the part quickly sideways, then down
          const e = eR + (eEnd - eR) * (o.root ? t * t : t), a = thR + (th - thR) * (o.root ? tt : t) + (o.twist || 0) * t;
          pts.push(surf(a, e, hatted ? 0.006 + (m0 - 0.006) * Math.min(1, t * 2.5) : m0 - (k === 0 ? 0.004 : 0))); sw.push(0);
        }
        const L = o.L(th, u, j) * (1 - lay * 0.07) * (0.9 + 0.1 * Math.sin(j * 1.9 + lay * 2.1) * Math.sin(j * 0.7 + 1));
        const last = pts[NE], dir = new THREE.Vector3(Math.sin(th) * (o.out ?? 0.12), -1, Math.cos(th) * (o.out ?? 0.12) + (o.fwd || 0));
        if (o.long) {
          const PARTING = 1.6, ath = Math.abs(th), sd = Math.sign(th) || 1, side = ath < PARTING ? 1 : -1, yN = jawY - 0.03, m = side > 0 ? (box ? 0.03 : 0.013) : 0.012;
          const v = side > 0 ? (ath - 0.92) / (PARTING - 0.92) : (Math.PI - ath) / (Math.PI - PARTING);         // 0 = nearest the middle of the chest or back
          const goal = side > 0 ? sd * (0.062 + 0.05 * v) : sd * 0.112 * v, line = [];
          for (let k = 1; k <= NK; k++) {
            const t = k / NK, y = last.y - Math.max(0.01, L) * t, w = Math.min(1, Math.max(0, (last.y - 0.03 - y) / 0.17)), s = w * w * (3 - 2 * w), p = last.clone().setY(y);
            if (y > yN) coll(p, m0 + 0.002);
            p.x += (goal - p.x) * s; p.z += side > 0 ? 0.012 * s : -0.006 * s;
            line.push(p);
          }
          const clear = () => { for (const p of line) if (p.y < yN + 0.03) { const z = body(p.x, p.y, side); if (side > 0) { if (z > -8) p.z = Math.max(p.z, z + m - inset); } else if (z < 8) p.z = Math.min(p.z, z - m + inset); } };
          clear();
          // hanging under its own weight: once out over the chest it falls straight or slides back in, never in steps
          for (let it = 0; it < 6; it++) { for (let k = 1; k < NK - 1; k++) line[k].z += ((line[k - 1].z + line[k + 1].z) / 2 - line[k].z) * 0.6; clear(); }
          for (let k = 1; k <= NK; k++) {
            const p = line[k - 1], t = k / NK; pts.push(p); sw.push(Math.pow(t, 1.3) * 0.97);
            if (o.wave) { p.x += o.wave * Math.sin(k * 0.8 + Math.floor(j / 4) * 1.3) * t; p.z += side * o.wave * 0.4 * (1 + Math.cos(k * 0.8 + j * 0.5)) * t; }
          }
          pts.sw = sw; pts.side = side; cols.push(pts); continue;
        }
        const fl = fall(last, dir, Math.max(0.01, L), (p) => coll(p, marginAt(p.y, m0 + 0.002)), NK, o.stiff ?? 0.6);
        for (let k = 1; k <= NK; k++) {
          const p = fl[k], t = k / NK;
          if (o.wave) { p.x += o.wave * Math.sin(k * 0.9 + j * 0.45 + lay) * t * Math.cos(th); p.z -= o.wave * Math.sin(k * 0.9 + j * 0.45 + lay) * t * Math.sin(th); p.y += o.wave * 0.3 * Math.cos(k * 0.8 + j); }
          if (o.tuck && t > 0.7) { const c = (t - 0.7) / 0.3 * o.tuck; p.x -= Math.sin(th) * c; p.z -= Math.cos(th) * c; p.y += c * 0.4; }
          if (o.flare) { p.x += Math.sin(th) * o.flare * t * t; p.z += Math.cos(th) * o.flare * t * t; }
          coll(p, marginAt(p.y, m0 + 0.002) - (o.tuck && t > 0.7 ? 0.006 : 0));
          pts.push(p); sw.push(Math.pow(t, 1.3) * 0.97);
        }
        pts.sw = sw; cols.push(pts);
      }
      if (o.long) {                                                                 // strands gather into locks towards the tips
        const G = 5; for (let j = 0; j <= NC; j += G) { const g = cols.slice(j, j + G).filter((c) => c.side === cols[j].side), mid = g[g.length >> 1].map((p) => p.clone()); for (const c of g) for (let k = NE + 1; k < c.length; k++) { const t = (k - NE) / (c.length - 1 - NE); c[k].lerp(mid[k], 0.62 * t * t); } }
      }
      const m = grid(cols, o.name || 'hair-curtain', o.material);
      if (o.long) m.geometry.setAttribute('hs', new THREE.Float32BufferAttribute(cols.flatMap((c) => c.map((p, k) => (k > NE ? c.side : 0))), 1));
      m.geometry.setAttribute('hw', new THREE.Float32BufferAttribute(cols.flatMap((c) => c.sw), 1));
    }
  };
  // hair parted down the middle: per side, roots run along the part from above the forehead to the crown, then round the
  // crown; each strand crosses the scalp to its place round the head (temple -> nape) and falls from there
  const around = (L, o = {}) => { for (const sd of [-1, 1]) drape({ lift: 0.005, long: L > 0.17, ...o, NC: o.NC || 26, Lmax: L,
    th0: sd * 0.92, th1: sd * Math.PI,
    root: (u) => u < 0.4 ? [sd * 0.03, 0.3 + (u / 0.4) * 1.22] : [sd * (0.03 + (u - 0.4) / 0.6 * (Math.PI - 0.03)), 1.52],
    L: (th, u) => L * (0.88 + 0.12 * Math.sin(u * 13 + sd) * Math.cos(u * 5)) * (o.vee ? 1 + 0.15 * u : 1) }); };
  if (style === 'medium') around(0.13 + len * 0.13, { tuck: 0.004 });
  if (style === 'long') around(0.24 + len * 0.3, { vee: true, NC: 34, wave: 0.004 });
  if (style === 'bob') around(0.075 + len * 0.04, { tuck: 0.012, stiff: 0.7, out: 0.2, lift: 0.008 });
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
    // locs grow from the whole scalp in staggered rows, lie on the head down to its widest part, then hang
    const bm = strandMat(look, true); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ryD = Math.max(0.07, top.y - skull.y + 0.004);
    const rows = [[1.15, 7, 0.75], [0.8, 11, 0.9], [0.42, 14, 1.0], [0.08, 13, 1.1]];
    rows.forEach(([e0, n, front], ri) => {
      for (let i = 0; i < n; i++) {
        const th = front + (i + (ri % 2) * 0.5) / n * (2 * Math.PI - 2 * front), pts = [], NE = 6;
        const eS = hatted ? Math.min(e0, eHat(th)) : e0;
        for (let k = 0; k <= NE; k++) { const e = eS * (1 - k / NE); pts.push(surf(th, e, capT * 0.5 + 0.006 - (k ? 0 : 0.006))); }
        const L = (0.1 + len * 0.3) * (0.85 + rnd() * 0.3);
        const fl = fall(pts[NE], new THREE.Vector3(Math.sin(th) * 0.12, -1, Math.cos(th) * 0.12), L, (p) => coll(p, marginAt(p.y, capT * 0.6 + 0.009)), 12, 0.7);
        const all = pts.concat(fl.slice(1));
        const g = tube(all, (t) => 0.0075 * (1 + 0.15 * Math.sin(t * 40 + i * 3)) * (t > 0.95 ? 0.55 : 1), 7, 2);
        out.push(Object.assign(new THREE.Mesh(local(g), bm), { name: 'dread', castShadow: true }));
      }
    });
  }


  // ---- styles after the hair-pack reference: wavy lengths, face-framing locks, swept bangs, tails with ties, spikes, side braids ----
  const back = (L, wave, split) => around(L, { wave, vee: !split });
  // face-framing locks: from the temples, down in front of the ears, then free
  const framing = (L, wave) => { for (const s of [-1, 1]) drape({ th0: s * 0.78, th1: s * 1.12, NC: 10, Lmax: L, e0: () => 0.75, wave, out: 0.1, fwd: 0.03, stiff: 0.68,
    L: (th, u) => L * (0.75 + 0.35 * u) }); };
  // bangs: combed forward from the crown, lying on the forehead and ending above the brows; sweep < 0 / > 0 sweeps them to a side
  const bangs = (L, sweep) => {
    const yEnd = eyeY + 0.03 + L * 0.15;
    for (const lay of [0, 1]) {
      const NC = 26, cols = [];
      for (let j = 0; j <= NC; j++) {
        const u = j / NC, th = -0.82 + u * 1.64 + lay * 0.03, pts = [], sw = [];
        const yE = yEnd + (sweep * (u - 0.5) * 0.04) + Math.abs(th) * 0.012 + 0.006 * Math.sin(j * 2.7 + lay);
        const eE = Math.asin(Math.max(-0.5, Math.min(1, (yE - skull.y) / ry))), e0 = 1.5 - Math.abs(th) * 0.3, NE = 12;
        for (let k = 0; k <= NE; k++) { const t = k / NE; pts.push(surf(Math.max(-1.0, Math.min(1.0, th + sweep * 0.32 * t * t)), e0 + (eE - e0) * t, capT + 0.002 - lay * 0.004 + t * t * 0.006 - (k < 2 ? 0.006 : 0))); sw.push(t * 0.25); }
        pts.sw = sw; cols.push(pts);
      }
      const m = grid(cols, 'hair-fringe'); m.geometry.setAttribute('hw', new THREE.Float32BufferAttribute(cols.flatMap((c) => c.sw), 1));
    }
  };
  // spiky hair: tapered clumps standing out of the scalp on top, swept up and back
  const spikes = (N, Lmin, Lmax, seed, skipFront) => {
    let sd = seed; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pos = [], uv = [], idx = [], S = 6;
    for (let i = 0; i < N; i++) {
      const e = 0.45 + Math.sqrt(rnd()) * 1.1, th = (rnd() * 2 - 1) * Math.PI;
      if (skipFront && Math.abs(th) < 0.8 && e < 0.75) continue;
      const base = surf(th, e, capT * 0.2), a = Math.max(0.05, headR(th, skull.y));
      const n = new THREE.Vector3(Math.sin(th) * Math.cos(e) / a, Math.sin(e) / ry, Math.cos(th) * Math.cos(e) / a).normalize();
      const dir = n.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.4, 0.55, -0.45 + (rnd() - 0.5) * 0.3)).normalize();
      const L = Lmin + rnd() * (Lmax - Lmin), tip = base.clone().addScaledVector(dir, L), r = 0.007 + rnd() * 0.005;
      const t1 = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(dir, t1);
      const o = pos.length / 3, u0 = rnd();
      for (let k = 0; k <= S; k++) { const q = k / S * Math.PI * 2, b = base.clone().addScaledVector(t1, Math.cos(q) * r).addScaledVector(t2, Math.sin(q) * r).addScaledVector(n, -0.003); pos.push(b.x, b.y, b.z); uv.push(u0 + k / S * 0.15, 0.97); }
      const mid = base.clone().addScaledVector(dir, L * 0.5);
      for (let k = 0; k <= S; k++) { const q = k / S * Math.PI * 2, b = mid.clone().addScaledVector(t1, Math.cos(q) * r * 0.55).addScaledVector(t2, Math.sin(q) * r * 0.55); pos.push(b.x, b.y, b.z); uv.push(u0 + k / S * 0.15, 0.5); }
      pos.push(tip.x, tip.y, tip.z); uv.push(u0 + 0.07, 0.12);
      for (let k = 0; k < S; k++) { const a0 = o + k, a1 = o + k + 1, b0 = o + S + 1 + k, b1 = b0 + 1, tp = o + 2 * (S + 1); idx.push(a0, b0, a1, a1, b0, b1, b0, tp, b1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(local(g), mat); m.castShadow = true; m.name = 'hair-spikes'; out.push(m);
  };


  if (style === 'waves') { back(0.16 + len * 0.4, 0.014, true); framing(0.14 + len * 0.3, 0.012); }
  if (style === 'shag') { back(0.06 + len * 0.16, 0.012, false); framing(0.09 + len * 0.1, 0.01); bangs(0.07, -0.4); }
  if (style === 'spiky') spikes(190, 0.022, 0.05, 17, true);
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
