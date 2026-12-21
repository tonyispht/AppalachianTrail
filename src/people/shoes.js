// Boots and trail runners built as real shoes around each foot: a sole with toe spring, a rounded upper,
// toe cap and heel counter, a padded collar and crossed laces. Skinned from the nearest point of the foot.
import * as THREE from 'three';
import { rgb } from './noise.js';

export function buildShoes(D, P, look, M) {
  const sh = look.shoes || {}, boots = (sh.kind || 'boots') === 'boots';
  const col = (a) => new THREE.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace);
  const main = col(rgb(sh.color || '#6b4a30')), acc = col(rgb(sh.accent || (boots ? '#3a2c22' : '#e0683a')));
  const sole = boots ? col([38, 33, 30]) : col([232, 228, 218]), tread = boots ? col([22, 20, 19]) : acc;
  const lace = boots ? col([168, 108, 66]) : col([235, 235, 228]), lining = main.clone().multiplyScalar(0.45);
  const F = D.feat, NP0 = D.neutral;
  let ground = 9; for (let i = 0; i < D.NB; i++) ground = Math.min(ground, P[i * 3 + 1]);
  ground -= boots ? 0.014 : 0.011;
  const pos = [], colr = [], uv = [], idx = [], src = [];
  for (const side of [1, -1]) {
    const foot = [], leg = [];
    for (let i = 0; i < D.NB; i++) {
      if (F.chain[i] < 4 || NP0[i * 3] * side <= 0) continue;
      if (F.s[i] > M.ankle - 0.2) leg.push(i);
      if (F.s[i] > M.ankle - 0.035) foot.push(i);
    }
    // the foot's own axis, heel to toe
    const byZ = [...foot].sort((a, b) => P[a * 3 + 2] - P[b * 3 + 2]), n = Math.max(8, byZ.length >> 3);
    const mean = (list, o) => list.reduce((s, i) => s + P[i * 3 + o], 0) / list.length;
    const back = byZ.slice(0, n), front = byZ.slice(-n);
    let fx = mean(front, 0) - mean(back, 0), fz = mean(front, 2) - mean(back, 2); const fl = Math.hypot(fx, fz); fx /= fl; fz /= fl;
    const ox = mean(foot, 0), oz = mean(foot, 2), rx = fz, rz = -fx;
    const U = (i) => (P[i * 3] - ox) * fx + (P[i * 3 + 2] - oz) * fz, V = (i) => (P[i * 3] - ox) * rx + (P[i * 3 + 2] - oz) * rz;
    let u0 = 9, u1 = -9, fy = 9; for (const i of foot) { u0 = Math.min(u0, U(i)); u1 = Math.max(u1, U(i)); }
    u0 -= 0.012; u1 += 0.014;
    const world = (u, v, y) => [ox + fx * u + rx * v, y, oz + fz * u + rz * v];
    // cross sections of the foot
    const N = 22, lo = [], hi = [], top = [];
    for (let j = 0; j <= N; j++) {
      const u = u0 + (u1 - u0) * j / N; let a = 9, b = -9, t = -9;
      for (let w = 0.012; a > b && w < 0.1; w += 0.008) for (const i of foot) if (Math.abs(U(i) - u) < w) { a = Math.min(a, V(i)); b = Math.max(b, V(i)); if (P[i * 3 + 1] < ground + 0.1) t = Math.max(t, P[i * 3 + 1]); }
      lo.push(a); hi.push(b); top.push(t);
    }
    const soften = (a) => { for (let it = 0; it < 3; it++) { const c = a.slice(); for (let j = 1; j < N; j++) a[j] = (c[j - 1] + 2 * c[j] + c[j + 1]) / 4; } };
    soften(lo); soften(hi); soften(top);
    const soleH = boots ? 0.026 : 0.03;
    const mix = (a, j) => { const i = Math.min(N - 1, Math.floor(j)); return a[i] + (a[i + 1] - a[i]) * (j - i); };
    const at = (j) => {
      const t = j / N, round = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), t > 0.5 ? 2.2 : 4)), 0.5);
      const a = mix(lo, j), b0 = mix(hi, j), c = (a + b0) / 2, hw = ((b0 - a) / 2 + 0.007) * (0.12 + 0.88 * round);
      const spring = Math.pow(Math.max(0, t - 0.66) / 0.34, 2) * (boots ? 0.012 : 0.018) + Math.pow(Math.max(0, 0.1 - t) / 0.1, 2) * 0.006;
      const b = ground + soleH + spring * 0.8;
      const h = Math.max(0.018, Math.min(mix(top, j) + 0.008, ground + (boots ? 0.108 : 0.084)) - b) * (0.45 + 0.55 * round);
      return { u: u0 + (u1 - u0) * t, t, c, hw, b, h, spring };
    };
    const vert = (u, v, y, color) => { const p = world(u, v, y); pos.push(...p); colr.push(color.r, color.g, color.b); uv.push(u * 9, (v + y) * 9); return pos.length / 3 - 1; };
    // a loft: rows along the shoe, K points round; row(j, k) gives [u, v, y], color(j, k) its colour
    const loft = (rows, K, point, color, closed) => {
      const base = pos.length / 3;
      for (let j = 0; j < rows; j++) for (let k = 0; k <= K; k++) { const p = point(j, k); vert(p[0], p[1], p[2], color(j, k)); }
      for (let j = 0; j < rows - 1; j++) for (let k = 0; k < K; k++) { const a = base + j * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      if (closed) for (const [j, flip] of [[0, false], [rows - 1, true]]) {
        const ring = base + j * (K + 1); let u = 0, v = 0, y = 0; for (let k = 0; k < K; k++) { const p = point(j, k); u += p[0]; v += p[1]; y += p[2]; }
        const c = vert(u / K, v / K, y / K, color(j, 0)); for (let k = 0; k < K; k++) flip ? idx.push(ring + k, c, ring + k + 1) : idx.push(ring + k + 1, c, ring + k);
      }
    };
    const pw = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
    // the sole in two bands: tread underneath, midsole above
    for (const [y0, y1, color, grow] of [[0, 0.3, tread, 0.0035], [0.3, 1.04, sole, 0.0055]]) {
      loft(N + 1, 20, (j, k) => {
        const s = at(j), a = k / 20 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), bot = ground + s.spring, hgt = s.b - bot;
        return [s.u, s.c + pw(c, 0.45) * (s.hw + grow), bot + hgt * (y0 + (y1 - y0) * (0.5 + 0.5 * pw(sn, 0.35)))];
      }, () => color, true);
    }
    const upper = (s, a, lift = 0) => [s.u, s.c + pw(Math.cos(a), 0.62) * (s.hw + lift), s.b - 0.002 + pw(Math.sin(a), 0.7) * (s.h + lift)];
    loft(N + 1, 18, (j, k) => upper(at(j), k / 18 * Math.PI), (j, k) => {
      const t = j / N, low = Math.sin(k / 18 * Math.PI) < 0.55;
      if (boots) return t > 0.82 || (t < 0.2 && low) || (low && Math.sin(k / 18 * Math.PI) < 0.3) ? acc : main;
      return t > 0.9 || (t < 0.12 && low) ? acc : main;
    }, true);
    // laces across the instep
    const laceRows = boots ? [0.46, 0.53, 0.6, 0.67] : [0.48, 0.56, 0.64];
    laceRows.forEach((t, r) => {
      for (const dir of [-1, 1]) loft(2, 8, (j, k) => {
        return upper(at(Math.min(N, Math.max(0, (t + (k / 8 - 0.5) * 0.07 * dir + j * 0.018) * N))), Math.PI * (0.32 + 0.36 * k / 8), 0.0022 + r * 0.0001);
      }, () => lace, false);
    });
    // a side stripe on runners, laid on as its own strip so its edges stay crisp
    if (!boots) for (const a0 of [0.17, 0.83]) loft(2, 12, (j, k) => upper(at((0.16 + 0.52 * k / 12) * N), Math.PI * (a0 + (a0 < 0.5 ? 1 : -1) * (0.09 * (k / 12) ** 2 + j * 0.055 * (1 - 0.6 * k / 12))), 0.0018), () => acc, false);
    // the collar round the ankle
    const ankle = leg.filter((i) => F.s[i] < M.ankle + 0.02);
    const pivotY = P[(D.NB + D.pointIndex['pivot:foot.' + (side > 0 === NP0[(D.NB + D.pointIndex['pivot:foot.L']) * 3] > 0 ? 'L' : 'R')]) * 3 + 1];
    const yTop = pivotY + (boots ? 0.066 : 0.008), yLow = ground + 0.042, ROWS = 6, BINS = 24;
    const rings = [];
    for (let j = 0; j < ROWS; j++) {
      const y = yLow + (yTop - yLow) * j / (ROWS - 1);
      let near = []; for (let w = 0.012; near.length < 12 && w < 0.09; w += 0.008) near = leg.filter((i) => Math.abs(P[i * 3 + 1] - y) < w && Math.abs(U(i)) < 0.14 && F.s[i] < M.ball - 0.02);
      let cu = 0, cv = 0; const eu = ankle.filter((i) => Math.abs(P[i * 3 + 1] - Math.max(y, pivotY)) < 0.03);
      for (const i of eu) { cu += U(i); cv += V(i); } cu /= eu.length || 1; cv /= eu.length || 1;
      const R = new Array(BINS).fill(0);
      for (const i of near) { const du = U(i) - cu, dv = V(i) - cv, b = Math.floor((Math.atan2(dv, du) / (2 * Math.PI) + 0.5) * BINS) % BINS; R[b] = Math.max(R[b], Math.hypot(du, dv)); }
      for (let b = 0; b < BINS; b++) R[b] = Math.max(0.038, Math.min(0.058, R[b] || R[(b + 1) % BINS] || R[(b + BINS - 1) % BINS] || 0.045));
      for (let it = 0; it < 3; it++) { const c = R.slice(); for (let b = 0; b < BINS; b++) R[b] = (c[(b + BINS - 1) % BINS] + 2 * c[b] + c[(b + 1) % BINS]) / 4; }
      rings.push({ y, cu, cv, R });
    }
    const collar = (j, k, extra, dy = 0) => {
      const g = rings[j], a = (k / BINS - 0.5) * 2 * Math.PI, r = g.R[k % BINS] + extra;
      const dip = !boots && j === ROWS - 1 ? -0.012 * Math.max(0, 1 - Math.abs(Math.abs(a) - Math.PI / 2) * 1.4) : 0;
      return [g.cu + Math.cos(a) * r, g.cv + Math.sin(a) * r, g.y + dy + dip];
    };
    loft(ROWS, BINS, (j, k) => collar(j, k, 0.004), (j, k) => (boots && Math.abs(k / BINS - 0.5) > 0.4 && j < 3 ? acc : main), false);
    // the padded lip
    const lip = [[0.004, 0], [0.0075, 0.004], [0.0055, 0.008], [0.001, 0.006], [-0.001, -0.004]];
    loft(lip.length, BINS, (j, k) => collar(ROWS - 1, k, lip[j][0], lip[j][1]), (j) => (j > 2 ? lining : boots ? acc : main), false);
    // skin every new vertex like the closest point of the foot and lower leg
    for (let v = src.length; v < pos.length / 3; v++) {
      let best = leg[0], bd = 1e9;
      for (const i of leg) { const dx = P[i * 3] - pos[v * 3], dy = P[i * 3 + 1] - pos[v * 3 + 1], dz = P[i * 3 + 2] - pos[v * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
      src.push(best);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const si = new Uint16Array(src.length * 4), sw = new Float32Array(src.length * 4);
  src.forEach((b, k) => { for (let j = 0; j < 4; j++) { si[k * 4 + j] = D.skinI[b * 4 + j]; sw[k * 4 + j] = D.skinW[b * 4 + j] / 255; } });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return [{ geo: g, name: 'shoes', rough: boots ? 0.7 : 0.8 }];
}
