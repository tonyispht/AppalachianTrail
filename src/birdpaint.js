// The plumage painters. **Everything they need is inside this one function**: its text is also sent to a background worker (birds.js), where nothing outside of it exists.
// canvas(w, h) = [canvas, its 2d context]. The painters stop for breath now and then (yield), for when they have to run beside the game.
export function painter(canvas) {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const rgb = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], css = (c, k = 1, a = 1) => `rgba(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0},${a})`;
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
  return c;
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
  return c;
}
function paintDisc(s) {
  const N = 512, [c, g] = canvas(N, N), D = rgb(s.disc), R = rgb(s.discring); g.fillStyle = css(D); g.fillRect(0, 0, N, N);
  for (const x of [0.29, 0.71]) { const cx = N * x, cy = N * 0.47; if (s.rings) for (let i = 0; i < 6; i++) { g.strokeStyle = css(rgb(0x6b5a48), 1, 0.5); g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 40 + i * 25, 0, 7); g.stroke(); } for (let i = 0; i < 520; i++) { const a = hash(i, x * 10) * 6.283, r0 = 22 + hash(i, 2) * 90, l = 26 + 50 * hash(i, 3); g.strokeStyle = hash(i, 4) > 0.5 ? 'rgba(255,248,235,.2)' : 'rgba(50,30,15,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); g.stroke(); } const G = g.createRadialGradient(cx, cy, 10, cx, cy, 70); G.addColorStop(0, `rgba(${s.heart ? '90,50,25' : '25,15,10'},.85)`); G.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = G; g.fillRect(cx - 80, cy - 80, 160, 160); }
  if (!s.heart) { g.fillStyle = 'rgba(248,242,230,.8)'; for (const q of [-1, 1]) { g.save(); g.translate(N / 2 + q * 26, N * 0.36); g.rotate(q * 0.42); g.beginPath(); g.ellipse(0, 0, 15, 70, 0, 0, 7); g.fill(); g.restore(); } }
  const G = g.createRadialGradient(N / 2, N / 2, N * 0.39, N / 2, N / 2, N * 0.5); G.addColorStop(0, css(R, 1, 0)); G.addColorStop(0.6, css(R, 1, 0.9)); G.addColorStop(1, css(R, 1, 1)); g.fillStyle = G; g.fillRect(0, 0, N, N); return c;
}
  return { paintFeathers, paintBody, paintDisc };
}
