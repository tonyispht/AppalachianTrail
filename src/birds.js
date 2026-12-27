// Birds, feather by feather. Every wing is a real arm (shoulder, elbow, wrist, hand) carrying its own primaries, secondaries, coverts and lining, so the same
// wing flaps, glides, brakes and folds against the body. The body is a sleeve of painted feathers from tail to skull whose neck bends, so a perched bird
// sits upright and its head stays level. Same interface as Beast (beast.js): { group, body, info, update(dt, st, camD), dispose() }. Metres, facing +z, +x = its left.
import * as THREE from 'three';
import { atmo } from './sky.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const rgb = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], css = (c, k = 1, a = 1) => `rgba(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0},${a})`;

/* ---------- the species. L: chest to tail root; r: half width of the body; W: one wing, shoulder to tip; ch: depth of the arm wing; T: tail; leg: tarsus; hd: head [half width, half height, half length]
   fing: slotted finger tips (0..1); point: pointed wing (0..1); hz: wing beats a second; amp: how deep; dih: wings held up in a glide; up: how upright it sits (radians) ---------- */
const S = {
  eagle: { L: 0.46, r: 0.105, W: 1.0, ch: 0.30, T: 0.27, tw: 0.06, fan: 0.95, leg: 0.085, hd: [0.047, 0.05, 0.066], beak: [0.066, 0.026, 1], eye: [0.0088, 0xe6d9a0], fing: 1, point: 0.1, hz: 2.6, amp: 0.62, dih: 0.03, up: 1.0, brow: 1, cere: 0xf0b52a, bill: 0xf0b030, foot: 0xe9b52c, claw: 0x15120f, trouser: 0.05,
    back: 0x3a281b, belly: 0x33231a, edge: 0x6a4c34, head: 0xf3efe6, neck: 0.80, tail: 0xf1ede4, flight: 0x2b1e17, under: 0x3a2b22, lining: 0x35251a },
  golden: { L: 0.46, r: 0.102, W: 1.02, ch: 0.29, T: 0.30, tw: 0.06, fan: 0.9, leg: 0.085, hd: [0.045, 0.047, 0.062], beak: [0.056, 0.024, 1], eye: [0.0085, 0x8a5a24], fing: 1, point: 0.12, hz: 2.6, amp: 0.6, dih: 0.14, up: 1.0, brow: 1, cere: 0xe8b93a, bill: 0x2c2b2e, foot: 0xe6b72e, claw: 0x15120f, trouser: 0.055,
    back: 0x46301e, belly: 0x3c291b, edge: 0x7d5a38, head: 0xa8743a, neck: 0.72, tail: 0x3b2a1d, tband: 0x7a675a, flight: 0x33241a, under: 0x54443a, lining: 0x42301f, ubar: 0x33261e },
  redtail: { L: 0.33, r: 0.082, W: 0.62, ch: 0.215, T: 0.20, tw: 0.045, fan: 1.15, leg: 0.075, hd: [0.036, 0.037, 0.047], beak: [0.034, 0.017, 1], eye: [0.0076, 0x6a4420], fing: 0.75, point: 0.1, hz: 3.4, amp: 0.66, dih: 0.1, up: 1.02, brow: 1, cere: 0xd8c65a, bill: 0x33343a, foot: 0xe7c23c, claw: 0x151312, trouser: 0.04,
    back: 0x5e4530, belly: 0xeadfca, edge: 0x9a7d5c, head: 0x6a4a31, neck: 0.80, tail: 0xb4582c, tedge: 0x2b1a12, utail: 0xd9a688, flight: 0x4a3626, under: 0xe6ddcf, lining: 0xe2d3b8, ubar: 0xa99c8c, bar: 0x2f2219, patag: 0x5a4029, bellyband: 0x5b4029, tipdark: 0x3a2f28, mottle: 0xcdb999 },
  peregrine: { L: 0.27, r: 0.07, W: 0.50, ch: 0.148, T: 0.155, tw: 0.036, fan: 0.55, leg: 0.05, hd: [0.032, 0.033, 0.041], beak: [0.022, 0.014, 1], eye: [0.0082, 0x20130c], fing: 0.05, point: 1, hz: 4.6, amp: 0.6, dih: 0.0, up: 1.05, brow: 0.5, cere: 0xf0cd3a, bill: 0x4a5058, foot: 0xf0c832, claw: 0x151312, trouser: 0.034, ring: 0xf0cd3a,
    back: 0x4d5a68, belly: 0xefe6d8, edge: 0x6f7d8c, head: 0x262c34, neck: 0.80, tail: 0x5c6875, tbars: 0x323a44, utail: 0xb9b4ac, flight: 0x3a434e, under: 0xcfc8bc, lining: 0xddd5c6, ubar: 0x5d5f63, bar: 0x2c323a, bellybars: 0x3a3c40, moustache: 1 },
  vulture: { L: 0.38, r: 0.09, W: 0.88, ch: 0.27, T: 0.26, tw: 0.055, fan: 0.6, leg: 0.065, hd: [0.027, 0.028, 0.045], beak: [0.034, 0.013, 0.8], eye: [0.0062, 0x3a2417], fing: 1, point: 0.1, hz: 2.4, amp: 0.55, dih: 0.3, up: 0.8, bald: 0xb03a34, cere: 0xb8453d, bill: 0xe9dfcc, foot: 0xc9a298, claw: 0x2a2624, trouser: 0.035,
    back: 0x241d19, belly: 0x1e1916, edge: 0x4d3f35, head: 0x211b18, neck: 0.90, tail: 0x2b2522, flight: 0x26211e, under: 0xaba59d, lining: 0x1c1715 },
  barred: { L: 0.31, r: 0.105, W: 0.54, ch: 0.225, T: 0.19, tw: 0.05, fan: 0.95, leg: 0.05, hd: [0.082, 0.077, 0.066], beak: [0.026, 0.013, 1], eye: [0.0145, 0x160d09], fing: 0.35, point: 0, hz: 2.9, amp: 0.66, dih: 0.04, up: 1.25, owl: 1, disc: 0xc9bda9, discring: 0x5a4736, rings: 1, bill: 0xe0b544, cere: 0xe0b544, foot: 0xcfc0a4, claw: 0x35302b, trouser: 0.04, feet: 1,
    back: 0x6d5743, belly: 0xe9dfca, edge: 0xddd0b6, head: 0x7a644e, neck: 0.80, tail: 0x5f4b39, tbars: 0xd0c0a4, flight: 0x5a4837, under: 0xd9cdb6, lining: 0xe4d8bf, ubar: 0x7c6a56, bar: 0xc8b797, streaks: 0x5a4531, throatbars: 0x6b553f, headbars: 0xdccfb4 },
  greathorn: { L: 0.34, r: 0.112, W: 0.62, ch: 0.245, T: 0.19, tw: 0.052, fan: 0.95, leg: 0.055, hd: [0.08, 0.072, 0.064], beak: [0.03, 0.016, 1], eye: [0.0155, 0xf0c020], fing: 0.4, point: 0, hz: 2.8, amp: 0.64, dih: 0.03, up: 1.25, owl: 1, disc: 0xb5794a, discring: 0x211711, bill: 0x33302f, cere: 0x4a4542, foot: 0xc9ab7f, claw: 0x1a1715, trouser: 0.045, feet: 1, horns: 0.062,
    back: 0x55432f, belly: 0xcdb48c, edge: 0xa58a65, head: 0x5a4530, neck: 0.80, tail: 0x6a553c, tbars: 0x32261a, flight: 0x574530, under: 0xcbb591, lining: 0xc9ae82, ubar: 0x5c4a35, bar: 0x2f251a, bellybars: 0x4a3826, bib: 0xf4efe4, mottle: 0x2c2218 },
  barnowl: { L: 0.26, r: 0.078, W: 0.50, ch: 0.19, T: 0.12, tw: 0.042, fan: 0.9, leg: 0.075, hd: [0.064, 0.066, 0.052], beak: [0.026, 0.011, 1], eye: [0.0105, 0x120b08], fing: 0.2, point: 0.1, hz: 3.1, amp: 0.7, dih: 0.05, up: 1.3, owl: 1, heart: 1, disc: 0xfaf5ec, discring: 0xa06f3a, bill: 0xeadcc4, cere: 0xeadcc4, foot: 0xd8c8b4, claw: 0x3a332d, trouser: 0.028,
    back: 0xcf9c58, belly: 0xf7f1e4, edge: 0xa9a29a, head: 0xcb9a58, neck: 0.80, tail: 0xdcb57a, tbars: 0x9b7f5a, flight: 0xd0a263, under: 0xf6f1e6, lining: 0xf9f4ea, ubar: 0xd9cbb2, bar: 0x8d7352, dots: 0x4a3a28 },
  raven: { L: 0.28, r: 0.075, W: 0.58, ch: 0.195, T: 0.22, tw: 0.045, fan: 0.75, wedge: 0.35, leg: 0.065, hd: [0.034, 0.035, 0.047], beak: [0.068, 0.019, 0.35], eye: [0.0066, 0x140d0a], fing: 0.7, point: 0.3, hz: 3.4, amp: 0.62, dih: 0.0, up: 0.72, bill: 0x15161a, cere: 0x15161a, foot: 0x17171a, claw: 0x0e0e10, trouser: 0.03, shag: 1, gloss: 1,
    back: 0x14161d, belly: 0x121319, edge: 0x2c3448, head: 0x12141a, neck: 0.80, tail: 0x12141a, flight: 0x14161c, under: 0x23242a, lining: 0x14151b },
  bluejay: { L: 0.125, r: 0.032, W: 0.20, ch: 0.082, T: 0.125, tw: 0.019, fan: 0.7, wedge: 0.18, leg: 0.036, hd: [0.0178, 0.0185, 0.023], beak: [0.025, 0.0078, 0.1], eye: [0.0042, 0x120c08], fing: 0.1, point: 0.1, hz: 6.5, amp: 0.8, dih: 0.02, up: 0.78, crest: 0.032, bill: 0x1c1d20, cere: 0x1c1d20, foot: 0x26262a, claw: 0x1a1a1c, trouser: 0.012,
    back: 0x5f7db8, belly: 0xdfe0e2, edge: 0x7f9ad0, head: 0x5575b8, neck: 0.80, tail: 0x3d72c8, tbars: 0x16203a, ttip: 0xffffff, flight: 0x3a6fcc, under: 0x9a9ca2, lining: 0xc6c8cc, bar: 0x131c34, wtip: 0xffffff, collar: 0x15161c, face: 0xe9e9ea },
  cardinal: { L: 0.108, r: 0.029, W: 0.145, ch: 0.066, T: 0.105, tw: 0.015, fan: 0.55, leg: 0.026, hd: [0.0158, 0.0165, 0.0195], beak: [0.0155, 0.0115, 0.15], eye: [0.0037, 0x160d08], fing: 0.05, point: 0, hz: 8, amp: 0.85, dih: 0.0, up: 0.85, crest: 0.034, bill: 0xf0652c, cere: 0xf0652c, foot: 0x6b3a30, claw: 0x3c241e, trouser: 0.01,
    back: 0xa32a26, belly: 0xd8281f, edge: 0xb8554a, head: 0xdc2a20, neck: 0.80, tail: 0xb52a25, flight: 0x9a2a28, under: 0xc06058, lining: 0xd04038, mask: 0x120d0d }
};
export const BIRDS = Object.keys(S);

/* ---------- plumage: one painted sheet for flight feathers, one for the body, one for the face ---------- */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const tex = (c, k = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (k) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; } return t; };
// cells (4 x 2), feather root at the bottom: 0 primary, 1 secondary, 2 tail, 3 covert; the row above: the same seen from below (3 = lining)
// (the painters stop for breath now and then, so a wild bird can be got ready over many frames)
function* paintFeathers(s) {
  const CW = 256, CH = 512, [c, g] = canvas(CW * 4, CH * 2), F = rgb(s.flight), U = rgb(s.under);
  for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) {
    yield g; const top = row === 0, x0 = k * CW, y0 = row * CH; g.save(); g.beginPath(); g.rect(x0, y0, CW, CH); g.clip(); g.translate(x0, y0);
    let base = top ? [F, F, rgb(s.tail), rgb(s.back)][k] : [U, U, rgb(s.utail || s.tail), rgb(s.lining)][k]; if (!top && k === 2 && !s.utail) base = mix(base, [200, 195, 188], 0.12);
    g.fillStyle = css(base); g.fillRect(0, 0, CW, CH);
    const bar = (col, n, w, a, from = 0.05, to = 0.95) => { for (let i = 0; i < n; i++) { const v = lerp(from, to, (i + 0.5) / n), y = CH * (1 - v), h = CH * (to - from) / n * w; g.fillStyle = css(rgb(col), 1, a); g.beginPath(); g.moveTo(0, y - h * 0.2); g.quadraticCurveTo(CW / 2, y - h * 1.1, CW, y - h * 0.2); g.lineTo(CW, y + h * 0.8); g.quadraticCurveTo(CW / 2, y - h * 0.1, 0, y + h * 0.8); g.fill(); } }, tipBand = (col, a, b, al = 1) => { const G = g.createLinearGradient(0, CH * (1 - a), 0, CH * (1 - b)); G.addColorStop(0, css(rgb(col), 1, 0)); G.addColorStop(0.35, css(rgb(col), 1, al)); G.addColorStop(1, css(rgb(col), 1, al)); g.fillStyle = G; g.fillRect(0, CH * (1 - b), CW, CH * (b - a)); };
    if (k < 2) { if (top && s.bar) bar(s.bar, 7, 0.36, 0.75); if (!top && s.ubar) bar(s.ubar, 7, 0.3, 0.6, 0.1, 0.86); if (!top && s.tipdark) tipBand(s.tipdark, 0.8, 1, 0.9); if (!top && k === 0 && s.fing > 0.5) tipBand(0x2a221d, 0.55, 1, 0.55); if (top && s.wtip) { if (k) { g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH * 0.09); } } if (top) { const G = g.createLinearGradient(0, 0, CW, 0); G.addColorStop(0, css(F, 0.72, 0.6)); G.addColorStop(0.45, css(F, 1, 0)); g.fillStyle = G; g.fillRect(0, 0, CW, CH); } }
    if (k === 2) { if (s.tbars) bar(s.tbars, s.owl ? 6 : 9, 0.34, 0.85); if (s.tband) { bar(s.tband, 3, 0.4, 0.5, 0.25, 0.75); tipBand(0x1f1611, 0.76, 1, 0.8); } if (s.tedge) { tipBand(s.tedge, 0.86, 0.94, top ? 0.95 : 0.5); g.fillStyle = css(mix(rgb(s.tail), [255, 240, 225], 0.5)); g.fillRect(0, 0, CW, CH * 0.05); } if (s.ttip) { g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH * 0.1); } }
    if (k === 3) { const E = rgb(s.edge); if (top) { const G = g.createRadialGradient(CW / 2, CH * 0.62, CW * 0.16, CW / 2, CH * 0.6, CH * 0.62); G.addColorStop(0, css(E, 1, 0)); G.addColorStop(0.62, css(E, 1, 0.1)); G.addColorStop(1, css(E, 1.06, 0.95)); g.fillStyle = G; g.fillRect(0, 0, CW, CH); if (s.bar) bar(s.bar, 3, 0.3, 0.4, 0.2, 0.95); } if (s.mottle) for (let i = 0; i < 60; i++) { g.fillStyle = css(rgb(s.mottle), 1, 0.25); g.fillRect(hash(i, 1) * CW, hash(i, 2) * CH, 20 + hash(i, 3) * 40, 6 + hash(i, 4) * 10); } if (s.wtip && top) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, 0, CW, CH * 0.1); } }
    // barbs: fine strokes running out from the shaft
    for (let i = 0; i < 520; i++) { const y = hash(i, k + row * 7) * CH * 1.15, a = hash(i, 11 + k), side = i & 1 ? 1 : -1, l = CW * (0.3 + 0.25 * hash(i, 5)); g.strokeStyle = a > 0.55 ? css([255, 250, 240], 1, 0.035 + 0.05 * hash(i, 6)) : css([0, 0, 0], 1, 0.05 + 0.09 * hash(i, 8)); g.lineWidth = 1 + hash(i, 9) * 1.6; g.beginPath(); g.moveTo(CW / 2, y); g.quadraticCurveTo(CW / 2 + side * l * 0.6, y - 26, CW / 2 + side * CW / 2, y - 70); g.stroke(); }
    if (k !== 3 || top) { g.strokeStyle = css(mix(base, k === 3 ? [0, 0, 0] : [235, 220, 200], k === 3 ? 0.35 : 0.3), 1, k === 3 ? 0.5 : 0.8); g.lineWidth = k === 3 ? 3 : 5; g.beginPath(); g.moveTo(CW / 2, CH); g.lineTo(CW / 2, CH * 0.05); g.stroke(); }
    { const G = g.createLinearGradient(0, 0, CW, 0); for (const [q, a] of [[0, 0.34], [0.09, 0.05], [0.5, 0], [0.91, 0.05], [1, 0.34]]) G.addColorStop(q, `rgba(0,0,0,${k === 3 ? a * 0.6 : a})`); g.fillStyle = G; g.fillRect(0, 0, CW, CH); }                   // each feather shades the next
    g.restore();
  }
  return tex(c);
}
// the body sleeve: u round it (0.5 = belly), v from the tail root (0) to the face (1). Rows of small feathers, laid from the tail forward like roof tiles
function* paintBody(s) {
  const W = 1024, H = 1024, [c, g] = canvas(W, H), B = rgb(s.back), Y = rgb(s.belly), HD = rgb(s.head), E = rgb(s.edge), nk = s.neck; g.fillStyle = css(B, 0.8); g.fillRect(0, 0, W, H);
  const rows = 54; for (let j = 0; j < rows; j++) {
    yield g;
    const v = (j + 0.5) / rows, fine = v > nk - 0.12, n = fine ? 46 : 32, w = W / n * 1.5, h = H / rows * (fine ? 2.4 : 3.1);
    for (let i = -1; i <= n; i++) {
      const u = (i + (j & 1) * 0.5) / n, x = u * W, y = H * (1 - v), q = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2, r = hash(i + 3, j), r2 = hash(i + 9, j + 40);          // q: 0 on the belly, 1 on the back
      const flank = sm(0.42, 0.62, q + (r - 0.5) * 0.08); let col = mix(Y, B, flank), ed = mix(mix(Y, [70, 50, 30], 0.18), E, flank), streak = 0, bars = 0, sc = null;
      const hood = sm(nk - 0.035, nk + 0.02, v + (r - 0.5) * 0.04); if (s.head !== undefined && !s.bald) { col = mix(col, HD, hood); ed = mix(ed, mix(HD, [255, 255, 255], 0.14), hood); }
      if (s.bellyband && q < 0.62) { const k = sm(0.2, 0.3, v) * sm(0.52, 0.42, v); if (r < k * 0.75) { col = rgb(s.bellyband); ed = Y; } else if (r2 < 0.16 && v > 0.45 && v < nk) { streak = 0.8; sc = rgb(s.bellyband); } if (v > nk - 0.05 && v < nk + 0.1 && q < 0.3) col = mix(col, [246, 240, 228], 0.75); }
      if (s.streaks && q < 0.66 && v < 0.62) { streak = r < 0.62 ? 0.75 + r2 * 0.4 : 0; sc = rgb(s.streaks); } if (s.throatbars && v > 0.6 && v < nk + 0.1 && q < 0.95) { bars = 1; sc = rgb(s.throatbars); } if (s.headbars && v > nk) { bars = 0.8; sc = rgb(s.headbars); }
      if (s.bellybars && q < 0.72 && v < (s.owl ? nk - 0.03 : 0.6)) { bars = 0.9; sc = rgb(s.bellybars); } if (s.bellybars && !s.owl && q < 0.5 && v >= 0.6 && v < nk && r < 0.3) { streak = 0.6; sc = rgb(s.bellybars); } if (s.bib && q < 0.42 && v > nk - 0.13 && v < nk + 0.0) { col = rgb(s.bib); bars = 0; } if (s.dots && q > 0.45 && r < 0.3) { streak = 0.45; sc = rgb(s.dots); } if (s.dots && q < 0.4 && r < 0.12) { streak = 0.35; sc = rgb(s.dots); }
      if (s.mottle && q > 0.5 && r < 0.4) col = mix(col, rgb(s.mottle), 0.45); if (s.collar && v > nk - 0.03 && v < nk + 0.03) col = rgb(s.collar); if (s.face && v > nk + 0.03 && q < 0.6) col = rgb(s.face); if (s.moustache && v > nk + 0.03) { if (q < 0.34 || (q > 0.5 && q < 0.66 && v < 0.93)) col = [242, 236, 224]; }
      if (s.edge === 0xddd0b6 && q > 0.55 && r2 < 0.75) { bars = 0.75; sc = E; }
      const k = 0.86 + 0.26 * r2, G = g.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5); G.addColorStop(0, css(col, k * 0.72)); G.addColorStop(0.45, css(col, k)); G.addColorStop(0.86, css(col, k * 1.02)); G.addColorStop(1, css(ed, k)); g.fillStyle = G;
      const shape = () => { g.beginPath(); g.moveTo(x - w * 0.42, y - h * 0.5); g.bezierCurveTo(x - w * 0.56, y + h * 0.2, x - w * 0.24, y + h * 0.5, x + (r - 0.5) * w * 0.1, y + h * 0.52); g.bezierCurveTo(x + w * 0.24, y + h * 0.5, x + w * 0.56, y + h * 0.2, x + w * 0.42, y - h * 0.5); g.closePath(); }; shape(); g.fill(); g.save(); g.clip();
      if (streak) { g.fillStyle = css(sc, 1, 0.9); g.beginPath(); g.ellipse(x, y + h * 0.16, w * 0.15 * streak, h * 0.55, 0, 0, 7); g.fill(); } if (bars) { g.fillStyle = css(sc, 1, 0.75 * bars); for (const o of [-0.08, 0.2]) g.fillRect(x - w, y + h * o, w * 2, h * 0.11); }
      g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 1; for (let q2 = 0; q2 < 5; q2++) { g.beginPath(); g.moveTo(x + (q2 - 2) * w * 0.05, y - h * 0.4); g.lineTo(x + (q2 - 2) * w * 0.17, y + h * 0.5); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.2; shape(); g.stroke();
    }
  }
  if (s.bald) { const y1 = H * (1 - nk - 0.02), G = g.createLinearGradient(0, y1, 0, 0); G.addColorStop(0, css(rgb(s.bald), 0.55)); G.addColorStop(0.3, css(rgb(s.bald), 0.95)); G.addColorStop(1, css(rgb(s.bald), 1.05)); g.fillStyle = G; g.fillRect(0, 0, W, y1); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(60,10,10,${0.08 + 0.16 * hash(i, 1)})`; g.lineWidth = 1 + 2 * hash(i, 2); const x = hash(i, 3) * W, y = hash(i, 4) * y1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + (hash(i, 5) - 0.5) * 20, x + 70 * hash(i, 6) + 20, y); g.stroke(); } }
  if (s.mask) { g.fillStyle = css(rgb(s.mask)); g.fillRect(0, 0, W, H * 0.055); g.beginPath(); g.ellipse(W / 2, H * 0.06, W * 0.13, H * 0.045, 0, 0, 7); g.fill(); }
  if (s.brow && s.head === 0xf3efe6) { g.fillStyle = 'rgba(120,110,90,.16)'; for (const x of [0.28, 0.72]) { g.beginPath(); g.ellipse(W * x, H * 0.085, 60, 22, 0, 0, 7); g.fill(); } }
  return tex(c);
}
function paintDisc(s) {
  const N = 512, [c, g] = canvas(N, N), D = rgb(s.disc), R = rgb(s.discring); g.fillStyle = css(D); g.fillRect(0, 0, N, N);
  for (const x of [0.29, 0.71]) { const cx = N * x, cy = N * 0.47; if (s.rings) for (let i = 0; i < 6; i++) { g.strokeStyle = css(rgb(0x6b5a48), 1, 0.5); g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 40 + i * 25, 0, 7); g.stroke(); } for (let i = 0; i < 520; i++) { const a = hash(i, x * 10) * 6.283, r0 = 22 + hash(i, 2) * 90, l = 26 + 50 * hash(i, 3); g.strokeStyle = hash(i, 4) > 0.5 ? 'rgba(255,248,235,.2)' : 'rgba(50,30,15,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); g.stroke(); } const G = g.createRadialGradient(cx, cy, 10, cx, cy, 70); G.addColorStop(0, `rgba(${s.heart ? '90,50,25' : '25,15,10'},.85)`); G.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = G; g.fillRect(cx - 80, cy - 80, 160, 160); }
  if (!s.heart) { g.fillStyle = 'rgba(248,242,230,.8)'; for (const q of [-1, 1]) { g.save(); g.translate(N / 2 + q * 26, N * 0.36); g.rotate(q * 0.42); g.beginPath(); g.ellipse(0, 0, 15, 70, 0, 0, 7); g.fill(); g.restore(); } }
  const G = g.createRadialGradient(N / 2, N / 2, N * 0.39, N / 2, N / 2, N * 0.5); G.addColorStop(0, css(R, 1, 0)); G.addColorStop(0.6, css(R, 1, 0.9)); G.addColorStop(1, css(R, 1, 1)); g.fillStyle = G; g.fillRect(0, 0, N, N); return tex(c);
}

/* ---------- the feathers of one wing: where each grows on the open arm (seg 0 arm, 1 forearm, 2 hand; u, v in wing lengths) and where it lies when folded ---------- */
const lp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function wingFeathers(s) {
  const L = [], W = s.W, c = s.ch, P = s.point, F = s.fing, k = W;
  const EL = [0.23, -0.055], WR = [0.47, 0.055], HD = [0.60, 0.03];             // the open joints: elbow, wrist, end of the hand
  const fWR = [0.035, -0.02, 0.1], fEL = [0.03, 0.035, -0.17], fHD = [0.05, -0.05, 0.03], len0 = s.L * 0.5 + s.T * (s.point > 0.5 ? 0.98 : 0.72);       // folded: the wrist by the breast, the elbow by the hip
  const add = (o) => L.push(o);
  for (let i = 0; i < 10; i++) {                                               // primaries, 0 = innermost
    const t = i / 9, ang = lerp(1.52, lerp(0.27, 0.10, P), Math.pow(t, 0.9)), tip = lerp(1, lerp(0.95 - 0.13 * Math.max(0, t - 0.8) * 5, 1.0, P), t), l = lerp(c * 1.06, (W * (1 - 0.6) + c * 0.18) * tip, Math.pow(t, lerp(0.75, 1.1, P)));
    add({ seg: 2, p: [lerp(WR[0], HD[0], t) * k, lerp(WR[1], HD[1], t) * k], ang, len: l * (1 + 0.13 * F * (t > 0.3 && t < 0.85 ? 1 : 0)), wid: c * lerp(0.23, 0.155, t), cell: 0, lay: 0.2 + (1 - t) * 0.6, notch: F * sm(0.35, 0.6, t), flex: 0.16 + 0.24 * t * F, rows: 7, tone: 0.92 + 0.12 * hash(i, 3),
      fp: lp3(fWR, fHD, t).map((q) => q * k), fd: [-0.06, -0.05 + 0.03 * t, -1], fl: lerp(0.62, 1, t) * len0 * (1 + 0.3 * P), fw: 0.8 });
  }
  const ns = s.L > 0.2 ? 12 : 9; for (let i = 0; i < ns; i++) { const t = (i + 0.5) / ns, ang = lerp(1.78, 1.5, t); add({ seg: 1, p: [lerp(EL[0], WR[0], t) * k, lerp(EL[1], WR[1], t) * k], ang, len: c * lerp(1.0, 1.04, t), wid: c * 0.25, cell: 1, lay: 1 + (1 - t) * 0.7, notch: 0, flex: 0.05, rows: 5, tone: 0.92 + 0.12 * hash(i, 7), fp: lp3(fEL, fWR, t).map((q) => q * k), fd: lp3([-0.02, 0.03, -1], [-0.05, -0.07, -1], t), fl: c * lerp(1.0, 1.12, t), fw: 0.9 }); }
  for (let i = 0; i < 6; i++) { const t = i / 5; add({ seg: 0, p: [lerp(0.0, EL[0], t) * k, lerp(-0.02, EL[1], t) * k], ang: lerp(1.95, 1.75, t), len: c * lerp(0.72, 1.0, t), wid: c * 0.27, cell: t > 0.4 ? 1 : 3, lay: 2 + (1 - t) * 0.8, notch: 0, flex: 0.04, rows: 5, tone: 0.95, fp: lp3([-0.02, 0.05, 0.02], fEL, t).map((q) => q * k), fd: [-0.05, 0.04, -1], fl: c * lerp(0.7, 1.05, t), fw: 1 }); }
  // coverts above, in rows from the trailing edge forward; and the lining underneath (lay < 0)
  const row = (n, frac, fwd, lay, cell, wide, hand = 1) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = t * (hand ? 0.60 : 0.47), seg = u < EL[0] ? 0 : u < WR[0] ? 1 : 2, a = seg === 0 ? [0, 0] : seg === 1 ? EL : WR, b = seg === 0 ? EL : seg === 1 ? WR : HD, q = (u - a[0]) / (b[0] - a[0]), v = lerp(a[1], b[1], q), A = seg === 2 ? lerp(1.45, 0.75, q) : lerp(1.85, 1.55, u / 0.47), fa = seg === 0 ? [-0.02, 0.05, 0.02] : seg === 1 ? fEL : fWR, fb = seg === 0 ? fEL : seg === 1 ? fWR : fHD, fq = lp3(fa, fb, q);
    add({ seg, p: [u * k, v * k + fwd * c], ang: A, len: c * frac * (seg === 2 ? 1 + 0.25 * q : 1), wid: c * wide, cell, lay, notch: 0, flex: 0.02, rows: 4, tone: 0.86 + 0.26 * hash(i, lay * 3 + 20), dark: s.patag && lay < 0 && u < 0.45 && fwd > 0.03 ? rgb(s.patag) : null, fp: [fq[0] * k, (fq[1] + fwd * 0.12) * k, (fq[2] + fwd * 0.1) * k], fd: [-0.04, seg === 0 ? 0.04 : seg === 1 ? -0.08 : -0.12, -1], fl: c * frac * (seg === 2 ? 1.2 : 1), fw: 1, hide: lay < 0 }); } };
  row(17, 0.52, 0.0, 3, 3, 0.2); row(16, 0.36, 0.035, 4, 3, 0.19); row(16, 0.27, 0.07, 5, 3, 0.18); row(15, 0.21, 0.105, 6, 3, 0.17); row(14, 0.17, 0.135, 7, 3, 0.16);
  row(15, 0.5, 0.01, -1, 7, 0.21); row(14, 0.34, 0.05, -2, 7, 0.2); row(13, 0.24, 0.09, -3, 7, 0.19); row(12, 0.18, 0.125, -4, 7, 0.17);
  return { L, EL, WR, HD, fEL, fWR, fHD };
}
const prof = (t, notch) => { const root = Math.min(1, 0.32 + t * 3.2), tip = t > 0.8 ? Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : 1; return root * Math.max(0.06, tip) * (1 - notch * 0.52 * sm(0.42, 0.58, t)); };

const kits = new Map(), DIM = 0.55;                                // feathers drink light: the woods' film curve would turn the painted browns orange
function* cook(kind) { const s = S[kind], o = { s, wing: wingFeathers(s), tF: yield* paintFeathers(s), tB: yield* paintBody(s), tD: s.owl ? paintDisc(s) : null }, rough = s.gloss ? 0.6 : 0.86; const M = (map, k = 'personbird', r = rough) => atmo(new THREE.MeshStandardMaterial({ map, color: new THREE.Color(DIM, DIM, DIM), vertexColors: true, roughness: r, metalness: 0 }), k); o.mF = M(o.tF); o.mB = M(o.tB); if (o.tD) o.mD = atmo(new THREE.MeshStandardMaterial({ map: o.tD, color: new THREE.Color(DIM, DIM, DIM), roughness: 0.95 }), 'personbirdface'); kits.set(kind, o); return o; }
const cooking = new Map(), start = (kind) => { if (!cooking.has(kind)) cooking.set(kind, cook(kind)); return cooking.get(kind); };
function kit(kind) { if (!kits.has(kind)) { const g = start(kind); while (!g.next().done); cooking.delete(kind); } return kits.get(kind); }
// a few milliseconds of painting; true when the bird can be made without a hitch
// (a browser only notes down what is painted and does it all when the picture is first used: a freeze of a quarter of a second. Reading one dot makes it paint now)
export function prepareBird(kind, ms = 3) { if (kits.has(kind)) return true; const g = start(kind), t = performance.now(); while (performance.now() - t < ms) { const r = g.next(); if (!r.done) r.value?.getImageData(0, 0, 1, 1); else { cooking.delete(kind); return true; } } return false; }
const stdM = new Map(), std = (c, r = 0.5) => { const id = c + '|' + r; if (!stdM.has(id)) stdM.set(id, atmo(new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.7), roughness: r }), 'personbirdpart')); return stdM.get(id); };
let ball = null; const sphere = () => (ball ||= new THREE.SphereGeometry(1, 18, 14));
const RINGS = 30, SEG = 22, TAILN = 12, Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(0, 0, 0, 'YXZ'), A = V(), B = V(), C = V(), UP = V(0, 1, 0);

export class Bird {
  constructor(kind) {
    const K = (this.K = kit(kind)), s = (this.s = K.s); this.kind = kind; this.bird = true; this.group = new THREE.Group(); this.body = new THREE.Group(); this.core = new THREE.Group(); this.group.add(this.body); this.body.add(this.core);
    this.makeFeathers(); this.makeSleeve(); this.makeHead(); this.makeLegs();
    this.st = { t: Math.random() * 20, ph: Math.random() * 6.28, up: 1, fold: 1, flap: 0, legs: 0, head: 0, turn: 0, tilt: 0, tail: 0.1, brake: 0, roll: 0, pitch: 0, sweep: 0, look: 0, walk: 0, mantle: 0, puff: 0 }; this.info = { kind }; this.pose();
  }
  makeFeathers() {
    const { L } = this.K.wing, pos = [], uv = [], col = [], ix = []; this.list = [];
    const put = (f, side) => {                                      // a ribbon three wide, once for the upper face and once for the lower
      const n = f.rows, base = pos.length / 3; for (const under of [0, 1]) { const cell = f.cell === 7 ? 3 : f.cell, row = f.cell === 7 ? 1 : under; for (let r = 0; r < n; r++) for (let j = 0; j < 3; j++) { pos.push(0, 0, 0); const t = r / (n - 1), w = j / 2; uv.push((cell + 0.02 + 0.96 * (side > 0 ? w : 1 - w)) / 4, 1 - (row + 1 - 0.01 - t * 0.98) / 2); const k = f.tone * (r === 0 ? 0.7 : 1), d = f.dark && under ? f.dark : null; if (d) col.push(d[0] / 255 * 0.55, d[1] / 255 * 0.5, d[2] / 255 * 0.5); else col.push(k, k, k); } }
      for (let r = 0; r < n - 1; r++) for (let j = 0; j < 2; j++) { const a = base + r * 3 + j, b = a + n * 3, F = side > 0; const q = (o, p1, p2, p3, p4, f2) => f2 ? ix.push(p1, p2, p3, p2, p4, p3) : ix.push(p1, p3, p2, p2, p3, p4); q(0, a, a + 1, a + 3, a + 4, F); q(0, b, b + 1, b + 3, b + 4, !F); }
      this.list.push({ f, side, base });
    };
    for (const side of [1, -1]) for (const f of L) put(f, side);
    const s = this.s; for (let i = 0; i < TAILN; i++) { const q = i / (TAILN - 1) * 2 - 1, e = Math.abs(q); put({ tail: q, rows: 5, cell: 2, tone: 0.93 + 0.1 * hash(i, 31), notch: 0, len: s.T * (1 - (s.wedge || 0.06) * e * (s.wedge ? 1.2 : 1)), wid: s.T * 0.12 + s.tw * 0.35, lay: 1 - e, flex: 0.05 }, 1); }
    for (let i = 0; i < 9; i++) { const q = i / 8 * 2 - 1; for (const u of [1, -1]) put({ tail: q * 0.8, rows: 4, cell: u > 0 ? 3 : 7, tone: 0.95, notch: 0, len: s.T * 0.42, wid: s.tw * 0.75, lay: u > 0 ? 2.2 - Math.abs(q) * 0.5 : -1.5, flex: 0, rump: 1 }, 1); }
    const g = (this.fg = new THREE.BufferGeometry()); this.fp = new Float32Array(pos.length); this.fn = new Float32Array(pos.length); g.setAttribute('position', new THREE.BufferAttribute(this.fp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.fn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    this.fm = new THREE.Mesh(g, this.K.mF); this.fm.frustumCulled = false; this.fm.castShadow = this.fm.receiveShadow = true; this.core.add(this.fm);
  }
  // the sleeve (tail root to face) and the two leading edges
  makeSleeve() {
    const uv = [], ix = [], n = RINGS, m = SEG + 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) uv.push(j / SEG, i / (n - 1)); for (let i = 0; i < n - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * m + j; ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    this.arm0 = uv.length / 2; const AR = 13, AS = 8; for (const side of [1, -1]) { const b = uv.length / 2; for (let i = 0; i < AR; i++) for (let j = 0; j <= AS; j++) { const top = Math.cos(j / AS * 6.283) > -0.2; uv.push(top ? 0.04 + 0.05 * i / AR : 0.5, top ? 0.62 - 0.2 * i / AR : 0.5 - 0.1 * i / AR); } for (let i = 0; i < AR - 1; i++) for (let j = 0; j < AS; j++) { const a = b + i * (AS + 1) + j; side > 0 ? ix.push(a, a + AS + 1, a + 1, a + 1, a + AS + 1, a + AS + 2) : ix.push(a, a + 1, a + AS + 1, a + 1, a + AS + 2, a + AS + 1); } } this.AR = AR; this.AS = AS;
    const N = uv.length / 2, g = (this.sg = new THREE.BufferGeometry()); this.sp = new Float32Array(N * 3); this.sn = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.sn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3).fill(1), 3)); g.setIndex(ix);
    this.sm = new THREE.Mesh(g, this.K.mB); this.sm.frustumCulled = false; this.sm.castShadow = this.sm.receiveShadow = true; this.core.add(this.sm);
  }
  makeHead() {
    const s = this.s, [hx, hy, hz] = s.hd, H = (this.head = new THREE.Group()), add = (g, m, p, sc, r) => { const q = new THREE.Mesh(g, m); q.position.set(...p); if (sc) q.scale.set(...sc); if (r) q.rotation.set(...r); q.castShadow = true; H.add(q); return q; }; this.core.add(H);
    const bk = (len, d, hook, w, z0, y0, c0, c1) => {                // the bill, swept along its curve; the upper half overhangs the lower
      const mk = (up) => { const R = 10, N = 9, p = [], ix = [], cl = [], a = rgb(c0), b = rgb(c1), l = up ? len : len * 0.8; for (let i = 0; i <= R; i++) { const t = i / R, k = Math.pow(1 - t, 0.5) * (up ? 1 : 0.62) + 0.02, arc = hook * Math.pow(t, 2.0) * d * 1.3, cc = mix(a, b, sm(0.22, 0.36, t)); for (let j = 0; j <= N; j++) { const an = j / N * Math.PI * (up ? 1 : -1), x = Math.cos(an) * w * k, y = Math.sin(an) * d * k * (up ? 1 : 0.6) - (up ? arc : arc * 0.12) + (up && hook > 0.6 ? d * 0.16 * Math.sin(t * 3) : 0); p.push(x, y0 + y, z0 + l * t * (1 - hook * 0.16 * t)); cl.push(...cc.map((q) => Math.pow(q / 255, 2.2))); } }
        for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; up ? ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1) : ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }, m = (Bird.bm ||= atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, side: THREE.DoubleSide }), 'personbirdbill')); add(mk(1), m, [0, 0, 0]); this.jaw = add(mk(0), m, [0, 0, 0]); };
    const er = s.eye[0], [bl, bd, hook] = s.beak, eye = (x, y, z, out) => { add(sphere(), std(s.eye[1], 0.08), [x, y, z], [er, er, er]); const d = V(...out).normalize(); add(sphere(), std(0x050404, 0.05), [x + d.x * er * 0.42, y + d.y * er * 0.42, z + d.z * er * 0.42], [er * 0.68, er * 0.68, er * 0.68]); add(sphere(), std(0xffffff, 0.1), [x + d.x * er * 0.95 - Math.sign(x) * er * 0.12, y + er * 0.45, z + d.z * er * 0.86 + er * 0.1], [er * 0.13, er * 0.13, er * 0.13]); };
    if (s.owl) {
      // the dish of the face: two hollows either side of a ridge
      const N = 26, p = [], u = [], ix = [], rw = hx * 0.86, rh = hy * (s.heart ? 0.95 : 0.84); for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { let a = i / N * 2 - 1, b = j / N * 2 - 1; const X = a * Math.sqrt(1 - b * b / 2), Y = b * Math.sqrt(1 - a * a / 2), r = Math.hypot(X, Y); let y = Y * rh, x = X * rw * (s.heart ? 1 - 0.22 * sm(0.2, -1, Y) : 1); if (s.heart) y -= rh * 0.22 * Math.exp(-((X / 0.16) ** 2)) * sm(0.5, 1, Y); const dish = Math.exp(-(((Math.abs(X) - 0.42) / 0.36) ** 2 + ((Y - 0.05) / 0.5) ** 2)); p.push(x, y, hz * (0.93 - 0.42 * r * r * r * r - 0.13 * dish + 0.05 * Math.exp(-((X / 0.13) ** 2)))); u.push(X * 0.5 + 0.5, Y * 0.5 + 0.5); }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); add(g, this.K.mD, [0, 0, 0]);
      for (const x of [1, -1]) eye(x * rw * 0.42, rh * 0.06, hz * 0.79, [x * 0.16, 0, 1]); bk(bl * 0.72, bd, 1.5, bd * 0.62, hz * 0.88, -rh * 0.14, s.cere, s.bill);
    } else {
      const ez = hz * 0.46, ey = hy * 0.2, ex = hx * 0.74; for (const x of [1, -1]) { eye(x * ex, ey, ez, [x, 0.06, 0.55]); if (s.ring) add(new THREE.TorusGeometry(er * 1.12, er * 0.26, 8, 20), std(s.ring, 0.5), [x * (ex + er * 0.25), ey, ez + er * 0.14], null, [0, x * 1.07, 0]); if (s.brow) add(sphere(), std(s.head === 0xf3efe6 ? 0xd9d2c0 : new THREE.Color(s.head).multiplyScalar(0.7).getHex(), 0.9), [x * (ex + er * 0.12), ey + er * 1.0, ez + er * 0.25], [er * 0.75, er * 0.34 * (0.6 + 0.4 * s.brow), er * 1.7], [0.2, x * -0.32, x * -0.35]); }
      bk(bl, bd, hook, bd * (hook > 0.6 ? 0.66 : 0.72), hz * 0.74, -hy * 0.12, s.cere, s.bill);
    }
    const tuft = (len, w, x, y, z, rx, rz, c) => { const g = new THREE.ConeGeometry(1, 1, 9, 4); g.translate(0, 0.5, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - 0.25 * P.getY(i) ** 2 * (w / len) * 2); g.computeVertexNormals(); add(g, std(c, 0.9), [x, y, z], [w * 0.42, len, w], [rx, 0, rz]); };
    if (s.crest) for (let i = 0; i < 4; i++) tuft(s.crest * (1 - i * 0.13), hz * (0.62 - i * 0.05), 0, hy * (0.45 - i * 0.07), hz * (0.12 - i * 0.24), -0.62 - i * 0.16, 0, s.head); if (s.horns) for (const x of [1, -1]) { tuft(s.horns, 0.019, x * hx * 0.56, hy * 0.62, hz * 0.3, -0.18, -x * 0.42, 0x33261a); tuft(s.horns * 0.8, 0.015, x * hx * 0.48, hy * 0.66, hz * 0.36, -0.12, -x * 0.36, 0x8a6a45); }
  }
  makeLegs() {
    const s = this.s, foot = std(s.foot, 0.6), claw = std(s.claw, 0.25), tl = s.leg * (s.owl ? 0.72 : 0.62), tr = s.leg * 0.1, cyl = (Bird.cyl ||= (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 9, 1); g.translate(0, -0.5, 0); return g; })()), cone = (Bird.cone ||= (() => { const g = new THREE.ConeGeometry(1, 1, 8, 5); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); P.setY(i, P.getY(i) - z * z * 0.75); } g.computeVertexNormals(); return g; })());
    const thighG = (Bird.thigh ||= (() => { const g = new THREE.SphereGeometry(1, 14, 12); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y < 0 ? 1 - 0.55 * y * y : 1; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); P.setY(i, (y - 1) / 2); } g.computeVertexNormals(); return g; })());
    this.legs = [1, -1].map((x) => { const o = { x, thigh: new THREE.Mesh(thighG, std(new THREE.Color(s.belly).multiplyScalar(0.62).getHex(), 0.98)), tar: new THREE.Mesh(cyl, foot), foot: new THREE.Group(), toes: [] }; this.body.add(o.thigh, o.tar, o.foot); o.thigh.castShadow = o.tar.castShadow = true; const pad = new THREE.Mesh(sphere(), foot); pad.scale.set(tr * 1.5, tr * 1.1, tr * 1.5); pad.position.y = tr * 0.9; o.foot.add(pad);
      for (const a of [0, 0.5, -0.5, Math.PI]) { const b = new THREE.Group(), e = new THREE.Group(), l = tl * (a === 0 ? 0.62 : a > 3 ? 0.42 : 0.52), m1 = new THREE.Mesh(sphere(), foot), m2 = new THREE.Mesh(sphere(), foot), c = new THREE.Mesh(cone, claw), w = tr * (s.feet ? 1.35 : 0.95); b.rotation.set(0, a, 0, 'YXZ'); b.position.y = tr * 0.9; m1.scale.set(w, w * 0.85, l * 0.6); m1.position.z = l * 0.5; e.position.z = l; m2.scale.set(w * 0.86, w * 0.75, l * 0.52); m2.position.z = l * 0.42; c.scale.set(w * 0.52, w * 0.52, l * (s.beak[2] > 0.6 ? 0.62 : 0.4)); c.position.z = l * 0.82; e.add(m2, c); b.add(m1, e); o.foot.add(b); o.toes.push([b, e]); } o.foot.traverse((q) => { q.castShadow = true; }); return o; });
  }
  // height of the middle of the body above the feet, for how upright it is
  stand(up) { const s = this.s; return s.r * 0.72 + s.leg * 0.95 + s.L * 0.27 * Math.sin(up); }
  update(dt, o = {}, camD = 5) {
    const q = this.st, s = this.s, a = o.air || null, k = (r) => 1 - Math.exp(-Math.min(dt, 0.1) * r); q.t += dt;
    // what the bird is doing, eased from moment to moment
    const fly = a ? (a.perch ? 0 : 1) : 0, still = !fly && (o.speed || 0) < 0.12, low = o.graze || 0, call = o.call || 0; q.fly = lerp(q.fly ?? fly, fly, k(fly ? 9 : 6));
    const ground = a ? 0 : 1, tailRoom = Math.asin(clamp((this.stand(0.4)) / (s.L * 0.5 + s.T * 0.96), 0.12, 0.95)), upWant = fly ? (a.brake || 0) * 0.95 - (a.dive || 0) * 0.1 : (ground ? Math.min(s.up, tailRoom) : s.up) * (1 - 0.35 * low) - (o.pose === 'lie' ? 0.35 : 0) + call * 0.05; q.up = lerp(q.up, upWant, k(fly ? 6 : 5));
    q.mantle = lerp(q.mantle, !fly && (o.rear || 0) > 0.5 ? 1 : 0, k(4)); q.puff = lerp(q.puff, o.pose === 'sit' ? 1 : 0, k(3));
    q.fold = lerp(q.fold, fly ? clamp((a.dive || 0) * (0.34 + 0.24 * s.point), 0, 0.62) : 1 - q.mantle * 0.93 - (o.jump || 0) * 0.55, k(fly ? 8 : 5));
    q.flap = lerp(q.flap, fly ? a.flap || 0 : (o.jump || 0) * 0.8, k(7)); q.brake = lerp(q.brake, fly ? a.brake || 0 : 0, k(6)); q.roll = lerp(q.roll, fly ? a.roll || 0 : 0, k(9)); q.pitch = lerp(q.pitch, fly ? a.pitch || 0 : 0, k(7)); q.legs = lerp(q.legs, fly ? Math.max(a.brake || 0, a.launch || 0) : 1, k(7));
    q.tail = lerp(q.tail, fly ? clamp(0.28 + 0.75 * (a.brake || 0) + 0.45 * Math.abs(a.roll || 0) + (a.soar || 0) * 0.55 - (a.dive || 0) * 0.35, 0.06, 1) : 0.05 + 0.45 * q.mantle + 0.12 * call, k(5)); q.ph += dt * 6.283 * s.hz * (0.8 + 0.45 * (a?.brake || 0) + 0.25 * (a?.launch || 0));
    // birds move their heads in quick little turns, and hold them still in between
    if (still || a?.perch) { q.next = (q.next ?? 1) - dt; if (q.next < 0) { q.next = 0.6 + Math.random() * (s.owl ? 4 : 2.4); q.want = (Math.random() - 0.5) * (s.owl ? 3.6 : 2.2); q.wtilt = Math.random() < 0.25 ? (Math.random() - 0.5) * 0.7 : 0; } } else { q.want = q.wtilt = 0; }
    const look = o.lookY && Math.abs(o.lookY) > 0.06 && o.look !== 0 ? clamp(o.lookY * (s.owl ? 1.5 : 1.1), -2.6, 2.6) : q.want || 0; q.look = lerp(q.look, fly ? (a.roll || 0) * -0.2 : look * (1 - low), k(9)); q.tilt = lerp(q.tilt, fly ? 0 : q.wtilt || 0, k(8)); q.low = lerp(q.low || 0, low, k(4)); q.call = call; q.speed = o.speed || 0; q.air = !!a; q.walk += dt * (o.speed || 0) / Math.max(0.03, s.leg * 1.5);
    if (camD > 90 && (this.skip = !this.skip)) return; this.pose(camD);
  }
  pose(camD = 5) {
    const q = this.st, s = this.s, K = this.K, W = s.W, t = q.t, fly = q.fly ?? 0, breathe = Math.sin(t * 2.2) * 0.012 * (1 - fly), fat = 1 + breathe + q.puff * 0.13, f = q.fold;
    const beat = Math.sin(q.ph), lag = Math.sin(q.ph - 0.75), hop = !q.air && q.speed > 0.15 ? Math.abs(Math.sin(q.walk * 1.6)) : 0;
    /* the whole body: pitched up when it sits or brakes, rolled in a turn, lifted by every downstroke */
    const pitch = q.up * (1 - q.low * 0.75) + q.pitch, h = lerp(this.stand(q.up) - q.low * s.leg * 0.35, s.r * 0.6, fly) + fly * q.flap * -beat * W * 0.05 + (s.L < 0.2 ? hop * s.leg * 0.9 : hop * s.leg * 0.12), roll = q.roll + (!q.air ? Math.sin(q.walk) * 0.09 * Math.min(1, q.speed * 2) : 0);
    this.core.position.set(0, h, 0); this.core.quaternion.setFromEuler(E0.set(-pitch, 0, roll)); const inv = Q0.copy(this.core.quaternion).invert();
    /* the head: out in front in flight, high and level at rest */
    const [hx, hy, hz] = s.hd, wantUp = V(0, s.L * 0.5 * Math.sin(Math.max(0, pitch - q.pitch)) + hy * (s.owl ? 0.66 : 1.0) + s.r * 0.1, s.L * 0.5 * Math.cos(pitch) + (s.owl ? 0 : hz * 0.25)), down = V(0, -h + s.leg * 0.5 + hy, s.L * 0.72), rest = wantUp.lerp(down, q.low).applyQuaternion(inv), out = V(0, s.r * (s.owl ? 0.12 : 0.18), s.L * 0.5 + (s.owl ? hz * 0.45 : hz * 1.05 + s.L * 0.03)); if (!q.air && q.speed > 0.15) rest.z += Math.sin(q.walk * 2) * s.leg * 0.12;
    const fk = sm(0, 1, fly * (1 - q.brake * 0.6)), hp = rest.lerp(out, fk); this.head.position.copy(hp); E0.set(q.low * 1.05 - q.call * 0.22 - fly * q.pitch * 0.6, clamp(q.look, -2.7, 2.7), q.tilt); const lvl = new THREE.Quaternion().setFromEuler(E0), hq = inv.clone().multiply(lvl); if (fly > 0) hq.slerp(new THREE.Quaternion().setFromEuler(E0.set(0.04 + q.brake * 0.35, q.look, -q.roll * 0.45)), fk * 0.6); this.head.quaternion.copy(hq); this.jaw.rotation.x = q.call * 0.32; this.jaw.position.y = -q.call * s.beak[1] * 0.1;
    /* the sleeve: rings from the tail root forward, bending up the neck to the skull */
    const P = this.sp, N = this.sn, m = SEG + 1, L = s.L, nk = s.neck, chest = V(0, 0, L * 0.34), nF = V(0, 0, 1).applyQuaternion(hq), nU = V(0, 1, 0).applyQuaternion(hq), cs = [], rx = [], ry = [], ups = [];
    const nB = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromEuler(E0.set(0, q.look * 0.3, 0)).premultiply(inv)).lerp(V(0, 0, 1), fk * 0.8).normalize(), far = Math.min(1, Math.abs(q.look) / 1.2), nb = hp.clone().addScaledVector(nB, -hz * lerp(0.6, 0.25, far)).addScaledVector(nU, -hy * lerp(0.35, 0.55, far)); let ea = 0, eb = 0; const thick = s.owl ? 1.05 : s.bald ? 0.72 : 1;
    for (let i = 0; i < RINGS; i++) {
      const v = i / (RINGS - 1), c = V(), u = V(0, 1, 0); let a, b;
      if (v < 0.62) { const w = v / 0.62; c.set(0, -s.r * 0.06 * Math.sin(w * 3.1), lerp(-L * 0.5, chest.z, w)); const pr = Math.pow(Math.sin(Math.PI * (0.10 + 0.52 * Math.pow(w, 0.82))), 0.85); a = s.r * lerp(0.98, 1, w) * pr; b = a * 0.96; }
      else if (v < nk) { const w = (v - 0.62) / (nk - 0.62), i2 = 1 - w; c.set(0, 0, 0).addScaledVector(chest, i2 * i2 * i2).addScaledVector(A.set(chest.x, chest.y, chest.z + L * 0.13), 3 * w * i2 * i2).addScaledVector(B.copy(nb).addScaledVector(nB, -hz * (s.owl ? 0.2 : 0.5)).addScaledVector(nU, -hy * 0.7), 3 * w * w * i2).addScaledVector(nb, w * w * w); u.lerp(nU, w).normalize(); const r0 = s.r * Math.pow(Math.sin(Math.PI * 0.62), 0.85), e = sm(0, 1, w); a = lerp(r0, hx * thick * (s.bald ? 0.8 : 0.99), e) * (1 + (s.shag ? 0.08 : 0) * Math.sin(w * 3.1)); b = lerp(r0 * 0.96, hy * thick * (s.bald ? 0.8 : 0.97), e); ea = a; eb = b; }
      else { const w = (v - nk) / (1 - nk), th = lerp(0.95, Math.PI, Math.pow(w, 0.9)), z = -Math.cos(th), k = Math.sin(th); c.copy(hp).addScaledVector(nF, z * hz * (z > 0 ? (s.owl ? 0.56 : 0.98) : 1)); u.copy(nU); a = hx * Math.pow(k, 0.8) * lerp(1, 1, w); b = hy * Math.pow(k, 0.8) * (s.owl ? 1 : lerp(1, 0.86, sm(0.3, 1, w))); if (!s.owl && z > 0) { c.addScaledVector(nU, -hy * 0.14 * z); } const j = sm(0, 0.34, w) ; c.lerp(nb, 1 - j); a = lerp(ea, a, j); b = lerp(eb, b, j); }
      const pf = v < nk ? fat : 1; cs.push(c); rx.push(Math.max(1e-4, a * pf)); ry.push(Math.max(1e-4, b * pf)); ups.push(u);
    }
    for (let i = 0; i < RINGS; i++) {
      const c = cs[i], T = A.copy(cs[Math.min(RINGS - 1, i + 1)]).sub(cs[Math.max(0, i - 1)]).normalize(), X = B.crossVectors(ups[i], T).normalize(), Y = C.crossVectors(T, X), dr = (rx[Math.min(RINGS - 1, i + 1)] - rx[Math.max(0, i - 1)]) / Math.max(1e-4, cs[Math.min(RINGS - 1, i + 1)].distanceTo(cs[Math.max(0, i - 1)]));
      for (let j = 0; j <= SEG; j++) { const an = j / SEG * 6.283185, x = Math.sin(an), y = Math.cos(an), o = (i * m + j) * 3, ry2 = ry[i] * (y < 0 && i / RINGS < 0.62 ? 1.06 : 0.98); P[o] = c.x + X.x * x * rx[i] + Y.x * y * ry2; P[o + 1] = c.y + X.y * x * rx[i] + Y.y * y * ry2; P[o + 2] = c.z + X.z * x * rx[i] + Y.z * y * ry2; let nx = X.x * x + Y.x * y - T.x * dr, ny = X.y * x + Y.y * y - T.y * dr, nz = X.z * x + Y.z * y - T.z * dr; const l = 1 / Math.hypot(nx, ny, nz); N[o] = nx * l; N[o + 1] = ny * l; N[o + 2] = nz * l; }
    }
    /* the wings */
    const w = K.wing, am = s.amp * q.flap, up01 = Math.max(0, Math.cos(q.ph)) * q.flap, th1 = s.dih + beat * am * 0.8 + am * 0.1 + q.brake * 0.3 + q.mantle * 0.12, th2 = lag * am * 0.62 - s.dih * 0.35 - 0.05 * (1 - q.flap) * (s.fing > 0.5 ? -1 : 1), flex = clamp(f + up01 * 0.2, 0, 1), nf = sm(0.35, 1, flex), twist = -Math.cos(q.ph) * 0.24 * q.flap - q.brake * 0.55 + q.mantle * 0.1, sx = s.r * lerp(0.66, 0.84, nf), sy = s.r * lerp(0.42, 0.30, nf), sz = L * lerp(0.23, 0.2, nf), lay = Math.max(0.0007, s.r * 0.013);
    const J = (u) => { const [a, b] = u < w.EL[0] ? [[0, 0], w.EL] : u < w.WR[0] ? [w.EL, w.WR] : [w.WR, w.HD], q2 = (u - a[0]) / (b[0] - a[0]); return [u * W, lerp(a[1], b[1], q2) * W]; };
    const c1 = Math.cos(th1), s1 = Math.sin(th1), c2 = Math.cos(th1 + th2), s2 = Math.sin(th1 + th2), wr = [w.WR[0] * W, w.WR[1] * W], ct = Math.cos(twist), st = Math.sin(twist), sweep = f * 0.55, cw = Math.cos(sweep), sw = Math.sin(sweep);
    // planar wing point (u out, v forward) and a height above it -> body space, for the left wing
    const map = (seg, u, v, n, o3) => { let U = u, H = n; if (seg === 2) { let du = u - wr[0], dv = v - wr[1]; const du2 = du * cw + dv * sw, dv2 = -du * sw + dv * cw; const vt = wr[1] + dv2 * ct, ht = n + dv2 * st + (wr[1] * st); o3[0] = sx + wr[0] * c1 + du2 * c2 - ht * s2; o3[1] = sy + wr[0] * s1 + du2 * s2 + ht * c2; o3[2] = sz + vt; return; } const vt = v * ct, ht = H + v * st; o3[0] = sx + U * c1 - ht * s1; o3[1] = sy + U * s1 + ht * c1; o3[2] = sz + vt; };
    // the skin of the flank at a height and a length along the body: [how far out, normal x, normal y]
    const skin = (y, z) => { const w0 = clamp((z / L + 0.5) / 0.84, 0, 1), R = z < -L * 0.5 ? lerp(s.r * 0.36, s.tw * 0.75, clamp((-L * 0.5 - z) / (s.T * 0.6), 0, 1)) : s.r * Math.pow(Math.sin(Math.PI * (0.10 + 0.52 * Math.pow(w0, 0.82))), 0.85) * fat, q2 = clamp(y / (R * 1.02), -0.85, 0.8), c = Math.sqrt(1 - q2 * q2); return [R * c + s.r * 0.03, c, q2]; };
    const FP = this.fp, FN = this.fn, a3 = [0, 0, 0], b3 = [0, 0, 0], n3 = [0, 0, 0], coarse = camD > 45;
    for (const { f: F, side, base } of this.list) {
      const n = F.rows; let px, py, pz, dx, dy, dz, nx, ny, nz, len, wid;
      if (F.tail !== undefined) {                                   // the tail: a fan that opens, tips down to brake and twists in a turn
        const an = F.tail * s.fan * q.tail * (F.rump ? 0.7 : 1), dp = -0.05 - q.brake * 0.55 + Math.abs(an) * 0.1 - (1 - fly) * 0.02; px = F.tail * s.tw * (F.rump ? 0.7 : 0.5); py = s.r * (F.rump ? (F.lay > 0 ? 0.2 : -0.22) : 0.02) - Math.abs(F.tail) * s.r * 0.08; pz = -L * (F.rump ? 0.40 : 0.44); dx = Math.sin(an) + F.tail * 0.05; dz = -Math.cos(an); dy = dp + (F.rump ? (F.lay > 0 ? -0.16 : 0.14) : 0); const l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l; nx = F.tail * -0.16; ny = 1; nz = dp; len = F.len; wid = F.wid;
      } else {
        if (F.hide && nf > 0.85) { for (let i = base * 3; i < (base + n * 6) * 3; i++) FP[i] = 0; continue; }
        const ca = Math.cos(F.ang), sa = Math.sin(F.ang); map(F.seg, F.p[0], F.p[1], 0, a3); map(F.seg, F.p[0] + ca * 0.1, F.p[1] - sa * 0.1, 0, b3); map(F.seg, F.p[0], F.p[1], 0.1, n3);
        const ox = (b3[0] - a3[0]) * 10, oy = (b3[1] - a3[1]) * 10, oz = (b3[2] - a3[2]) * 10, mx = (n3[0] - a3[0]) * 10, my = (n3[1] - a3[1]) * 10, mz = (n3[2] - a3[2]) * 10;
        // folded: along the flank, which narrows to the tail
        const fy = F.fp[1] * (s.r * 9.5) - s.r * 0.06, fz = sz + F.fp[2], g = flex, X0 = skin(fy, fz), l2 = F.fl, ey = fy + F.fd[1] * l2, ez = fz - l2, X1 = skin(ey * 0.8, ez), fx = X0[0]; px = lerp(a3[0], fx, g); py = lerp(a3[1], fy, g); pz = lerp(a3[2], fz, g); dx = lerp(ox, clamp((X1[0] - X0[0]) / l2, -0.45, 0.1), nf); dy = lerp(oy, F.fd[1], nf); dz = lerp(oz, F.fd[2], nf); let l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l; nx = lerp(mx, X0[1], nf); ny = lerp(my, X0[2], nf); nz = lerp(mz, -0.1, nf); len = lerp(F.len, F.fl, nf); wid = F.wid * lerp(1, F.fw, nf);
      }
      { const d = nx * dx + ny * dy + nz * dz; nx -= d * dx; ny -= d * dy; nz -= d * dz; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l; }
      const X = dy * nz - dz * ny, Y = dz * nx - dx * nz, Z = dx * ny - dy * nx, off = F.lay * lay * (1 + nf * 0.5), load = F.seg === 2 ? F.flex * (1 - nf) * (0.55 + 0.5 * -Math.cos(q.ph) * q.flap + 0.2 * fly) : 0;     // the tips bend up under the bird's weight
      for (let r = 0; r < n; r++) {
        const t0 = r / (n - 1), wd = wid * 0.5 * prof(t0, F.notch * (1 - nf)), bd = load * len * t0 * t0 * 0.55 - (F.tail === undefined ? 0.035 * len * t0 * (1 - nf) * (F.seg === 2 ? 0 : 1) : 0), bx = px + dx * len * t0 + nx * (off + bd), by = py + dy * len * t0 + ny * (off + bd), bz = pz + dz * len * t0 + nz * (off + bd), sl = 2 * load * t0 * 0.55;
        for (let j = 0; j < 3; j++) {
          const e = j - 1, cb = -Math.abs(e) * wd * 0.16, o = (base + r * 3 + j) * 3, o2 = o + n * 9, x = bx + X * wd * e + nx * cb, y = by + Y * wd * e + ny * cb, z = bz + Z * wd * e + nz * cb; let ux = nx - dx * sl + X * e * 0.3, uy = ny - dy * sl + Y * e * 0.3, uz = nz - dz * sl + Z * e * 0.3; const l = 1 / Math.hypot(ux, uy, uz); ux *= l; uy *= l; uz *= l;
          FP[o] = FP[o2] = side * x; FP[o + 1] = FP[o2 + 1] = y; FP[o + 2] = FP[o2 + 2] = z; FN[o] = side * ux; FN[o + 1] = uy; FN[o + 2] = uz; FN[o2] = -side * ux; FN[o2 + 1] = -uy; FN[o2 + 2] = -uz;
        }
      }
    }
    // the arm itself, a tapering roll along the leading edge
    let o = this.arm0 * 3; for (const side of [1, -1]) for (let i = 0; i < this.AR; i++) {
      const u = i / (this.AR - 1) * 0.6, seg = u < w.WR[0] ? 1 : 2, [pu, pv] = J(Math.min(0.5999, u)), R = s.ch * lerp(0.105, 0.03, Math.pow(i / (this.AR - 1), 0.8)), fw = u < w.EL[0] ? 0.06 * (1 + u / w.EL[0]) : 0.1; map(seg, pu, pv + fw * s.ch * (i === this.AR - 1 ? 0.3 : 1), 0, a3); map(seg, pu, pv + 0.1, 0, b3); map(seg, pu, pv, 0.1, n3); const c3 = [0, 0, 0]; map(seg, pu, pv, 0, c3);
      const q2 = u < w.EL[0] ? lp3([0, 0.03, 0.05], w.fEL, u / w.EL[0]) : u < w.WR[0] ? lp3(w.fEL, w.fWR, (u - w.EL[0]) / (w.WR[0] - w.EL[0])) : lp3(w.fWR, w.fHD, (u - w.WR[0]) / 0.13), cx = lerp(a3[0], s.r * 0.6, flex), cy = lerp(a3[1], q2[1] * W * 0.5, flex), cz = lerp(a3[2], sz + q2[2] * W, flex);
      const vx = lerp((b3[0] - c3[0]) * 10, 0, nf), vy = lerp((b3[1] - c3[1]) * 10, 0.4, nf), vz = lerp((b3[2] - c3[2]) * 10, 0.7, nf), kx = lerp((n3[0] - c3[0]) * 10, 0.9, nf), ky = lerp((n3[1] - c3[1]) * 10, 0.4, nf), kz = lerp((n3[2] - c3[2]) * 10, 0, nf);
      for (let j = 0; j <= this.AS; j++) { const an = j / this.AS * 6.283185, ca = Math.cos(an) * 0.62, sa = Math.sin(an); const x = vx * sa + kx * ca, y = vy * sa + ky * ca, z = vz * sa + kz * ca, l = 1 / Math.hypot(x, y, z); const R1 = R * (1 - 0.9 * nf); P[o] = side * (cx + x * R1); P[o + 1] = cy + y * R1; P[o + 2] = cz + z * R1; N[o] = side * x * l; N[o + 1] = y * l; N[o + 2] = z * l; o += 3; }
    }
    for (const g of [this.fg, this.sg]) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; }
    /* legs: standing, striding, tucked under the tail, or thrown forward to land */
    const tuck = fly * (1 - q.legs), reach = fly * q.legs * q.brake; for (const l of this.legs) {
      const hip = A.set(l.x * s.r * 0.42, -s.r * 0.42, -L * 0.02).applyQuaternion(this.core.quaternion); hip.y += h; const step = !q.air && q.speed > 0.12 && s.L > 0.2 ? Math.sin(q.walk + (l.x > 0 ? 0 : Math.PI)) : 0, lift = !q.air && q.speed > 0.12 && s.L > 0.2 ? Math.max(0, Math.cos(q.walk + (l.x > 0 ? 0 : Math.PI))) : 0, spread = s.r * (s.owl ? 0.42 : 0.46);
      const F = B.set(l.x * spread, lift * s.leg * 0.45 + (s.L < 0.2 ? hop * s.leg * 0.6 : 0), step * s.leg * 0.75); C.set(l.x * s.r * 0.3, -s.r * 0.72, -L * 0.36 - s.leg * 0.4).applyQuaternion(this.core.quaternion); C.y += h; F.lerp(C, tuck); if (reach > 0) { C.set(l.x * spread * 1.1, -h * 0.0 - s.leg * 0.35, s.leg * 0.9); F.lerp(C, reach * 0.75 * (1 - q.landed || 0)); }
      const an = V(l.x * s.r * 0.4, 0, 0).lerp(F, 0.5); an.copy(F).lerp(hip, 0.62); an.z -= s.leg * 0.22 * (1 - tuck); an.y = Math.min(an.y, F.y + s.leg * 1.05 + tuck);
      const put = (m, p, e, r1, r2) => { const d = e.clone().sub(p), n = d.length(); m.position.copy(p); m.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); m.scale.set(r1, n, r2); }; const top = hip.clone().addScaledVector(V(0, 1, 0).applyQuaternion(this.core.quaternion), s.r * 0.4); put(l.thigh, top, an.clone().lerp(F, s.feet ? 0.55 : 0.12), s.trouser * 0.72, s.trouser * 0.9); const tr = s.leg * (s.feet ? 0.17 : 0.1); put(l.tar, an, F, tr, tr);
      l.foot.position.copy(F); E0.set(tuck * 1.9 - reach * 0.75, l.x * 0.12, 0); l.foot.quaternion.setFromEuler(E0); const grip = q.air && fly < 0.5 ? 0.62 : fly > 0.5 ? lerp(1.05, -0.12, q.legs) : lift * 0.7; l.toes.forEach(([b, e], i) => { b.rotation.x = grip * 0.75; e.rotation.x = grip * 1.05 + 0.06; });
    }
  }
  dispose() { this.fg.dispose(); this.sg.dispose(); this.group.removeFromParent(); }
}
export const birdSpec = (k) => S[k];
