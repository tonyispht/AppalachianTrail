// What covers the body: skin, clothes, hats and hair, each described as a region of the body surface
// (a signed function, > 0 inside) plus a painter for its texture.
import { people } from './body.js';
import { fbm3, vnoise3, hash3, smooth, clamp01, rgb, mix3 } from './noise.js';
import { pattern } from './patterns.js';

// garments that share another garment's cut
export const BASE_BOTTOM = { runshorts: 'shorts', baggy: 'shorts', kilt: 'shorts', capri: 'pants', cargo: 'pants' };
export const baseBottom = (k) => BASE_BOTTOM[k] || k;

const SX = (i) => people().neutral[i * 3], SY = (i) => people().neutral[i * 3 + 1], SZ = (i) => people().neutral[i * 3 + 2];
const F = () => people().feat;

/* ---------- landmarks on the neutral body ---------- */
export function marks() {
  const f = F(), L = f.L, A = L.marks[2], G = L.marks[4];
  return {
    L, elbow: A[1], wrist: A[2], tip: A[3], knee: G[1], ankle: G[2], ball: G[3], toe: G[4],
    hemY: L.hips.y - 0.075, waistY: L.hips.y + 0.115, neckY: L.neck.y, chestY: L.chest.y, eyeY: (L.eyeL.y + L.eyeR.y) / 2
  };
}

// head-local coordinates: q relative to the skull centre, θ round the head (0 = face, ±π = back)
function headQ(x, y, z, M) { const L = M.L; return { qx: x, qy: y - L.skull.y, qz: z - L.skull.z, th: Math.atan2(x, z - L.skull.z) }; }

/* ---------- regions ---------- */
// each takes the vertex/texel's neutral data: x y z, chain c, limb distance s, angle round the limb a
export function region(kind, look, M) {
  const top = look.top?.kind || 'shell', bot = look.bottom?.kind || 'pants', shoe = look.shoes?.kind || 'boots';
  switch (kind) {
    case 'top': {
      const sleeve = { shell: M.wrist - 0.012, fleece: M.wrist - 0.015, hoody: M.wrist + 0.004, tee: M.elbow * 0.48, tank: -1, buttonup: M.wrist - 0.004, longsleeve: M.wrist + 0.002, crop: M.elbow * 0.48 }[top];
      const collar = { shell: 0.055, fleece: 0.045, hoody: 0.035, tee: -0.035, tank: -0.045, buttonup: 0.042, longsleeve: -0.03, crop: -0.035 }[top];
      const hem = M.L.hips.y + { shell: -0.065, fleece: -0.045, hoody: -0.03, tee: -0.01, tank: -0.005, buttonup: -0.045, longsleeve: -0.02, crop: 0.1 }[top];
      return (x, y, z, c, s, a) => {
        if (c === 0 || c >= 4) {
          let f = y - hem;
          if (top === 'tank' && y > M.chestY - 0.03) f = Math.min(f, 0.12 - Math.abs(x) + (M.chestY + 0.1 - y) * 0.55 + (z > 0 ? 0 : 0.015));      // straps over the shoulders, armholes curving out to the armpit
          if ((top === 'tee' || top === 'tank' || top === 'crop' || top === 'longsleeve') && z > 0) f = Math.min(f, (M.neckY - 0.06 - y) + Math.abs(x) * 0.6);
          return c >= 4 ? Math.min(f, 0.25 - s) : f;
        }
        if (c === 1) { let f = M.neckY + collar - y; if (z > 0.02 && top !== 'shell') f = Math.min(f, M.neckY + collar - 0.025 - y + Math.abs(x) * 0.5); return f; }
        if (sleeve < 0) return -1;
        return sleeve - s;
      };
    }
    case 'bottom': {
      const cuff = { pants: M.ankle + 0.005, cargo: M.ankle + 0.005, convertible: M.ankle + 0.005, leggings: M.ankle - 0.01, shorts: M.knee * 0.62, runshorts: M.knee * 0.4, baggy: M.knee * 0.97, kilt: M.knee * 0.99, capri: M.knee + (M.ankle - M.knee) * 0.58 }[bot];
      if (bot === 'kilt') return (x, y, z, c) => c === 0 ? Math.min(M.waistY - y, y - (M.waistY - 0.07)) : -1;       // just a waistband under the skirt; the legs stay bare
      return (x, y, z, c, s) => c >= 4 ? Math.min(cuff - s, M.waistY - y) : c === 0 ? M.waistY - y : -1;
    }
    case 'shoes': {
      const h = shoe === 'boots' ? 0.135 : 0.045;
      return (x, y, z, c, s, a) => c >= 4 ? s - (M.ankle - h + (shoe === 'runners' ? Math.max(0, -Math.cos(a)) * 0.025 : 0)) : -1;
    }
    case 'socks': return (x, y, z, c, s) => c >= 4 ? s - (M.ankle - (baseBottom(look.bottom?.kind) === 'shorts' ? 0.14 : 0.1)) : -1;
    case 'gaiters': return (x, y, z, c, s) => c >= 4 ? Math.min(s - (M.ankle - 0.19), M.ankle + 0.035 - s) : -1;
    case 'gloves': return (x, y, z, c, s) => (c === 2 || c === 3) ? Math.min(s - (M.wrist - 0.025), M.wrist + (M.tip - M.wrist) * 0.5 - s) : -1;
    case 'bandana': return (x, y, z, c) => c === 1 || c === 0 ? Math.min(y - (M.neckY - 0.015), M.neckY + 0.035 - y) : -1;
    case 'hat': {
      const k = look.hat?.kind;
      return (x, y, z, c) => {
        if (c !== 1) return -1;
        const { qx, qy, qz } = headQ(x, y, z, M);
        if (Math.abs(qx) > 0.083) return -1;                               // ears stay out
        if (k === 'headband') return Math.min(qy - (-0.03 + 0.2 * qz), 0.032 + 0.2 * qz - qy);
        const line = k === 'outdoor76' ? -0.04 + 0.2 * qz : k === 'beanie' ? -0.022 + 0.2 * qz : k === 'bucket' ? -0.012 + 0.22 * qz : -0.006 + 0.28 * qz;
        return qy - line;
      };
    }
    case 'hair': {
      const hs = look.hair?.style, recede = look.sex === 'm' && hs !== 'afro' ? smooth(35, 75, look.age) * 0.02 : 0, bald = hs === 'bald';
      return (x, y, z, c) => {
        if (c !== 1 || bald) return -1;
        const { qx, qy, qz, th } = headQ(x, y, z, M), at = Math.abs(th);
        if (hs === 'mohawk' && Math.abs(qx) > 0.045) return -1;
        // hairline height round the head as a smooth curve: a rounded forehead line, down past the temples
        // to the sideburn in front of the ear, up and over the ear, then down behind it to a low nape
        const ss = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
        const fem = look.sex === 'f' ? 1 : 0;
        let line = 0.03 - 0.008 * (1 - ss(0, 0.45, at)) + recede * (1 - ss(0.2, 0.9, at)) + 0.01 * ss(0.3, 0.75, at);   // an arched forehead line, higher at the corners
        line -= (0.058 + fem * 0.01 + (hs === 'afro' || hs === 'curly' ? 0.02 : 0)) * ss(0.75, 1.3, at);                                               // temples down to the sideburn
        line += 0.05 * ss(1.3, 1.5, at) * (1 - ss(1.85, 2.1, at));                                     // up and round the ear
        line -= 0.045 * ss(2.0, 2.9, at);                                                               // down to the nape
        if (at > 1.3 && at < 2.1 && Math.abs(qx) > 0.074 && qy < 0.03) return Math.min(qy - line, 0.074 - Math.abs(qx));   // never over the ear itself
        return qy - line;
      };
    }
    case 'beard': {
      const st = look.beard?.style || 'none', L = M.L;
      return (x, y, z, c) => {
        if (c !== 1 || st === 'none') return -1;
        const { qz } = headQ(x, y, z, M);
        if (qz < -0.01 + (y - L.mouth.y) * -0.4) return -1;
        const lip = Math.hypot(x / 0.027, (y - L.mouth.y) / 0.0085) - 1;
        if (st === 'mustache') return Math.min(0.011 - Math.abs(y - (L.mouth.y + 0.011)) - Math.max(0, Math.abs(x) - 0.026) * 0.6, lip * 0.02, L.nose.y - 0.016 - y);
        const cheek = L.nose.y - 0.008 + Math.abs(x) * 0.15 - y;
        const under = y - (M.neckY + 0.03);
        return Math.min(cheek, under, lip * 0.012 + 0.002, 0.078 - Math.abs(x));
      };
    }
  }
  return () => -1;
}

/* ---------- painting helpers ---------- */
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
function shade(o, c, k) { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; }
const blend = (o, c, t) => { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; };

/* ---------- skin ---------- */
export function skinPainter(look, M, tattoos) {
  const L = M.L, base = rgb(look.skin || '#c69072'), red = [178, 70, 62], hairC = rgb(look.hair?.color || '#3a2a1e');
  const old = smooth(45, 85, look.age), kid = 1 - smooth(12, 18, look.age);
  const brow = mix3(mix3(hairC, [40, 30, 24], 0.25), [190, 190, 186], (look.hair?.grey || 0) * 0.8);
  const lipC = mix3(mix3(base, red, 0.38), [120, 60, 60], look.sex === 'f' ? 0.12 : 0.05), dark = lum(base) < 110;
  const beardRegion = region('beard', { ...look, beard: { style: 'full' } }, M);
  const bs = look.beard?.style || 'none', stub = bs === 'stubble' ? 0.8 : bs === 'none' ? (look.sex === 'm' && look.age > 17 ? 0.25 : 0) : 0.6;
  const freck = look.freckles || 0;
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i], c = T.ch[i];
    shade(o, base, 1);
    { const l = (o[0] + o[1] + o[2]) / 3; o[0] += (l - o[0]) * 0.12; o[1] += (l - o[1]) * 0.12; o[2] += (l - o[2]) * 0.12; }
    const n1 = fbm3(x * 9, y * 9, z * 9, 3), n2 = vnoise3(x * 60, y * 60, z * 60);
    const k = 0.93 + (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.05;
    o[0] *= k; o[1] *= k; o[2] *= k * 0.99;
    if (c <= 3 && hash3(x * 1400, y * 1400, z * 1400) > 0.86) shade(o, o, 0.94);                       // pores
    if (c <= 3) { const m = vnoise3(x * 25, y * 25, z * 25); o[0] *= 0.97 + m * 0.06; o[1] *= 1.01 - m * 0.04; }   // faint mottling
    // blood close to the surface
    let flush = 0;
    if (c === 1) {
      const ch = Math.min(Math.hypot(Math.abs(x) - 0.042, y - (L.nose.y - 0.005), (z - L.nose.z + 0.04) * 0.7), 1) ;
      flush += (1 - smooth(0.012, 0.04, ch)) * 0.35;
      flush += (1 - smooth(0.004, 0.02, Math.hypot(x, y - L.nose.y, z - L.nose.z))) * 0.3;
      if (Math.abs(x) > 0.072) flush += 0.25;                                 // ears
    }
    if (c >= 2 && c <= 3 && T.s[i] > M.wrist) flush += 0.12 + smooth(M.wrist + 0.06, M.tip, T.s[i]) * 0.15;
    if (c >= 4 && T.s[i] > M.knee - 0.04 && T.s[i] < M.knee + 0.04 && T.ca[i] > 0.5) flush += 0.15;
    blend(o, red, Math.min(0.3, flush * (dark ? 0.3 : 0.55)));
    if (c === 1) {
      // lips
      const dl = Math.hypot(x / 0.026, (y - L.mouth.y - 0.001) / (0.0085 + Math.max(0, 0.012 - Math.abs(x)) * 0.25));
      if (z > L.mouth.z - 0.02) blend(o, lipC, (1 - smooth(0.75, 1.05, dl)) * 0.85);
      if (z > L.mouth.z - 0.02 && Math.abs(y - L.mouth.y) < 0.0012 && Math.abs(x) < 0.024) shade(o, o, 0.55);
      // eyebrows
      for (const e of [L.eyeL, L.eyeR]) {
        const dx = (x - e.x) * Math.sign(e.x), u = dx / 0.026;
        if (u > -0.75 && u < 1.1 && z > e.z - 0.03) {
          const arc = e.y + 0.0185 + 0.0045 * Math.cos(u * 1.4) + (u < -0.4 ? (u + 0.4) * 0.006 : 0);
          const th = (look.sex === 'f' ? 0.0022 : 0.0034) * (1 - Math.max(0, u - 0.2) * 0.7) * (1 - kid * 0.3) * (u < -0.5 ? 1 + (u + 0.5) * 1.2 : 1);
          const d = Math.abs(y - arc + (u < 0 ? 0.0006 : 0)) - th;
          const strand = hash3(x * 4000, y * 900 + x * 2000, z * 100);
          if (d < 0.0015) blend(o, brow, (1 - smooth(-0.0012, 0.0015, d)) * (strand > 0.35 ? 0.75 : 0.25));
        }
        // lid shadow and lash line
        const r = Math.hypot(x - e.x, (y - e.y) * 1.25), front = z - e.z;
        if (front > -0.012) {
          if (r < 0.0175 && y > e.y - 0.004) shade(o, o, 0.86 - (1 - smooth(0.0125, 0.0165, r)) * (y > e.y + 0.001 ? 0.45 : 0.1));
          if (y < e.y - 0.006 && r < 0.022) shade(o, o, 0.95 - old * 0.06);
          if (r < 0.0195 && r > 0.0152 && y > e.y - 0.002) shade(o, o, 0.62);                    // lash line
        }
        // crow's feet and a softer under-eye with age
        if (old > 0 && dx > 0.016 && dx < 0.03 && Math.abs(y - e.y) < 0.012) shade(o, o, 1 - old * 0.12 * Math.max(0, Math.sin((y - e.y + dx * 0.4) * 1400)));
      }
      for (const sx of [-1, 1]) { const nd = Math.hypot(x - sx * 0.0085, (y - (L.nose.y - 0.0075)) * 1.3, (z - L.nose.z - 0.004) * 1.2); if (nd < 0.0042) shade(o, o, 0.5 + nd * 90); }   // nostrils
      // forehead lines, smile lines
      if (old > 0 && y > M.eyeY + 0.032 && y < M.eyeY + 0.06 && Math.abs(x) < 0.04 && z > L.skull.z + 0.05) shade(o, o, 1 - old * 0.1 * Math.max(0, Math.sin(y * 1100 + vnoise3(x * 40, 0, 0) * 3)) ** 4);
      const nl = Math.abs(Math.abs(x) - (0.02 + (L.nose.y - y) * 0.45));
      if (old > 0.1 && y < L.nose.y - 0.005 && y > L.mouth.y - 0.01 && z > L.mouth.z - 0.03) shade(o, o, 1 - old * 0.13 * (1 - smooth(0, 0.0025, nl)));
      // stubble
      const bf = beardRegion(x, y, z, 1);
      if (stub > 0 && bf > -0.004) {
        const dots = hash3(x * 2600, y * 2600, z * 2600), shadowK = 0.5 + 0.5 * vnoise3(x * 300, y * 300, z * 300);
        blend(o, mix3(hairC, [30, 26, 24], 0.5), stub * smooth(-0.004, 0.008, bf) * (dots > 0.55 ? 0.55 : 0.12) * shadowK * (look.sex === 'm' ? 1 : 0));
      }
    }
    // age spots and freckles
    if (old > 0.2 && (c === 1 || c === 2 || c === 3) && vnoise3(x * 140, y * 140, z * 140) > 0.82) blend(o, [120, 80, 55], old * 0.25);
    if (freck > 0 && (c === 1 && z > L.skull.z || c <= 3 && T.ny[i] > -0.2) && hash3(x * 700, y * 700, z * 700) > 1 - freck * 0.22) blend(o, mix3(base, [120, 60, 30], 0.55), 0.5);
    // tattoos
    for (const t of tattoos) t(i, T, o);
    o[0] = Math.min(255, o[0]); o[1] = Math.min(255, o[1]); o[2] = Math.min(255, o[2]);
  };
}

/* ---------- tattoos ---------- */
export const TATTOO_SPOTS = {
  forearmL: { label: 'Left forearm', c: 2, s: [0.62, 0.92], a: 1.35, w: 1.7 }, forearmR: { label: 'Right forearm', c: 3, s: [0.62, 0.92], a: 1.35, w: 1.7 },
  upperL: { label: 'Left upper arm', c: 2, s: [0.28, 0.72], a: 1.57, w: 1.7 }, upperR: { label: 'Right upper arm', c: 3, s: [0.28, 0.72], a: 1.57, w: 1.7 },
  calfL: { label: 'Left calf', c: 4, s: [0.6, 0.86], a: 2.4, w: 1.5 }, calfR: { label: 'Right calf', c: 5, s: [0.6, 0.86], a: 2.4, w: 1.5 },
  handL: { label: 'Back of left hand', c: 2, s: [0.1, 0.62], a: 0, w: 1.6 }, handR: { label: 'Back of right hand', c: 3, s: [0.1, 0.62], a: 0, w: 1.6 },
  neck: { label: 'Side of neck', c: 1, neck: true }
};
export const TATTOOS = { mountains: 'Mountains', compass: 'Compass', pine: 'Pine tree', paw: 'Bear paw', wave: 'Wave', moon: 'Moon and stars', rose: 'Rose', feather: 'Feather', band: 'Arm band', script: 'Wander', spiral: 'Hypno spiral' };
const inks = new Map();
function inkMask(design) {
  if (inks.has(design)) return inks.get(design);
  const R = 128, c = document.createElement('canvas'); c.width = c.height = R;
  const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#000'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round';
  const P = (pts, close) => { g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
  switch (design) {
    case 'mountains': P([[8, 100], [40, 44], [58, 70], [80, 28], [120, 100]], true); g.stroke(); P([[66, 50], [80, 28], [94, 50], [86, 46], [80, 52], [73, 46]], true); g.fill(); g.beginPath(); g.arc(30, 30, 9, 0, 7); g.stroke(); break;
    case 'compass': g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); P([[64, 10], [74, 64], [64, 118], [54, 64]], true); g.stroke(); P([[64, 10], [74, 64], [54, 64]], true); g.fill(); P([[10, 64], [64, 56], [118, 64], [64, 72]], true); g.stroke(); break;
    case 'pine': P([[64, 6], [96, 50], [80, 50], [106, 84], [84, 84], [112, 112], [16, 112], [44, 84], [22, 84], [48, 50], [32, 50]], true); g.fill(); g.fillRect(58, 108, 12, 16); break;
    case 'paw': g.beginPath(); g.ellipse(64, 82, 30, 25, 0, 0, 7); g.fill(); for (const [x, y] of [[26, 46], [48, 30], [80, 30], [102, 46]]) { g.beginPath(); g.ellipse(x, y, 11, 14, 0, 0, 7); g.fill(); } break;
    case 'wave': g.lineWidth = 6; g.beginPath(); g.moveTo(6, 96); g.bezierCurveTo(30, 96, 30, 30, 70, 26); g.bezierCurveTo(108, 24, 116, 64, 88, 72); g.bezierCurveTo(70, 76, 66, 56, 80, 52); g.stroke(); P([[6, 110], [122, 110]]); g.stroke(); break;
    case 'moon': g.beginPath(); g.arc(56, 64, 40, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(76, 52, 36, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; for (const [x, y, r] of [[100, 92, 7], [104, 30, 5], [86, 112, 4]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? r * 0.4 : r; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); } g.fill(); } break;
    case 'rose': g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(64, 46, 10 + k * 8, k, k + 4.2); g.stroke(); } P([[64, 82], [62, 124]]); g.stroke(); g.beginPath(); g.ellipse(46, 100, 14, 6, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(80, 108, 13, 6, 0.5, 0, 7); g.fill(); break;
    case 'feather': g.beginPath(); g.ellipse(64, 60, 20, 54, 0.3, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { P([[64 - 30, 20 + k * 11], [64 + 2 - k * 1.5, 30 + k * 10]]); g.stroke(); } g.globalCompositeOperation = 'source-over'; g.lineWidth = 3; P([[78, 8], [46, 124]]); g.stroke(); break;
    case 'band': g.fillRect(0, 44, R, 10); g.fillRect(0, 74, R, 10); for (let x = 0; x < R; x += 16) { P([[x, 56], [x + 8, 72], [x + 16, 56]]); g.stroke(); } break;
    case 'spiral': g.lineWidth = 5; g.beginPath(); for (let k = 0; k <= 280; k++) { const t = (k / 280) * 6.5 * Math.PI, r = 3 + t * 2.75; k ? g.lineTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r) : g.moveTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r); } g.stroke(); break;
    case 'script': g.font = 'italic bold 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Wander', 64, 64); break;
  }
  const d = g.getImageData(0, 0, R, R).data, a = new Uint8Array(R * R); for (let k = 0; k < R * R; k++) a[k] = d[k * 4 + 3];
  const m = { R, a }; inks.set(design, m); return m;
}
export function inkIcon(design) {
  const m = inkMask(design), c = document.createElement('canvas'); c.width = c.height = m.R;
  const g = c.getContext('2d'), img = g.createImageData(m.R, m.R);
  for (let k = 0; k < m.R * m.R; k++) { img.data[k * 4] = 31; img.data[k * 4 + 1] = 42; img.data[k * 4 + 2] = 51; img.data[k * 4 + 3] = m.a[k]; }
  g.putImageData(img, 0, 0); return c;
}
export function tattooPainters(look, M) {
  const out = [], kid = look.age < 16;
  for (const t of look.tattoos || []) {
    const spot = TATTOO_SPOTS[t.at], mk = t.design && inkMask(t.design);
    if (!spot || !mk || kid) continue;
    const ink = rgb(t.ink || '#1f2a33'), fade = 0.9 - smooth(35, 85, look.age) * 0.2;
    const wide = t.design === 'band';
    if (spot.neck) {
      out.push((i, T, o) => {
        if (T.ch[i] !== 1) return; const x = T.x[i], y = T.y[i], z = T.z[i];
        if (x > -0.03 || T.nx[i] > -0.3) return;
        const u = (z - (M.L.neck.z - 0.045)) / 0.07, v = 1 - (y - (M.neckY - 0.03)) / 0.07; if (u < 0 || u > 1 || v < 0 || v > 1) return;
        const k = mk.a[Math.floor(v * mk.R) * mk.R + Math.floor(u * mk.R)] / 255; if (k > 0) blend(o, ink, k * fade);
      });
      continue;
    }
    let a0, a1, b0, b1;
    if (t.at.startsWith('forearm')) { b0 = M.elbow + (M.wrist - M.elbow) * 0.18; b1 = M.elbow + (M.wrist - M.elbow) * 0.85; }
    else if (t.at.startsWith('upper')) { b0 = M.elbow * 0.25; b1 = M.elbow * 0.8; }
    else if (t.at.startsWith('calf')) { b0 = M.knee + (M.ankle - M.knee) * 0.12; b1 = M.knee + (M.ankle - M.knee) * 0.6; }
    else { b0 = M.wrist + 0.012; b1 = M.wrist + (M.tip - M.wrist) * 0.42; }
    const half = wide ? Math.PI : spot.w / 2;
    a0 = spot.a - half; a1 = spot.a + half;
    out.push((i, T, o) => {
      if (T.ch[i] !== spot.c) return;
      const s = T.s[i]; if (s < b0 || s > b1) return;
      let a = Math.atan2(T.sa[i], T.ca[i]);
      if (wide) a = (a + Math.PI * 2) % (Math.PI * 2) - Math.PI; else { let d = a - spot.a; d = Math.atan2(Math.sin(d), Math.cos(d)); a = spot.a + d; }
      const u = (a - a0) / (a1 - a0), v = (s - b0) / (b1 - b0); if (u < 0 || u > 1) return;
      const px = Math.floor(u * mk.R), py = Math.floor((wide ? (v * 2.2 - 0.6) : v) * mk.R); if (py < 0 || py >= mk.R) return;
      const k = mk.a[py * mk.R + (wide ? px * 3 % mk.R : px)] / 255; if (k > 0) blend(o, ink, k * fade);
    });
  }
  return out;
}

/* ---------- fabrics ---------- */
// panels, seams, zips, pockets and wear, all from where the texel sits on the body
export function topPainter(look, M) {
  const t = look.top || {}, kind = t.kind || 'shell', main = rgb(t.color || '#b8572e'), acc = rgb(t.accent || t.color || '#4f6577'), pat = t.pattern && t.pattern !== 'none' ? t.pattern : null;
  const zipC = mix3(main, [20, 20, 22], 0.75), L = M.L;
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i], c = T.ch[i], s = T.s[i];
    let col = main, seam = 0;
    if (kind === 'shell' || kind === 'fleece') {
      // shoulder yoke and lower sleeves in the second colour, like most hiking jackets
      const yoke = M.chestY + 0.072 + (z > 0 ? -0.004 : 0.012);
      const onArm = c === 2 || c === 3;
      const dS = Math.hypot(Math.abs(x) - L.shoulderL.x, y - L.shoulderL.y, z - L.shoulderL.z);
      // soft edges between panels: the boundary is drawn, not snapped to texels
      let k = (c === 0 || c === 1) ? Math.max(smooth(-0.003, 0.003, y - yoke), smooth(0.003, -0.003, dS - 0.085)) : onArm ? Math.max(smooth(0.003, -0.003, s - 0.085), smooth(-0.003, 0.003, y - yoke)) : 0;
      if (onArm) k = Math.max(k, smooth(M.elbow - 0.033, M.elbow - 0.027, s));
      if (c === 0 && kind === 'shell') k = Math.max(k, smooth(0.117, 0.123, Math.abs(x)) * smooth(yoke - 0.017, yoke - 0.023, y));
      col = mix3(main, acc, k);
      if (c === 0 || c === 1) seam = Math.max(seam, 1 - smooth(0, 0.0025, Math.abs(y - yoke)));
      if (onArm) seam = Math.max(seam, 1 - smooth(0, 0.003, Math.abs(s - (M.elbow - 0.03))));
    }
    if (pat) col = pattern(pat, T, i, main, acc, M);
    if (kind === 'hoody' || kind === 'tee' || kind === 'tank' || kind === 'buttonup' || kind === 'longsleeve' || kind === 'crop') {
      const h = vnoise3(x * 400, y * 90, z * 400); col = mix3(col, [255, 255, 255], (h - 0.5) * 0.12);
    }
    shade(o, col, 1);
    // fabric weave and soft dirt toward the hem
    const n = fbm3(x * 14, y * 14, z * 14, 3);
    shade(o, o, 0.9 + n * 0.16);
    if (kind === 'fleece') shade(o, o, 0.92 + vnoise3(x * 300, y * 300, z * 300) * 0.12);
    if (c === 0 && y < M.hemY + 0.04) shade(o, o, 0.9 + smooth(M.hemY, M.hemY + 0.04, y) * 0.1);
    // front zip
    const zipTop = kind === 'shell' || kind === 'fleece' ? 1 : 0;
    if (zipTop && z > 0 && Math.abs(x) < 0.0042 && (c === 0 || c === 1)) {
      const teeth = Math.abs(x) < 0.0016 ? (Math.sin(y * 3200) > 0 ? 0.7 : 0.95) : 1;
      blend(o, zipC, Math.abs(x) < 0.0016 ? 0.7 : 0.35); shade(o, o, teeth);
    }
    if (kind === 'fleece' && z > 0 && Math.abs(x) > 0.006 && Math.abs(x) < 0.008 && y > M.chestY) shade(o, o, 0.8);
    // chest pocket zip on the left and a small logo on the right
    if (kind === 'shell' && c === 0 && z > 0) {
      const u = x - 0.05, v = y - (M.chestY + 0.02);
      if (u > 0 && u < 0.05 && Math.abs(v - u * 0.9) < 0.0022) blend(o, zipC, 0.8);
      if (Math.abs(x + 0.065) < 0.008 && Math.abs(y - (M.chestY + 0.04)) < 0.0035) blend(o, [235, 232, 220], 0.5);
    }
    // seams down the sides and the underside of the sleeves
    if (c === 0 && Math.abs(Math.abs(x) - 0.15) < 0.002 && y < M.chestY + 0.02 && kind !== 'shell') seam = 0.6;
    if ((c === 2 || c === 3) && Math.abs(T.ca[i] + 1) < 0.004) seam = 0.6;
    // cuffs, collar and hem bands
    if ((c === 2 || c === 3) && kind !== 'tank') { const sl = kind === 'tee' ? M.elbow * 0.48 : M.wrist - 0.012; if (s > sl - 0.022) shade(o, o, kind === 'fleece' ? 0.8 : 0.86); }
    if (c === 1) shade(o, o, 0.92);
    if (c === 0 && y < M.hemY + 0.018) shade(o, o, 0.88);
    if (seam) shade(o, o, 1 - seam * 0.3);
    // hood bunched at the back of the neck
    if (kind === 'buttonup' && z > 0 && (c === 0 || c === 1)) {                       // button placket, buttons and two chest pockets
      if (Math.abs(x) < 0.0045) shade(o, o, 0.78);
      if (Math.abs(x) < 0.0016 && Math.abs(((y * 95) % 1) - 0.5) < 0.18 && y > M.hemY + 0.05) blend(o, [235, 232, 220], 0.7);
      for (const px of [-0.075, 0.075]) { const du = Math.abs(x - px), dv = y - (M.chestY + 0.02); if (du < 0.036 && dv > -0.05 && dv < 0.05 && (du > 0.033 || dv < -0.047 || dv > 0.047)) shade(o, o, 0.8); }
    }
    if (kind === 'hoody' && c === 1 && z < L.neck.z) shade(o, o, 0.9 + vnoise3(x * 200, y * 200, 0) * 0.1);
  };
}
export function bottomPainter(look, M) {
  const b = look.bottom || {}, kind0 = b.kind || 'pants', kind = baseBottom(kind0), main = rgb(b.color || '#55583f'), acc = b.pattern && b.pattern !== 'none' ? rgb(b.accent || '#f2c94c') : mix3(main, [20, 20, 20], 0.35), pat = b.pattern && b.pattern !== 'none' ? b.pattern : null, cuffS = { runshorts: M.knee * 0.4, baggy: M.knee * 0.97, kilt: M.knee * 0.99, capri: M.knee + (M.ankle - M.knee) * 0.58 }[kind0];
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i], c = T.ch[i], s = T.s[i], ca = T.ca[i], sa = T.sa[i];
    let col = main;
    if (pat) col = pattern(pat, T, i, main, acc, M);
    // reinforced knees, seat and cuffs
    if (!pat && c >= 4 && kind !== 'shorts' && kind !== 'leggings' && Math.abs(s - M.knee) < 0.085 && ca > 0.2) col = acc;
    if (!pat && c >= 4 && kind === 'pants' && kind0 !== 'capri' && s > M.ankle - 0.06 && ca < -0.2) col = acc;
    shade(o, col, 1);
    shade(o, o, 0.9 + fbm3(x * 12, y * 12, z * 12, 3) * 0.17);
    if (c >= 4) {
      // outer seam and a cargo pocket on each thigh
      if (kind0 !== 'kilt' && (Math.abs(sa - 1) < 0.004 || Math.abs(ca + 1) < 0.003)) shade(o, o, 0.75);
      if (kind0 !== 'runshorts' && kind0 !== 'kilt' && kind !== 'leggings' && sa > 0.55 && s > M.knee * 0.33 && s < M.knee * (kind === 'shorts' ? (kind0 === 'baggy' ? 0.8 : 0.6) : 0.78)) {
        const edge = Math.min(sa - 0.55, s - M.knee * 0.33, M.knee * (kind === 'shorts' ? (kind0 === 'baggy' ? 0.8 : 0.6) : 0.78) - s);
        shade(o, o, edge < 0.006 ? 0.72 : 0.96);
        if (Math.abs(s - M.knee * 0.4) < 0.004) shade(o, o, 0.7);
      }
      if (kind === 'convertible' && Math.abs(s - M.knee * 0.78) < 0.003) shade(o, o, 0.45);
      // cuffs and dust
      const cuff = cuffS ?? (kind === 'shorts' ? M.knee * 0.62 : M.ankle);
      if (s > cuff - 0.02) shade(o, o, 0.85);
      if (s > M.knee) blend(o, [120, 100, 75], smooth(M.knee, M.ankle, s) * 0.18);
      if (kind === 'leggings') shade(o, o, 0.95 + sa * 0.05);
    }
    if (c === 0) {
      if (y > M.waistY - 0.035) shade(o, o, 0.8);                                     // waistband
      if (z > 0 && Math.abs(x - 0.012) < 0.002 && y < M.waistY - 0.035 && y > M.L.hips.y - 0.08) shade(o, o, 0.75); // fly
      for (const bx of [-0.11, -0.04, 0.04, 0.11]) if (Math.abs(x - bx) < 0.004 && y > M.waistY - 0.04) shade(o, o, 0.7);   // belt loops
    }
  };
}
export function shoePainter(look, M) {
  const sh = look.shoes || {}, kind = sh.kind || 'boots', main = rgb(sh.color || '#6b4a30'), acc = rgb(sh.accent || (kind === 'boots' ? '#3a2c22' : '#e0683a'));
  const sole = kind === 'boots' ? [42, 36, 32] : acc, lace = kind === 'boots' ? [150, 90, 60] : [230, 230, 225];
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i], s = T.s[i], ca = T.ca[i];
    const low = y - (M.L.hips.y - 0.87);           // height above the sole of a neutral foot
    let col = main;
    if (kind === 'boots' && s > M.ball - 0.01) col = acc;                         // rubber toe cap
    if (kind === 'boots' && s < M.ankle - 0.07) col = mix3(main, acc, 0.5);       // padded collar
    if (kind === 'runners') { if (low < 0.035) col = mix3(acc, [255, 255, 255], 0.2); else if (vnoise3(x * 500, y * 500, z * 500) > 0.5) col = mix3(main, [255, 255, 255], 0.1); }
    shade(o, col, 1);
    shade(o, o, 0.9 + fbm3(x * 14, y * 14, z * 14, 3) * 0.16);
    if (low < (kind === 'boots' ? 0.022 : 0.016)) shade(o, sole, 1);
    if (low < 0.006) shade(o, o, 0.6);
    // laces up the front
    if (ca > 0.82 && s > M.ankle - (kind === 'boots' ? 0.12 : 0.03) && s < M.ball - 0.03) {
      const zz = Math.abs(((s * 160) % 1) - 0.5) * 2, w = Math.abs(T.sa[i]) * 3;
      if (Math.abs(zz - w) < 0.35) blend(o, lace, 0.9); else if (Math.abs(T.sa[i]) > 0.22 && Math.abs(T.sa[i]) < 0.3) shade(o, o, 0.7);
    }
    blend(o, [110, 92, 70], smooth(0.05, 0.0, low) * 0.25);                       // trail dust
  };
}
export const flatPainter = (hex, rough = 0.1, n = 30) => { const c = rgb(hex); return (i, T, o) => { shade(o, c, 1 - rough + fbm3(T.x[i] * n, T.y[i] * n, T.z[i] * n, 2) * rough * 2); }; };
export function hatPainter(look, M) {
  const h = look.hat || {}, c = rgb(h.color || '#3d3f3a'), kind = h.kind;
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i];
    shade(o, c, 0.92 + fbm3(x * 25, y * 25, z * 25, 3) * 0.16);
    const { qy, qz } = headQ(x, y, z, M);
    if (kind === 'cap') { const a = Math.atan2(x, qz); if (Math.abs(Math.sin(a * 3)) < 0.03 && qy > 0.02) shade(o, o, 0.8); if (qy > 0.088) shade(o, o, 0.75); if (qz < -0.07 && Math.abs(x) < 0.025 && qy < 0.03) shade(o, o, 0.35); }
    if (kind === 'beanie') { shade(o, o, 0.9 + Math.abs(Math.sin(Math.atan2(x, qz) * 60)) * 0.12); if (qy < 0.012 + 0.22 * qz) shade(o, o, 0.88); }
    if (kind === 'headband') { if (hash3(Math.floor(x * 260), Math.floor(y * 260), Math.floor(z * 260)) > 0.975) shade(o, o, 0.4); }
    if (kind === 'bucket') { if (qy < 0.015 + 0.25 * qz) shade(o, o, 0.85); }
    if (kind === 'outdoor76') {                                                    // the Outdoor 76 AT fleece gaiter worn as a hat: sunset sky, fir line, green band with blue lettering, trail diamond
      const a = Math.atan2(x, qz), hh = qy - (-0.04 + 0.2 * qz), sky = smooth(0.04, 0.115, qy);
      let col = mix3(mix3([226, 78, 38], [240, 130, 40], smooth(0.0, 0.6, sky)), [247, 196, 64], smooth(0.55, 1, sky));
      const ridge = 0.036 + 0.012 * Math.sin(a * 7 + 1) + 0.007 * Math.sin(a * 17) + 0.006 * Math.abs(Math.sin(a * 41));
      if (hh < ridge) col = [24, 30, 28];
      if (hh < 0.03) { col = [22, 84, 66]; const L = Math.sin(a * 9) > 0.15 && hh > 0.006 && hh < 0.024; if (L) col = [30, 52, 132]; }
      const dx = Math.abs(a - 0.5) * 0.085, dy = Math.abs(qy - 0.058), dm = dx + dy;     // trail diamond on the front
      if (dm < 0.034) { col = dm < 0.028 ? [238, 238, 232] : [30, 34, 40]; if (dm < 0.028 && dy < 0.026 - dx * 1.6 && dy > dx * 0.7 - 0.012 && dx < 0.014) col = [30, 34, 40]; }
      o[0] = col[0] * (0.92 + fbm3(x * 40, y * 40, z * 40, 2) * 0.12); o[1] = col[1] * (0.92 + fbm3(x * 40, y * 40, z * 40, 2) * 0.12); o[2] = col[2] * (0.92 + fbm3(x * 40, y * 40, z * 40, 2) * 0.12);
    }
  };
}

/* ---------- hair ---------- */
export function hairColor(look) {
  const c = rgb(look.hair?.color || '#3a2a1e'), g = Math.min(1, look.hair?.grey || 0);                       // greying is its own setting, not tied to age
  return mix3(c, [196, 194, 188], g);
}
const TIED = { ponytail: 0.35, bun: 0.5, braids: -0.3, pigtails: 0, topknot: 3, slick: 0.1 };   // where tied hair is pulled to (height of the axis toward the back)
export function hairPainter(look, M, f) {
  const col = hairColor(look), dark = mix3(col, [0, 0, 0], 0.45), lite = mix3(col, [255, 240, 220], 0.22);
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i];
    const v = f(x, y, z, T.ch[i]);
    const { qx, qy, qz } = headQ(x, y, z, M);
    const hs = look.hair?.style, curl = hs === 'afro' || hs === 'curly';
    // strands run away from the crown, or for tied-back styles towards the tie at the back of the head
    const tied = TIED[hs], ax = tied ? [0, tied, -1] : [0, 1, 0.12], al = Math.hypot(...ax);
    const a0 = ax[0] / al, a1 = ax[1] / al, a2 = ax[2] / al, d = qx * a0 + qy * a1 + qz * a2;
    const px = qx - a0 * d, py = qy - a1 * d, pz = qz - a2 * d;                                     // off the axis
    const ang = tied ? Math.atan2(px, py * a2 - pz * a1) : Math.atan2(qx, qz), pol = Math.atan2(Math.hypot(px, py, pz), d);
    const strand = curl ? vnoise3(x * 420, y * 420, z * 420) * 0.6 + vnoise3(x * 1100, y * 1100, z * 1100) * 0.4
      : hs === 'slick' ? vnoise3(qx * 520, qy * 40, qz * 30) * 0.6 + vnoise3(qx * 1400, qy * 80, qz * 60) * 0.4
      : vnoise3(ang * 110, pol * 5, 0) * 0.45 + vnoise3(ang * 330, pol * 12, 3) * 0.35 + 0.2 * vnoise3(x * 60, y * 60, z * 60);
    const k = strand * (0.8 + 0.2 * smooth(-0.002, 0.012, v));                                      // roots a touch darker
    o[0] = dark[0] + (lite[0] - dark[0]) * k; o[1] = dark[1] + (lite[1] - dark[1]) * k; o[2] = dark[2] + (lite[2] - dark[2]) * k;
    o[3] = 255 * clamp01(curl ? smooth(-0.004, 0.006, v) * (0.55 + strand * 0.9) : smooth(-0.01, 0.004, v + (strand - 0.5) * 0.007 + (vnoise3(x * 1400, y * 200, z * 1400) - 0.5) * 0.006) * 1.4);   // a wispy edge, solid inside
  };
}
export function beardPainter(look, M, f) {
  const col = mix3(hairColor(look), [0, 0, 0], 0.1), dark = mix3(col, [0, 0, 0], 0.5);
  return (i, T, o) => {
    const x = T.x[i], y = T.y[i], z = T.z[i], v = f(x, y, z, T.ch[i]);
    const k = vnoise3(x * 500, y * 140, z * 500);
    const st = (look.beard.streak || 0) * smooth(0.045, 0.012, Math.abs(x)) * smooth(M.neckY + 0.08, M.neckY + 0.02, y) * (0.6 + vnoise3(x * 90, y * 30, z * 90) * 0.8);
    o[0] = dark[0] + (col[0] - dark[0]) * k; o[1] = dark[1] + (col[1] - dark[1]) * k; o[2] = dark[2] + (col[2] - dark[2]) * k;
    if (st > 0) { const g = 150 + k * 60; o[0] += (g - o[0]) * Math.min(1, st); o[1] += (g - 4 - o[1]) * Math.min(1, st); o[2] += (g - 12 - o[2]) * Math.min(1, st); }
    o[3] = 255 * clamp01(smooth(-0.002, 0.008, v) * (0.7 + k * 0.6));
  };
}
export const smoothTop = (qy) => smooth(-0.05, 0.07, qy);
export const smoothDown = (v) => clamp01(v);
